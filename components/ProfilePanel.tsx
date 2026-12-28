"use client";

import { EMPTY_PROFILE } from "@/lib/state";
import type { Profile } from "@/lib/types";
import { Field, Lines } from "./fields";

export function ProfilePanel({ profile, busy, onChange, onReset }: {
  profile: Profile | null; busy: boolean; onChange: (p: Profile) => void; onReset: () => void;
}) {
  const p = profile ?? EMPTY_PROFILE;
  const set = <K extends keyof Profile>(key: K, value: Profile[K]) => onChange({ ...p, [key]: value });
  return (
    <>
      <p className="summary">Det här har AI:n förstått om dig. Ändra det som inte stämmer, så används det nästa gång du skriver.</p>
      <fieldset className="editor bare" disabled={busy}>
        <Field label="Vad du vill jobba med" rows={3} value={p.mal} onChange={(v) => set("mal", v)} />
        <Lines label="Orter" rows={2} value={p.platser} onChange={(v) => set("platser", v)} />
        <Field label="Arbetsform" value={p.arbetsform} onChange={(v) => set("arbetsform", v)} />
        <Lines label="Styrkor" rows={5} value={p.styrkor} onChange={(v) => set("styrkor", v)} />
        <Lines label="Viktigt för dig" value={p.viktigt} onChange={(v) => set("viktigt", v)} />
        <Lines label="Vill undvika" value={p.undvik} onChange={(v) => set("undvik", v)} />
      </fieldset>
      <div className="privacy">
        <h3>Dina uppgifter</h3>
        <p>Samtal, profil och dokument sparas bara i den här webbläsaren. När du chattar skickas de till Claude för att skapa svar. <a href="/integritet">Läs mer</a></p>
        <button disabled={busy} onClick={() => { if (window.confirm("Radera samtal, profil, sparade jobb och alla dokument? Det går inte att ångra.")) onReset(); }}>Radera allt</button>
      </div>
    </>
  );
}
