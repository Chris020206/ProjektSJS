import { createHash } from "node:crypto";
import { add } from "./counter";

// IP-adressen lagras bara som en kontrollsumma, saltad med en hemlighet.
function visitor(req: Request): string {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "lokal";
  const salt = process.env.KV_REST_API_TOKEN || process.env.ANTHROPIC_API_KEY || "";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 24);
}

/** Sant när besökaren gjort fler än `max` anrop under perioden. */
export async function rateLimited(req: Request, bucket: string, max: number, seconds = 60): Promise<boolean> {
  const period = Math.floor(Date.now() / 1000 / seconds);
  return (await add(`spärr:${bucket}:${seconds}:${period}:${visitor(req)}`, 1, seconds)) > max;
}
