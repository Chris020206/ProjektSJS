// Enkel spärr per IP-adress och serverprocess. Den stoppar slarv och enkelt
// missbruk, men delas inte mellan flera servrar: byt till Redis eller
// liknande innan sajten får många användare.
const hits = new Map<string, number[]>();

export function rateLimited(req: Request, bucket: string, max: number, windowMs = 60_000): boolean {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "lokal";
  const key = `${bucket}:${ip}`;
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 10_000) {
    for (const [k, times] of hits) if (now - times[times.length - 1] > windowMs) hits.delete(k);
  }
  return recent.length > max;
}
