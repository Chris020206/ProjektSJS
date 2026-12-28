import Anthropic from "@anthropic-ai/sdk";
import { after } from "next/server";
import { runTool, STATUS, SYSTEM_PROMPT, TOOLS } from "@/lib/assistant";
import { budgetSpent, cost, spend, type Usage } from "@/lib/budget";
import { parseHistory } from "@/lib/history";
import { rateLimited } from "@/lib/ratelimit";
import type { ChatEvent } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 300;

const MODEL = process.env.ANTHROPIC_MODEL || "claude-haiku-5-5";
// Vägrar modellen svara tar en annan över. Haiku stöder inte det.
const FALLBACK = MODEL.includes("haiku")
  ? {}
  : { betas: ["server-side-fallback-2026-07-01" as const], fallbacks: "default" as const };
const MAX_BODY = 800_000;
const MAX_TURNS = 14;

const DAILY_MESSAGES = 60;

// Besökare på den publicerade sajten har ingen nytta av tips om nyckeln.
const LIVE = process.env.NODE_ENV === "production";
const NO_KEY = LIVE
  ? "AI:n är inte inkopplad just nu. Försök igen senare."
  : "Servern saknar API-nyckel. Lägg in ANTHROPIC_API_KEY i .env.local och starta om.";
const BAD_KEY = LIVE
  ? NO_KEY
  : "API-nyckeln godkändes inte. Kontrollera ANTHROPIC_API_KEY i .env.local och starta om.";
const BUDGET = "AI:n har nått dagens gräns. Försök igen i morgon. Jobbsökningen och dina dokument fungerar som vanligt.";

class ChatError extends Error {}

function userMessage(err: unknown): string {
  if (err instanceof ChatError) return err.message;
  if (err instanceof Anthropic.CredentialsError) return NO_KEY;
  if (err instanceof Anthropic.AuthenticationError) return BAD_KEY;
  if (err instanceof Anthropic.RateLimitError) return "Det är många som använder AI:n just nu. Vänta en minut och försök igen.";
  // Slut på krediter saknar egen felklass i SDK:n, så texten får avgöra.
  if (err instanceof Anthropic.APIError && (err.status === 402 || /credit balance/i.test(err.message))) {
    return "Krediterna för AI:n är slut. Den som driver sajten behöver fylla på i Claude Console.";
  }
  if (err instanceof Anthropic.BadRequestError) return "AI:n kunde inte läsa samtalet. Prova att börja ett nytt samtal.";
  if (err instanceof Anthropic.APIConnectionError) return "Kunde inte nå AI-tjänsten. Försök igen.";
  if (err instanceof Anthropic.APIError) return "AI-tjänsten svarade med ett fel. Försök igen om en stund.";
  return "Något gick fel. Försök igen.";
}

export async function POST(req: Request) {
  if (await rateLimited(req, "chat", 15)) {
    return Response.json({ message: "För många meddelanden på kort tid. Vänta en minut." }, { status: 429 });
  }
  const body = await req.text();
  if (body.length > MAX_BODY) {
    return Response.json({ message: "Samtalet har blivit för långt. Börja ett nytt samtal." }, { status: 413 });
  }
  let history: ReturnType<typeof parseHistory> = null;
  try {
    history = parseHistory(JSON.parse(body).messages);
  } catch {
    // hanteras nedan
  }
  if (!history) return Response.json({ message: "Ogiltigt samtal." }, { status: 400 });

  if (await budgetSpent()) return Response.json({ message: BUDGET }, { status: 503 });
  if (await rateLimited(req, "chat", DAILY_MESSAGES, 86_400)) {
    return Response.json({ message: "Du har nått dagens gräns för antal meddelanden. Försök igen i morgon." }, { status: 429 });
  }

  const encoder = new TextEncoder();
  const start = history;
  const abort = new AbortController();
  // Håller servern vaken tills kostnaden är bokförd, även om besökaren går.
  let finish = () => {};
  after(new Promise<void>((resolve) => { finish = resolve; }));

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const emit = (event: ChatEvent) => {
        if (!abort.signal.aborted) controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      };
      try {
        const append = await converse(start, emit, abort.signal);
        emit({ type: "done", append });
      } catch (err) {
        if (!abort.signal.aborted) {
          console.error("chat:", err instanceof Error ? `${err.name}: ${err.message}` : err);
          emit({ type: "error", message: userMessage(err) });
        }
      } finally {
        finish();
      }
      if (!abort.signal.aborted) controller.close();
    },
    cancel() {
      abort.abort();
    },
  });
  return new Response(stream, {
    headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store" },
  });
}

/** Kör samtalet tills AI:n är klar och returnerar det som ska läggas till i historiken. */
async function converse(
  history: Anthropic.Beta.BetaMessageParam[],
  emit: (e: ChatEvent) => void,
  signal: AbortSignal,
): Promise<Anthropic.Beta.BetaMessageParam[]> {
  let client: Anthropic;
  try {
    client = new Anthropic();
  } catch {
    throw new ChatError(NO_KEY);
  }
  const append: Anthropic.Beta.BetaMessageParam[] = [];
  let retries = 0;

  for (let turn = 0; turn < MAX_TURNS; turn++) {
    if (turn > 0 && (await budgetSpent())) throw new ChatError(BUDGET);
    let sentText = false;
    let usage: Usage | null = null;
    let streamed = 0;
    const stream = client.beta.messages.stream(
      {
        model: MODEL,
        max_tokens: 32_000,
        system: SYSTEM_PROMPT,
        tools: TOOLS,
        output_config: { effort: "medium" },
        cache_control: { type: "ephemeral" },
        ...FALLBACK,
        messages: [...history, ...append],
      },
      { signal },
    );
    stream.on("text", (delta) => {
      // Text före och efter ett verktygsanrop hör till olika stycken.
      if (!sentText && turn > 0) emit({ type: "text", delta: "\n\n" });
      sentText = true;
      emit({ type: "text", delta });
    });
    stream.on("streamEvent", (event) => {
      if (event.type === "message_start") usage = event.message.usage;
      if (event.type === "content_block_delta") streamed += JSON.stringify(event.delta).length;
      if (event.type === "content_block_start" && event.content_block.type === "tool_use") {
        emit({ type: "status", text: STATUS[event.content_block.name] ?? "Arbetar" });
      }
    });

    let message: Anthropic.Beta.BetaMessage | undefined;
    try {
      message = await stream.finalMessage();
      retries = 0;
    } catch (err) {
      // Trasig verktygs-JSON eller bruten anslutning: försök om, men inte om
      // text redan visats, för då skulle den komma två gånger.
      if (signal.aborted || err instanceof Anthropic.APIError || sentText || retries++ >= 2) throw err;
      continue;
    } finally {
      // Avbryts svaret saknas slutsumman. Då uppskattas den från det som hann komma.
      const used = message?.usage ?? (usage && { ...(usage as Usage), output_tokens: Math.ceil(streamed / 3) });
      if (used) await spend(cost(MODEL, used));
    }

    if (message.stop_reason === "refusal") {
      throw new ChatError("AI:n kunde inte svara på det. Prova att formulera om.");
    }
    if (message.stop_reason === "max_tokens") {
      throw new ChatError("Svaret blev för långt. Be om en sak i taget.");
    }
    if (message.stop_reason === "model_context_window_exceeded") {
      throw new ChatError("Samtalet har blivit för långt. Börja ett nytt samtal.");
    }

    const calls = message.content.filter((b): b is Anthropic.Beta.BetaToolUseBlock => b.type === "tool_use");
    if (message.stop_reason === "end_turn" && calls.length === 0) {
      if (message.content.length > 0) {
        append.push({ role: "assistant", content: message.content as Anthropic.Beta.BetaContentBlockParam[] });
      }
      return append;
    }
    if (message.stop_reason !== "tool_use") throw new Error(`oväntat stopp: ${message.stop_reason}`);

    append.push({ role: "assistant", content: message.content as Anthropic.Beta.BetaContentBlockParam[] });
    const results = await Promise.all(
      calls.map(async (call) => {
        const output = await runTool(call.name, call.input, emit);
        return {
          type: "tool_result" as const,
          tool_use_id: call.id,
          content: output.content,
          ...(output.isError ? { is_error: true } : {}),
        };
      }),
    );
    append.push({ role: "user", content: results });
  }
  throw new ChatError("Det tog för många steg. Prova att be om en sak i taget.");
}
