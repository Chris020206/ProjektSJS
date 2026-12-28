"use client";

import { useState } from "react";

export function Field({ label, value, onChange, rows }: { label: string; value: string; onChange: (v: string) => void; rows?: number }) {
  return (
    <label className="field">
      {label}
      {rows ? <textarea rows={rows} value={value} onChange={(e) => onChange(e.target.value)} /> : <input value={value} onChange={(e) => onChange(e.target.value)} />}
    </label>
  );
}

/** En rad per post. Råtexten hålls lokalt så att tomma rader går att skriva. */
export function Lines({ label, value, onChange, rows = 3 }: { label: string; value: string[]; onChange: (v: string[]) => void; rows?: number }) {
  const [raw, setRaw] = useState(value.join("\n"));
  const parse = (t: string) => t.split("\n").map((l) => l.trim()).filter(Boolean);
  const shown = parse(raw).join("\n") === value.join("\n") ? raw : value.join("\n");
  return (
    <label className="field">
      {label} <small>en per rad</small>
      <textarea rows={rows} value={shown} onChange={(e) => { setRaw(e.target.value); onChange(parse(e.target.value)); }} />
    </label>
  );
}

export function download(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}

/** Webbläsaren föreslår sidans titel som filnamn när man sparar som PDF. */
export function printAs(name: string) {
  const before = document.title;
  document.title = name;
  window.addEventListener("afterprint", () => { document.title = before; }, { once: true });
  window.print();
}

export const fileName = (...parts: string[]) =>
  parts.filter(Boolean).join(" ").replace(/[\\/:*?"<>|]+/g, "").replace(/\s+/g, " ").trim();
