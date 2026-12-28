"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { buildUserMessage, EMPTY, mark, upsert, type State, type Upload } from "@/lib/state";
import { STORAGE_KEY } from "@/lib/storage";
import type { ChatEvent, Job } from "@/lib/types";
import { Chat } from "./Chat";
import { CvPanel } from "./CvPanel";
import { JobsPanel } from "./JobsPanel";
import { LetterPanel } from "./LetterPanel";
import { Logo } from "./Logo";
import { ProfilePanel } from "./ProfilePanel";

type Tab = "chatt" | "jobb" | "cv" | "brev" | "profil";
const TABS: [Tab, string][] = [["chatt", "Chatt"], ["jobb", "Jobb"], ["cv", "CV"], ["brev", "Brev"], ["profil", "Profil"]];

export function App() {
  const [state, setState] = useState<State>(EMPTY);
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState<Tab>("chatt");
  const [draft, setDraft] = useState("");
  const [files, setFiles] = useState<Upload[]>([]);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [storageFull, setStorageFull] = useState(false);
  const running = useRef<AbortController | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setState({ ...EMPTY, ...JSON.parse(raw) });
    } catch {
      // Trasig eller blockerad lagring: börja om från tomt.
    }
    setReady(true);
  }, []);

  useEffect(() => {
    // Under ett pågående svar sparas inget, så att en omladdning mitt i
    // aldrig lämnar chatten och historiken i otakt.
    if (!ready || status !== null) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      setStorageFull(false);
    } catch {
      setStorageFull(true);
    }
  }, [state, ready, status]);

  const update = useCallback((fn: (s: State) => State) => setState(fn), []);

  async function send(text: string, attached: Upload[] = []) {
    const message = text.trim() || (attached.length ? "Här är mina dokument." : "");
    if (!message || running.current) return;
    const abort = new AbortController();
    running.current = abort;
    const before = state;
    const userMessage = buildUserMessage(before, message, attached);
    const touched: string[] = [];
    let finished = false;

    setError(null);
    setStatus("Tänker");
    setDraft("");
    setFiles([]);
    setState((s) => ({
      ...s,
      dirty: [],
      chat: [...s.chat, { role: "user", text: message, files: attached.map((f) => f.name) }, { role: "assistant", text: "" }],
    }));

    const handle = (e: ChatEvent) => {
      switch (e.type) {
        case "text":
          setStatus("Skriver");
          return setState((s) => {
            const chat = [...s.chat];
            const last = chat[chat.length - 1];
            chat[chat.length - 1] = { ...last, text: last.text ? last.text + e.delta : e.delta.trimStart() };
            return { ...s, chat };
          });
        case "status":
          return setStatus(e.text);
        case "jobs":
          setTab((t) => (t === "chatt" && isNarrow() ? t : "jobb"));
          return setState((s) => ({ ...s, jobs: { query: e.query, total: e.total, jobs: e.jobs } }));
        case "profile":
          touched.push("profil");
          return setState((s) => ({ ...s, profile: e.profile }));
        case "cv":
          touched.push(`cv:${e.doc.namn}`);
          setTab((t) => (t === "chatt" && isNarrow() ? t : "cv"));
          return setState((s) => ({ ...s, cvs: upsert(s.cvs, e.doc), activeCv: e.doc.namn }));
        case "letter":
          touched.push(`brev:${e.doc.namn}`);
          setTab((t) => (t === "chatt" && isNarrow() ? t : "brev"));
          return setState((s) => ({ ...s, letters: upsert(s.letters, e.doc), activeLetter: e.doc.namn }));
        case "done":
          finished = true;
          return setState((s) => ({
            ...s,
            history: [...s.history, userMessage, ...e.append],
            uploads: [...s.uploads, ...attached],
          }));
        case "error":
          throw new Error(e.message);
      }
    };

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ messages: [...before.history, userMessage] }),
        signal: abort.signal,
      });
      if (!res.ok || !res.body) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.message ?? "Servern svarade inte som väntat. Försök igen.");
      }
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let buffer = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += value;
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) if (line) handle(JSON.parse(line));
      }
      if (!finished) throw new Error("Anslutningen bröts. Försök igen.");
    } catch (err) {
      // Svaret blev aldrig klart. Ta bort det ur chatten, ge tillbaka texten,
      // och låt AI:n få veta om dokument som hann ändras.
      if (!abort.signal.aborted) {
        setError(err instanceof TypeError ? "Kunde inte nå servern. Kontrollera din anslutning." : (err as Error).message);
      }
      setDraft((d) => d || message);
      setFiles((f) => (f.length ? f : attached));
      setState((s) => ({
        ...s,
        chat: before.chat,
        dirty: [...before.dirty, ...touched, ...s.dirty].filter((k, i, all) => all.indexOf(k) === i),
      }));
    } finally {
      running.current = null;
      setStatus(null);
    }
  }

  const ask = (text: string) => {
    if (running.current) return;
    if (isNarrow()) setTab("chatt");
    void send(text);
  };
  const toggleSaved = (job: Job) =>
    update((s) => ({
      ...s,
      saved: s.saved.some((j) => j.id === job.id) ? s.saved.filter((j) => j.id !== job.id) : [...s.saved, job],
    }));

  const busy = status !== null;
  const panel = tab === "chatt" ? "jobb" : tab;

  return (
    <div className="app" data-tab={tab}>
      <header className="top">
        {/* Ingen länk medan AI:n svarar, för då skulle svaret gå förlorat. */}
        <h1>{busy ? <Logo /> : <Link href="/"><Logo /></Link>}</h1>
        <nav className="tabs" aria-label="Delar">
          {TABS.map(([id, label]) => (
            <button
              key={id}
              className={id === "chatt" ? "only-narrow" : undefined}
              aria-current={tab === id || (id !== "chatt" && tab === "chatt" && id === panel) ? "page" : undefined}
              data-exact={tab === id || undefined}
              onClick={() => setTab(id)}
            >
              {label}
              {id === "cv" && state.cvs.length > 0 && <span className="count">{state.cvs.length}</span>}
              {id === "brev" && state.letters.length > 0 && <span className="count">{state.letters.length}</span>}
            </button>
          ))}
        </nav>
      </header>
      {storageFull && (
        <p className="banner" role="alert">Webbläsarens lagring är full eller avstängd, så det du gör nu sparas inte. Ladda ner dina dokument.</p>
      )}
      <main>
        <Chat
          messages={state.chat}
          status={status}
          error={error}
          draft={draft}
          files={files}
          ready={ready}
          setDraft={setDraft}
          setFiles={setFiles}
          onSend={send}
          onStop={() => running.current?.abort()}
          onNew={() => { setError(null); update((s) => ({ ...s, chat: [], history: [], dirty: [] })); }}
        />
        <section className="panel" aria-label={TABS.find(([id]) => id === panel)![1]}>
          {panel === "jobb" && (
            <JobsPanel results={state.jobs} saved={state.saved} busy={busy} onResults={(jobs) => update((s) => ({ ...s, jobs }))} onSave={toggleSaved} onAsk={ask} />
          )}
          {panel === "cv" && (
            <CvPanel
              state={state} busy={busy} onAsk={ask}
              onChange={(doc) => update((s) => ({ ...s, cvs: upsert(s.cvs, doc), dirty: mark(s.dirty, `cv:${doc.namn}`) }))}
              onSelect={(activeCv) => update((s) => ({ ...s, activeCv }))}
              onTemplate={(template) => update((s) => ({ ...s, template }))}
              onDelete={(namn) => update((s) => ({ ...s, cvs: s.cvs.filter((d) => d.namn !== namn), activeCv: null, dirty: mark(s.dirty, `borttaget:CV "${namn}"`) }))}
            />
          )}
          {panel === "brev" && (
            <LetterPanel
              state={state} busy={busy} onAsk={ask}
              onChange={(doc) => update((s) => ({ ...s, letters: upsert(s.letters, doc), dirty: mark(s.dirty, `brev:${doc.namn}`) }))}
              onSelect={(activeLetter) => update((s) => ({ ...s, activeLetter }))}
              onDelete={(namn) => update((s) => ({ ...s, letters: s.letters.filter((d) => d.namn !== namn), activeLetter: null, dirty: mark(s.dirty, `borttaget:brevet "${namn}"`) }))}
            />
          )}
          {panel === "profil" && (
            <ProfilePanel
              profile={state.profile} busy={busy}
              onChange={(profile) => update((s) => ({ ...s, profile, dirty: mark(s.dirty, "profil") }))}
              onReset={() => { setState(EMPTY); setDraft(""); setFiles([]); setError(null); setTab("chatt"); }}
            />
          )}
        </section>
      </main>
    </div>
  );
}

const isNarrow = () => window.matchMedia("(max-width: 900px)").matches;
