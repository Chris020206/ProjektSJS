import { JobSearchError, searchJobs } from "@/lib/jobsearch";
import { rateLimited } from "@/lib/ratelimit";

export async function GET(req: Request) {
  if (await rateLimited(req, "jobs", 40)) {
    return Response.json({ message: "För många sökningar. Vänta en minut." }, { status: 429 });
  }
  const params = new URL(req.url).searchParams;
  const q = params.get("q")?.trim().slice(0, 200);
  if (!q) return Response.json({ message: "Skriv något att söka på." }, { status: 400 });
  const offset = Math.min(2000, Math.max(0, Number(params.get("offset")) || 0));
  try {
    return Response.json(await searchJobs({ q, antal: 20, hoppaOver: offset }));
  } catch (err) {
    const message = err instanceof JobSearchError ? err.message : "Sökningen misslyckades.";
    return Response.json({ message }, { status: 502 });
  }
}
