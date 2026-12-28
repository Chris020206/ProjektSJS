import { z } from "zod";

const text = z.string();

export const ProfileSchema = z.object({
  mal: text.describe("Vad personen vill jobba med, i en eller två meningar"),
  platser: z.array(text).describe("Orter eller områden personen kan jobba i"),
  arbetsform: text.describe("Heltid, deltid, distans, arbetstider med mera"),
  styrkor: z.array(text).describe("Styrkor och kompetenser som framkommit"),
  viktigt: z.array(text).describe("Vad som är viktigt för personen i ett jobb"),
  undvik: z.array(text).describe("Vad personen inte vill ha"),
});
export type Profile = z.infer<typeof ProfileSchema>;

export const CvSchema = z.object({
  namn: text,
  titel: text.describe("Yrkestitel eller kort rubrik under namnet"),
  epost: text,
  telefon: text,
  ort: text,
  lankar: z.array(text),
  sammanfattning: text.describe("Två till fyra meningar"),
  erfarenhet: z.array(
    z.object({
      roll: text,
      arbetsgivare: text,
      ort: text,
      period: text.describe("Till exempel 2021-03 – 2024-06 eller 2022 – pågående"),
      punkter: z.array(text),
    }),
  ),
  utbildning: z.array(z.object({ namn: text, skola: text, period: text, detaljer: text })),
  kompetenser: z.array(text),
  sprak: z.array(z.object({ sprak: text, niva: text })),
  ovrigt: z
    .array(z.object({ rubrik: text, punkter: z.array(text) }))
    .describe("Certifikat, körkort, ideellt arbete, referenser och annat"),
});
export type Cv = z.infer<typeof CvSchema>;

export const LetterSchema = z.object({
  rubrik: text.describe("Till exempel: Ansökan till tjänsten som kock"),
  text: text.describe("Hela brevet som ren text. Tom rad mellan stycken. Ingen markdown."),
});
export type Letter = z.infer<typeof LetterSchema>;

export type Job = {
  id: string;
  rubrik: string;
  arbetsgivare: string;
  ort: string;
  yrke: string;
  omfattning: string;
  anstallning: string;
  sistaAnsokan: string | null;
  publicerad: string | null;
  url: string | null;
  ansokUrl: string | null;
  utdrag: string;
};

/** Ett sparat dokument. `namn` identifierar det: samma namn skriver över. */
export type Doc<T> = { namn: string; data: T };

/** Raderna som /api/chat strömmar till webbläsaren (en JSON per rad). */
export type ChatEvent =
  | { type: "text"; delta: string }
  | { type: "status"; text: string }
  | { type: "jobs"; query: string; total: number; jobs: Job[] }
  | { type: "profile"; profile: Profile }
  | { type: "cv"; doc: Doc<Cv> }
  | { type: "letter"; doc: Doc<Letter> }
  | { type: "done"; append: unknown[] }
  | { type: "error"; message: string };
