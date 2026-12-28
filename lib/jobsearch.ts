import type { Job } from "./types";

// JobSearch är Arbetsförmedlingens öppna API för annonserna i Platsbanken.
// Ingen nyckel krävs. Dokumentation: https://jobsearch.api.jobtechdev.se/
const BASE = process.env.JOBSEARCH_BASE_URL ?? "https://jobsearch.api.jobtechdev.se";

export type JobQuery = {
  q: string;
  distans?: boolean;
  utanErfarenhet?: boolean;
  omfattning?: "heltid" | "deltid";
  publiceradSenasteDagarna?: number;
  sortering?: "relevans" | "nyast" | "sista_ansokan";
  antal?: number;
  hoppaOver?: number;
};

// Koder ur Arbetsförmedlingens taxonomi. API:ets procentfilter (parttime.min och
// parttime.max) duger inte: deltidsannonser anges nästan alltid som 0–100 %.
const WORKTIME = { heltid: "6YE1_gAC_R2G", deltid: "947z_JGS_Uk2" };

type Labelled = { label?: string | null } | null;
type RawAd = {
  id: string;
  headline?: string | null;
  webpage_url?: string | null;
  application_deadline?: string | null;
  publication_date?: string | null;
  description?: { text?: string | null } | null;
  employer?: { name?: string | null; workplace?: string | null } | null;
  workplace_address?: { municipality?: string | null; city?: string | null; region?: string | null } | null;
  occupation?: Labelled;
  working_hours_type?: Labelled;
  employment_type?: Labelled;
  duration?: Labelled;
  scope_of_work?: { min?: number | null; max?: number | null } | null;
  application_details?: {
    url?: string | null;
    email?: string | null;
    reference?: string | null;
    information?: string | null;
    other?: string | null;
  } | null;
  must_have?: Record<string, Labelled[]> | null;
  nice_to_have?: Record<string, Labelled[]> | null;
  driving_license_required?: boolean | null;
  experience_required?: boolean | null;
};

export class JobSearchError extends Error {}

/** Annonsörer fyller i länkarna själva, så släpp bara igenom vanliga webbadresser. */
export function safeUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.href : null;
  } catch {
    return null;
  }
}

export function toJob(ad: RawAd): Job {
  const address = ad.workplace_address;
  const text = (ad.description?.text ?? "").replace(/\s+/g, " ").trim();
  return {
    id: ad.id,
    rubrik: ad.headline ?? "Utan rubrik",
    arbetsgivare: ad.employer?.name ?? ad.employer?.workplace ?? "Okänd arbetsgivare",
    ort: address?.municipality ?? address?.city ?? address?.region ?? "",
    yrke: ad.occupation?.label ?? "",
    omfattning: ad.working_hours_type?.label ?? "",
    anstallning: ad.duration?.label ?? ad.employment_type?.label ?? "",
    sistaAnsokan: ad.application_deadline ?? null,
    publicerad: ad.publication_date ?? null,
    url: safeUrl(ad.webpage_url),
    ansokUrl: safeUrl(ad.application_details?.url),
    utdrag: text.length > 280 ? `${text.slice(0, 280)}…` : text,
  };
}

export function buildSearchParams(query: JobQuery): URLSearchParams {
  const p = new URLSearchParams({ q: query.q, limit: String(query.antal ?? 10) });
  if (query.hoppaOver) p.set("offset", String(query.hoppaOver));
  if (query.distans) p.set("remote", "true");
  if (query.utanErfarenhet) p.set("experience", "false");
  if (query.omfattning) p.set("worktime-extent", WORKTIME[query.omfattning]);
  // published-after tar antal minuter bakåt i tiden.
  if (query.publiceradSenasteDagarna) {
    p.set("published-after", String(query.publiceradSenasteDagarna * 24 * 60));
  }
  if (query.sortering === "nyast") p.set("sort", "pubdate-desc");
  if (query.sortering === "sista_ansokan") p.set("sort", "applydate-asc");
  return p;
}

async function get<T>(path: string): Promise<T | null> {
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(15_000),
      cache: "no-store",
    });
  } catch {
    throw new JobSearchError("Platsbanken svarar inte just nu.");
  }
  if (res.status === 404) return null;
  if (!res.ok) throw new JobSearchError(`Platsbanken svarade med fel ${res.status}.`);
  return (await res.json()) as T;
}

export async function searchJobs(query: JobQuery): Promise<{ total: number; jobs: Job[] }> {
  const data = await get<{ total?: { value?: number }; hits?: RawAd[] }>(`/search?${buildSearchParams(query)}`);
  return { total: data?.total?.value ?? 0, jobs: (data?.hits ?? []).map(toJob) };
}

/** Hela annonsen, i en form som AI:n kan läsa. */
export async function getJob(id: string) {
  const ad = await get<RawAd>(`/ad/${encodeURIComponent(id)}`);
  if (!ad) return null;
  const labels = (group: RawAd["must_have"]) =>
    Object.fromEntries(
      Object.entries(group ?? {})
        .map(([key, items]) => [key, items.map((i) => i?.label).filter(Boolean)] as const)
        .filter(([, items]) => items.length > 0),
    );
  return {
    ...toJob(ad),
    utdrag: undefined,
    annonstext: ad.description?.text ?? "",
    krav: labels(ad.must_have),
    meriterande: labels(ad.nice_to_have),
    korkortKravs: ad.driving_license_required ?? false,
    erfarenhetKravs: ad.experience_required ?? null,
    omfattningProcent: ad.scope_of_work ?? null,
    ansokan: ad.application_details ?? null,
  };
}
