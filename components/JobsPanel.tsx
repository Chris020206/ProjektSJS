"use client";

import { useState } from "react";
import type { State } from "@/lib/state";
import type { Job } from "@/lib/types";

type Props = {
  results: State["jobs"];
  saved: Job[];
  busy: boolean;
  onResults: (r: State["jobs"]) => void;
  onSave: (job: Job) => void;
  onAsk: (text: string) => void;
};

const day = new Intl.DateTimeFormat("sv-SE", { day: "numeric", month: "long", timeZone: "Europe/Stockholm" });
// API:ets tider saknar tidszon och är svensk tid. Datumdelen räcker här.
const date = (iso: string) => day.format(new Date(`${iso.slice(0, 10)}T12:00:00Z`));

export function JobsPanel({ results, saved, busy, onResults, onSave, onAsk }: Props) {
  const [q, setQ] = useState("");
  const [view, setView] = useState<"traffar" | "sparade">("traffar");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function search(query: string, offset = 0) {
    setLoading(true);
    setError(null);
    setView("traffar");
    try {
      const res = await fetch(`/api/jobs?${new URLSearchParams({ q: query, offset: String(offset) })}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      const known = new Set(offset ? results?.jobs.map((j) => j.id) : []);
      const jobs = offset && results ? [...results.jobs, ...data.jobs.filter((j: Job) => !known.has(j.id))] : data.jobs;
      onResults({ query, total: data.total, jobs });
    } catch (err) {
      setError(err instanceof TypeError ? "Kunde inte nå servern." : (err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  const list = view === "sparade" ? saved : results?.jobs ?? [];

  return (
    <>
      <form className="search" onSubmit={(e) => { e.preventDefault(); if (q.trim()) void search(q.trim()); }}>
        <input value={q} onChange={(e) => setQ(e.target.value)} type="search" aria-label="Sök i Platsbanken" placeholder="Yrke och ort, till exempel kock Malmö" />
        <button className="primary" disabled={loading || !q.trim()}>Sök</button>
      </form>
      <div className="switch" role="group" aria-label="Visa">
        <button aria-pressed={view === "traffar"} onClick={() => setView("traffar")}>Träffar</button>
        <button aria-pressed={view === "sparade"} onClick={() => setView("sparade")}>Sparade ({saved.length})</button>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {view === "traffar" && results && (
        <p className="summary">{results.total.toLocaleString("sv-SE")} träffar på ”{results.query}”</p>
      )}
      {list.length === 0 && !loading && (
        <p className="empty">
          {view === "sparade" ? "Jobb du sparar hamnar här." : results ? "Inga annonser matchade. Prova färre ord eller en större ort." : "Sök själv här, eller be AI:n i chatten hitta jobb som passar dig."}
        </p>
      )}
      <ul className="jobs">
        {list.map((job) => {
          const isSaved = saved.some((j) => j.id === job.id);
          const name = `”${job.rubrik}” hos ${job.arbetsgivare} (annons ${job.id})`;
          return (
            <li key={job.id}>
              <h3>{job.url ? <a href={job.url} target="_blank" rel="noreferrer">{job.rubrik}</a> : job.rubrik}</h3>
              <p className="where">{[job.arbetsgivare, job.ort].filter(Boolean).join(", ")}</p>
              <p className="facts">
                {[job.omfattning, job.anstallning].filter(Boolean).join(", ")}
                {job.sistaAnsokan && <strong>Sök senast {date(job.sistaAnsokan)}</strong>}
              </p>
              <p className="excerpt">{job.utdrag}</p>
              <div className="row">
                <button disabled={busy} onClick={() => onAsk(`Skriv ett CV anpassat för ${name}.`)}>Anpassa CV</button>
                <button disabled={busy} onClick={() => onAsk(`Skriv ett personligt brev till ${name}.`)}>Skriv brev</button>
                <button aria-pressed={isSaved} onClick={() => onSave(job)}>{isSaved ? "Sparat" : "Spara"}</button>
                {job.ansokUrl && <a href={job.ansokUrl} target="_blank" rel="noreferrer">Till ansökan</a>}
              </div>
            </li>
          );
        })}
      </ul>
      {view === "traffar" && results && results.jobs.length > 0 && results.jobs.length < results.total && results.jobs.length <= 2000 && (
        <button className="more" disabled={loading} onClick={() => void search(results.query, results.jobs.length)}>
          {loading ? "Hämtar…" : "Visa fler"}
        </button>
      )}
    </>
  );
}
