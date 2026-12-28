import { ExtractError, extractFile, MAX_FILE } from "@/lib/extract";
import { rateLimited } from "@/lib/ratelimit";

export const runtime = "nodejs";

export async function POST(req: Request) {
  if (await rateLimited(req, "extract", 20)) {
    return Response.json({ message: "För många filer på kort tid. Vänta en minut." }, { status: 429 });
  }
  if (Number(req.headers.get("content-length") ?? 0) > MAX_FILE + 10_000) {
    return Response.json({ message: "Filen är större än 4 MB." }, { status: 413 });
  }
  try {
    const file = (await req.formData()).get("file");
    if (!(file instanceof File)) throw new ExtractError("Ingen fil skickades.");
    const text = await extractFile(file.name, new Uint8Array(await file.arrayBuffer()));
    return Response.json({ name: file.name, text });
  } catch (err) {
    const message = err instanceof ExtractError ? err.message : "Filen gick inte att ta emot.";
    return Response.json({ message }, { status: 400 });
  }
}
