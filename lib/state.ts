import type { Cv, Doc, Job, Letter, Profile } from "./types";

export type Upload = { name: string; text: string };
export type UiMessage = { role: "user" | "assistant"; text: string; files?: string[] };
export type Template = "klassisk" | "modern" | "kompakt";

export type State = {
  chat: UiMessage[];
  /** Hela samtalet i API:ets format. Får bara växa, aldrig redigeras. */
  history: unknown[];
  uploads: Upload[];
  profile: Profile | null;
  jobs: { query: string; total: number; jobs: Job[] } | null;
  saved: Job[];
  cvs: Doc<Cv>[];
  letters: Doc<Letter>[];
  activeCv: string | null;
  activeLetter: string | null;
  template: Template;
  /** Det som ändrats utanför samtalet och som AI:n behöver få veta. */
  dirty: string[];
};

export const EMPTY: State = {
  chat: [], history: [], uploads: [], profile: null, jobs: null, saved: [],
  cvs: [], letters: [], activeCv: null, activeLetter: null, template: "klassisk", dirty: [],
};

export const EMPTY_PROFILE: Profile = { mal: "", platser: [], arbetsform: "", styrkor: [], viktigt: [], undvik: [] };

export function upsert<T>(docs: Doc<T>[], doc: Doc<T>): Doc<T>[] {
  return docs.some((d) => d.namn === doc.namn)
    ? docs.map((d) => (d.namn === doc.namn ? doc : d))
    : [...docs, doc];
}

export const mark = (dirty: string[], key: string) => (dirty.includes(key) ? dirty : [...dirty, key]);

type TextBlock = { type: "text"; text: string };
const block = (text: string): TextBlock => ({ type: "text", text });
const upload = (f: Upload) => block(`<uppladdat_dokument namn=${JSON.stringify(f.name)}>\n${f.text}\n</uppladdat_dokument>`);

/**
 * Bygger användarens nästa meddelande. Ändringar som personen gjort för hand
 * läggs till här, i stället för att skriva om äldre delar av historiken.
 */
export function buildUserMessage(state: State, text: string, files: Upload[]) {
  const content: TextBlock[] = [];
  const fresh = state.history.length === 0;
  if (fresh) content.push(...state.uploads.map(upload));
  content.push(...files.map(upload));

  const changed = (key: string) => fresh || state.dirty.includes(key);
  const notes: string[] = [];
  if (state.profile && changed("profil")) notes.push(`Profil: ${JSON.stringify(state.profile)}`);
  for (const d of state.cvs) if (changed(`cv:${d.namn}`)) notes.push(`CV "${d.namn}": ${JSON.stringify(d.data)}`);
  for (const d of state.letters) if (changed(`brev:${d.namn}`)) notes.push(`Brev "${d.namn}": ${JSON.stringify(d.data)}`);
  const known = (key: string) => key.startsWith("borttaget:") && !fresh;
  for (const key of state.dirty.filter(known)) notes.push(`Personen tog bort ${key.slice("borttaget:".length)}.`);
  if (notes.length > 0) {
    content.push(block(`<aktuellt_innehall>\nSå här ser det ut på webbplatsen just nu, med personens egna ändringar:\n${notes.join("\n")}\n</aktuellt_innehall>`));
  }
  content.push(block(text));
  return { role: "user" as const, content };
}
