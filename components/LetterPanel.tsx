"use client";

import type { State } from "@/lib/state";
import type { Doc, Letter } from "@/lib/types";
import { download, Field, fileName, printAs } from "./fields";

type Props = {
  state: State;
  busy: boolean;
  onAsk: (text: string) => void;
  onChange: (doc: Doc<Letter>) => void;
  onSelect: (namn: string) => void;
  onDelete: (namn: string) => void;
};

export function LetterPanel({ state, busy, onAsk, onChange, onSelect, onDelete }: Props) {
  const doc = state.letters.find((d) => d.namn === state.activeLetter) ?? state.letters.at(-1);
  if (!doc) {
    return (
      <div className="empty">
        <p>Här visas dina personliga brev. Välj ”Skriv brev” på ett jobb, eller be om ett i chatten.</p>
      </div>
    );
  }
  // Avsändaren tas från CV:t till samma jobb, annars från det senaste.
  const cv = (state.cvs.find((d) => d.namn === doc.namn) ?? state.cvs.at(-1))?.data ?? null;
  const name = fileName("Personligt brev", cv?.namn ?? "", doc.namn);
  const words = doc.data.text.split(/\s+/).filter(Boolean).length;

  return (
    <>
      <div className="toolbar">
        <label>Dokument
          <select value={doc.namn} onChange={(e) => onSelect(e.target.value)}>{state.letters.map((d) => <option key={d.namn}>{d.namn}</option>)}</select>
        </label>
        <div className="row">
          <button onClick={() => printAs(name)}>Spara som PDF</button>
          <button onClick={async () => {
            const { letterToDocx } = await import("@/lib/docx");
            download(await letterToDocx(doc.data, cv, state.template), `${name}.docx`);
          }}>Ladda ner Word</button>
          <button disabled={busy} onClick={() => onAsk(`Gör brevet ”${doc.namn}” kortare och mer konkret.`)}>Korta ner</button>
          <button disabled={busy} onClick={() => { if (window.confirm(`Ta bort brevet ”${doc.namn}”?`)) onDelete(doc.namn); }}>Ta bort</button>
        </div>
      </div>
      <fieldset className="editor bare" disabled={busy}>
        <Field label="Rubrik" value={doc.data.rubrik} onChange={(rubrik) => onChange({ ...doc, data: { ...doc.data, rubrik } })} />
        <Field label="Brev" rows={20} value={doc.data.text} onChange={(text) => onChange({ ...doc, data: { ...doc.data, text } })} />
        <p className="summary">{words} ord</p>
      </fieldset>
      <div className={`sheet letter ${state.template} print-only`}>
        {cv && <address><strong>{cv.namn}</strong>{[cv.epost, cv.telefon, cv.ort].filter(Boolean).map((c, i) => <span key={i}>{c}</span>)}</address>}
        <h1>{doc.data.rubrik}</h1>
        {doc.data.text.split(/\n\s*\n/).map((t, i) => <p key={i}>{t}</p>)}
      </div>
    </>
  );
}
