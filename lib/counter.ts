/**
 * Räknare som nollställs efter en viss tid. Med Upstash Redis inkopplat delas
 * de av alla servrar. Annars ligger de i minnet, vilket räcker lokalt men
 * bara ger ett ungefärligt skydd på nätet.
 */
const memory = new Map<string, { value: number; expires: number }>();

function redis() {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url, token } : null;
}

function addInMemory(key: string, amount: number, ttlSeconds: number): number {
  const now = Date.now();
  if (memory.size > 10_000) for (const [k, v] of memory) if (v.expires <= now) memory.delete(k);
  const old = memory.get(key);
  const entry = old && old.expires > now ? old : { value: 0, expires: now + ttlSeconds * 1000 };
  entry.value += amount;
  memory.set(key, entry);
  return entry.value;
}

/** Lägger till ett heltal och returnerar den nya summan. 0 läser utan att ändra. */
export async function add(key: string, amount: number, ttlSeconds: number): Promise<number> {
  // Minnet räknar alltid med, så att spärren finns kvar om Redis inte svarar.
  const local = addInMemory(key, amount, ttlSeconds);
  const db = redis();
  if (!db) return local;
  try {
    const res = await fetch(`${db.url.replace(/\/$/, "")}/multi-exec`, {
      method: "POST",
      headers: { authorization: `Bearer ${db.token}`, "content-type": "application/json" },
      body: JSON.stringify([["INCRBY", key, amount], ["EXPIRE", key, ttlSeconds, "NX"]]),
      signal: AbortSignal.timeout(2000),
      cache: "no-store",
    });
    const value = Number(res.ok ? (await res.json())[0]?.result : NaN);
    if (!Number.isFinite(value)) throw new Error(`svar ${res.status}`);
    return value;
  } catch (err) {
    console.error("räknare:", err instanceof Error ? err.message : err);
    return local;
  }
}
