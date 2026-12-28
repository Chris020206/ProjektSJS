"use client";

import { useState } from "react";
import type { State, Template } from "@/lib/state";
import type { Cv, Doc } from "@/lib/types";
import { CvView } from "./CvView";
import { download, Field, fileName, Lines, printAs } from "./fields";

const TEMPLATES: [Template, string][] = [["klassisk", "Klassisk"], ["modern", "Modern"], ["kompakt", "Kompakt"]];

type Props = {
  state: State;
  busy: boolean;
  onAsk: (text: string) => void;
  onChange: (doc: Doc<Cv>) => void;
  onSelect: (namn: string) => void;
  onTemplate: (t: Template) => void;
  onDelete: (namn: string) => void;
};

export function CvPanel({ state, busy, onAsk, onChange, onSelect, onTemplate, onDelete }: Props) {
  const [editing, setEditing] = useState(false);
  const doc = state.cvs.find((d) => d.namn === state.activeCv) ?? state.cvs.at(-1);
  if (!doc) {
    return (
      <div className="empty">
        <p>Här visas ditt CV. Ladda upp ett gammalt eller berätta om dina jobb i chatten, så skriver AI:n ett utkast.</p>
        <button className="primary" disabled={busy} onClick={() => onAsk("Skriv ett CV utifrån det du vet om mig. Fråga om det som saknas.")}>Skriv mitt CV</button>
      </div>
    );
  }
  const name = fileName("CV", doc.data.namn, doc.namn === "Allmänt" ? "" : doc.namn);

  return (
    <>
      <div className="toolbar">
        <label>Dokument
          <select value={doc.namn} onChange={(e) => onSelect(e.target.value)}>{state.cvs.map((d) => <option key={d.namn}>{d.namn}</option>)}</select>
        </label>
        <div className="switch" role="group" aria-label="Mall">
          {TEMPLATES.map(([id, label]) => <button key={id} aria-pressed={state.template === id} onClick={() => onTemplate(id)}>{label}</button>)}
        </div>
        <div className="row">
          <button aria-pressed={editing} disabled={busy} onClick={() => setEditing(!editing)}>{editing && !busy ? "Klar" : "Redigera"}</button>
          <button disabled={editing && !busy} onClick={() => printAs(name)}>Spara som PDF</button>
          <button onClick={async () => {
            const { cvToDocx } = await import("@/lib/docx");
            download(await cvToDocx(doc.data, state.template), `${name}.docx`);
          }}>Ladda ner Word</button>
          <button disabled={busy} onClick={() => { if (window.confirm(`Ta bort CV:t ”${doc.namn}”?`)) { setEditing(false); onDelete(doc.namn); } }}>Ta bort</button>
        </div>
      </div>
      {editing && !busy
        ? <Editor key={doc.namn} cv={doc.data} onChange={(data) => onChange({ namn: doc.namn, data })} />
        : <div className="paper"><CvView cv={doc.data} template={state.template} /></div>}
    </>
  );
}

function Editor({ cv, onChange }: { cv: Cv; onChange: (cv: Cv) => void }) {
  const set = <K extends keyof Cv>(key: K, value: Cv[K]) => onChange({ ...cv, [key]: value });
  return (
    <div className="editor">
      <div className="grid">
        <Field label="Namn" value={cv.namn} onChange={(v) => set("namn", v)} />
        <Field label="Titel" value={cv.titel} onChange={(v) => set("titel", v)} />
        <Field label="E-post" value={cv.epost} onChange={(v) => set("epost", v)} />
        <Field label="Telefon" value={cv.telefon} onChange={(v) => set("telefon", v)} />
        <Field label="Ort" value={cv.ort} onChange={(v) => set("ort", v)} />
      </div>
      <Lines label="Länkar" rows={2} value={cv.lankar} onChange={(v) => set("lankar", v)} />
      <Field label="Profil" rows={4} value={cv.sammanfattning} onChange={(v) => set("sammanfattning", v)} />
      <Group title="Arbetslivserfarenhet" items={cv.erfarenhet} onChange={(v) => set("erfarenhet", v)}
        blank={{ roll: "", arbetsgivare: "", ort: "", period: "", punkter: [] }}
        render={(e, edit) => (
          <>
            <div className="grid">
              <Field label="Roll" value={e.roll} onChange={(roll) => edit({ ...e, roll })} />
              <Field label="Arbetsgivare" value={e.arbetsgivare} onChange={(arbetsgivare) => edit({ ...e, arbetsgivare })} />
              <Field label="Ort" value={e.ort} onChange={(ort) => edit({ ...e, ort })} />
              <Field label="Period" value={e.period} onChange={(period) => edit({ ...e, period })} />
            </div>
            <Lines label="Punkter" rows={4} value={e.punkter} onChange={(punkter) => edit({ ...e, punkter })} />
          </>
        )} />
      <Group title="Utbildning" items={cv.utbildning} onChange={(v) => set("utbildning", v)}
        blank={{ namn: "", skola: "", period: "", detaljer: "" }}
        render={(u, edit) => (
          <>
            <div className="grid">
              <Field label="Utbildning" value={u.namn} onChange={(namn) => edit({ ...u, namn })} />
              <Field label="Skola" value={u.skola} onChange={(skola) => edit({ ...u, skola })} />
              <Field label="Period" value={u.period} onChange={(period) => edit({ ...u, period })} />
            </div>
            <Field label="Detaljer" value={u.detaljer} onChange={(detaljer) => edit({ ...u, detaljer })} />
          </>
        )} />
      <Lines label="Kompetenser" rows={5} value={cv.kompetenser} onChange={(v) => set("kompetenser", v)} />
      <Group title="Språk" items={cv.sprak} onChange={(v) => set("sprak", v)} blank={{ sprak: "", niva: "" }}
        render={(s, edit) => (
          <div className="grid">
            <Field label="Språk" value={s.sprak} onChange={(sprak) => edit({ ...s, sprak })} />
            <Field label="Nivå" value={s.niva} onChange={(niva) => edit({ ...s, niva })} />
          </div>
        )} />
      <Group title="Övrigt" items={cv.ovrigt} onChange={(v) => set("ovrigt", v)} blank={{ rubrik: "", punkter: [] }}
        render={(o, edit) => (
          <>
            <Field label="Rubrik" value={o.rubrik} onChange={(rubrik) => edit({ ...o, rubrik })} />
            <Lines label="Punkter" value={o.punkter} onChange={(punkter) => edit({ ...o, punkter })} />
          </>
        )} />
    </div>
  );
}

function Group<T>({ title, items, blank, render, onChange }: {
  title: string; items: T[]; blank: T;
  render: (item: T, edit: (item: T) => void) => React.ReactNode;
  onChange: (items: T[]) => void;
}) {
  return (
    <fieldset>
      <legend>{title}</legend>
      {items.map((item, i) => (
        <div className="item" key={i}>
          {render(item, (next) => onChange(items.map((x, n) => (n === i ? next : x))))}
          <div className="row">
            {i > 0 && <button onClick={() => onChange(items.map((x, n) => (n === i - 1 ? items[i] : n === i ? items[i - 1] : x)))}>Flytta upp</button>}
            <button onClick={() => onChange(items.filter((_, n) => n !== i))}>Ta bort</button>
          </div>
        </div>
      ))}
      <button onClick={() => onChange([...items, blank])}>Lägg till</button>
    </fieldset>
  );
}
