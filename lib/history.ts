import type Anthropic from "@anthropic-ai/sdk";

const ALLOWED = {
  user: new Set(["text", "tool_result"]),
  assistant: new Set(["text", "thinking", "redacted_thinking", "tool_use", "fallback"]),
};

/**
 * Historiken sparas i webbläsaren och kommer därför från en klient vi inte
 * litar på. Släpp bara igenom de meddelandetyper som appen själv skapar, så
 * att ingen kan skicka egna systeminstruktioner eller bilder via vår nyckel.
 */
export function parseHistory(value: unknown): Anthropic.Beta.BetaMessageParam[] | null {
  if (!Array.isArray(value) || value.length === 0) return null;
  for (const message of value) {
    const allowed = ALLOWED[message?.role as keyof typeof ALLOWED];
    if (!allowed || !Array.isArray(message.content) || message.content.length === 0) return null;
    if (Object.keys(message).some((k) => k !== "role" && k !== "content")) return null;
    for (const block of message.content) {
      if (!allowed.has(block?.type)) return null;
      if (block.type === "text" && typeof block.text !== "string") return null;
      if (block.type === "tool_result" && typeof block.content !== "string") return null;
    }
  }
  if (value[0].role !== "user" || value[value.length - 1].role !== "user") return null;
  return value;
}
