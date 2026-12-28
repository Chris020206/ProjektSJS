import type { State } from "./state";

// Byt inte nyckeln när sajten byter namn, för då försvinner det besökarna har sparat.
export const STORAGE_KEY = "nasta-jobb:v1";

/** Sant om webbläsaren har ett påbörjat arbete. Bara att ha öppnat verktyget räknas inte. */
export function hasSavedWork(): boolean {
  try {
    const s = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}") as Partial<State>;
    return [s.chat, s.cvs, s.letters, s.saved].some((list) => (list?.length ?? 0) > 0) || Boolean(s.profile);
  } catch {
    return false;
  }
}
