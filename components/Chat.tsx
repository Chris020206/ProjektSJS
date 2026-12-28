"use client";

import { useEffect, useRef, useState } from "react";
import Markdown from "react-markdown";
import type { UiMessage, Upload } from "@/lib/state";

type Props = {
  messages: UiMessage[];
  status: string | null;
  error: string | null;
  draft: string;
  files: Upload[];
  ready: boolean;
  setDraft: (v: string) => void;
  setFiles: (fn: (f: Upload[]) => Upload[]) => void;
  onSend: (text: string, files?: Upload[]) => void;
  onStop: () => void;
  onNew: () => void;
};

const STARTERS = [
  "Hjälp mig komma på vad jag vill jobba med",
  "Jag vet vad jag söker, hitta jobb åt mig",
  "Jag har inget CV än, hjälp mig skriva ett",
];

export function Chat(p: Props) {
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const picker = useRef<HTMLInputElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const pinned = useRef(true);

  useEffect(() => {
    if (pinned.current && log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [p.messages, p.status, p.error]);

  async function add(list: Iterable<File>) {
    setUploading(true);
    setUploadError(null);
    for (const file of list) {
      try {
        const body = new FormData();
        body.append("file", file);
        const res = await fetch("/api/extract", { method: "POST", body });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data) throw new Error(data?.message ?? "Filen gick inte att ladda upp.");
        p.setFiles((f) => [...f, data]);
      } catch (err) {
        setUploadError(`${file.name}: ${err instanceof TypeError ? "Kunde inte nå servern." : (err as Error).message}`);
      }
    }
    setUploading(false);
  }

  const submit = () => {
    if (uploading || p.status !== null) return;
    pinned.current = true;
    p.onSend(p.draft, p.files);
  };
  const empty = p.messages.length === 0;

  return (
    <section
      className="chat"
      aria-label="Chatt"
      data-dragging={dragging || undefined}
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
      onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragging(false); }}
      onDrop={(e) => { e.preventDefault(); setDragging(false); void add(e.dataTransfer.files); }}
    >
      <div
        className="log"
        ref={log}
        onScroll={(e) => {
          const el = e.currentTarget;
          pinned.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
        }}
      >
        {empty && p.ready && (
          <div className="welcome">
            <h2>Berätta vad du kan. Vi letar tillsammans.</h2>
            <p>Ladda upp ditt CV eller börja prata. Du får förslag på jobb från Platsbanken, och CV och brev som passar dem.</p>
            <button className="primary" onClick={() => picker.current?.click()} disabled={uploading}>Ladda upp CV</button>
            <ul>
              {STARTERS.map((s) => (
                <li key={s}><button onClick={() => p.onSend(s, p.files)} disabled={uploading || p.status !== null}>{s}</button></li>
              ))}
            </ul>
          </div>
        )}
        {p.messages.map((m, i) => (
          <div key={i} className={`msg ${m.role}`}>
            {m.files?.map((f, n) => <span className="file" key={n}>{f}</span>)}
            {m.role === "user" ? <p>{m.text}</p> : (
              <Markdown components={{ a: ({ href, children }) => <a href={href} target="_blank" rel="noreferrer">{children}</a> }}>{m.text}</Markdown>
            )}
          </div>
        ))}
        {p.status && <p className="status" role="status">{p.status}…</p>}
        {p.error && <p className="error" role="alert">{p.error}</p>}
      </div>

      <form className="composer" onSubmit={(e) => { e.preventDefault(); submit(); }}>
        {(p.files.length > 0 || uploading) && (
          <div className="files">
            {p.files.map((f, i) => (
              <span className="file" key={i}>
                {f.name}
                <button type="button" aria-label={`Ta bort ${f.name}`} onClick={() => p.setFiles((all) => all.filter((_, n) => n !== i))}>×</button>
              </span>
            ))}
            {uploading && <span className="status" role="status">Läser filen…</span>}
          </div>
        )}
        {uploadError && <p className="error" role="alert">{uploadError}</p>}
        <textarea
          value={p.draft}
          rows={2}
          aria-label="Meddelande"
          placeholder="Skriv ett meddelande"
          onChange={(e) => p.setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); submit(); }
          }}
        />
        <div className="actions">
          <input
            ref={picker} type="file" hidden multiple accept=".pdf,.docx,.txt,.md"
            onChange={(e) => { void add([...(e.target.files ?? [])]); e.target.value = ""; }}
          />
          <button type="button" onClick={() => picker.current?.click()} disabled={uploading}>Bifoga fil</button>
          {!empty && p.status === null && <button type="button" onClick={p.onNew}>Nytt samtal</button>}
          {p.status !== null
            ? <button type="button" className="primary" onClick={p.onStop}>Avbryt</button>
            : <button className="primary" disabled={uploading || (!p.draft.trim() && p.files.length === 0)}>Skicka</button>}
        </div>
        <p className="fine">Det du skriver och laddar upp skickas till AI-tjänsten Claude. Ta bort personnummer först. AI:n kan ha fel, så läs igenom innan du söker. <a href="/integritet">Så hanteras dina uppgifter</a></p>
      </form>
    </section>
  );
}
