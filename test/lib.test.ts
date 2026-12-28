import assert from "node:assert/strict";
import { test } from "node:test";
import { runTool, TOOLS } from "../lib/assistant";
import { budgetSpent, cost, spend } from "../lib/budget";
import { ExtractError, extractFile } from "../lib/extract";
import { parseHistory } from "../lib/history";
import { buildSearchParams, safeUrl, toJob } from "../lib/jobsearch";
import { rateLimited } from "../lib/ratelimit";
import { buildUserMessage, EMPTY, EMPTY_PROFILE } from "../lib/state";

test("sökparametrar översätts till JobSearch", () => {
  const p = buildSearchParams({ q: "kock malmö", distans: true, utanErfarenhet: true, omfattning: "deltid", publiceradSenasteDagarna: 7, sortering: "nyast" });
  assert.deepEqual(Object.fromEntries(p), {
    q: "kock malmö", limit: "10", remote: "true", experience: "false", "worktime-extent": "947z_JGS_Uk2", "published-after": "10080", sort: "pubdate-desc",
  });
});

test("annonser med saknade fält går att visa", () => {
  const job = toJob({ id: "1", employer: null, workplace_address: null, description: null });
  assert.equal(job.rubrik, "Utan rubrik");
  assert.equal(job.url, null);
});

test("bara webbadresser släpps igenom från annonser", () => {
  assert.equal(safeUrl("javascript:alert(1)"), null);
  assert.equal(safeUrl("inte en länk"), null);
  assert.equal(safeUrl("https://exempel.se/a"), "https://exempel.se/a");
});

test("historik från webbläsaren kontrolleras", () => {
  const user = { role: "user", content: [{ type: "text", text: "hej" }] };
  assert.ok(parseHistory([user]));
  assert.equal(parseHistory([]), null);
  assert.equal(parseHistory([null]), null);
  assert.equal(parseHistory([{ role: "system", content: [{ type: "text", text: "x" }] }, user]), null);
  assert.equal(parseHistory([{ role: "user", content: [{ type: "image", source: {} }] }]), null);
  assert.equal(parseHistory([user, { role: "assistant", content: [{ type: "text", text: "x" }] }]), null);
});

test("ofullständig indata till ett verktyg avvisas utan att visas", async () => {
  const events: unknown[] = [];
  const out = await runTool("write_cv", { namn: "Allmänt", cv: { namn: "A" } }, (e) => events.push(e));
  assert.equal(out.isError, true);
  assert.equal(events.length, 0);
  assert.equal(TOOLS.length, 5);
});

test("manuella ändringar följer med nästa meddelande", () => {
  const profile = { ...EMPTY_PROFILE, mal: "Snickare" };
  const history = [{ role: "user", content: [] }];
  const clean = buildUserMessage({ ...EMPTY, history, profile }, "hej", []);
  assert.equal(clean.content.length, 1);
  const dirty = buildUserMessage({ ...EMPTY, history, profile, dirty: ["profil"] }, "hej", []);
  assert.match(dirty.content[0].text, /Snickare/);
  const fresh = buildUserMessage({ ...EMPTY, profile, uploads: [{ name: "cv.pdf", text: "Gammalt CV" }] }, "hej", []);
  assert.match(fresh.content[0].text, /Gammalt CV/);
  assert.match(fresh.content[1].text, /Snickare/);
});

test("filer som inte går att läsa ger begripliga fel", async () => {
  await assert.rejects(extractFile("a.exe", new Uint8Array(5)), ExtractError);
  await assert.rejects(extractFile("a.pdf", new Uint8Array(50)), /skadad/);
  await assert.rejects(extractFile("a.txt", new TextEncoder().encode("kort")), /ingen text/);
});

test("kostnaden räknas per modell", () => {
  const usage = { input_tokens: 10_000, output_tokens: 1_000, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 };
  assert.equal(cost("claude-haiku-5-5", usage), 1_500);
  assert.equal(cost("claude-haiku-5-5", { ...usage, input_tokens: 200_000 }), 102_500);
  assert.equal(cost("okänd-modell", usage), cost("claude-opus-5-6", usage));
});

test("dagsgränsen stoppar när den är nådd", async () => {
  process.env.DAILY_BUDGET_USD = "0,01";
  assert.equal(await budgetSpent(), false);
  await spend(10_000);
  assert.equal(await budgetSpent(), true);
  delete process.env.DAILY_BUDGET_USD;
});

test("spärren räknar varje besökare för sig", async () => {
  const from = (ip: string) => new Request("http://x", { headers: { "x-forwarded-for": ip } });
  assert.equal(await rateLimited(from("1.1.1.1"), "test", 1, 86_400), false);
  assert.equal(await rateLimited(from("1.1.1.1"), "test", 1, 86_400), true);
  assert.equal(await rateLimited(from("2.2.2.2"), "test", 1, 86_400), false);
});
