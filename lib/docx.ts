import { AlignmentType, BorderStyle, Document, HeadingLevel, Packer, Paragraph, TabStopType, TextRun } from "docx";
import type { Template } from "./state";
import type { Cv, Letter } from "./types";

const LOOK: Record<Template, { font: string; size: number; color: string }> = {
  klassisk: { font: "Georgia", size: 22, color: "1B1B1B" },
  modern: { font: "Calibri", size: 22, color: "0B5D4B" },
  kompakt: { font: "Arial", size: 19, color: "1B1B1B" },
};
const MARGIN = 1000;
const RIGHT = 11906 - MARGIN * 2;

export function cvToDocx(cv: Cv, template: Template): Promise<Blob> {
  const look = LOOK[template];
  const out: Paragraph[] = [];
  const heading = (text: string) =>
    out.push(new Paragraph({
      heading: HeadingLevel.HEADING_1,
      keepNext: true,
      spacing: { before: 260, after: 90 },
      border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: look.color, space: 2 } },
      children: [new TextRun({ text, bold: true, size: look.size + 4, color: look.color, font: look.font })],
    }));
  const para = (text: string, after = 60) => out.push(new Paragraph({ text, spacing: { after } }));
  const bullet = (text: string) => out.push(new Paragraph({ text, bullet: { level: 0 }, spacing: { after: 30 } }));
  const entry = (left: string, right: string) =>
    out.push(new Paragraph({
      keepNext: true,
      spacing: { before: 120, after: 30 },
      tabStops: [{ type: TabStopType.RIGHT, position: RIGHT }],
      children: [new TextRun({ text: left, bold: true }), new TextRun({ text: right ? `\t${right}` : "" })],
    }));

  out.push(new Paragraph({
    heading: HeadingLevel.TITLE,
    alignment: template === "klassisk" ? AlignmentType.CENTER : AlignmentType.LEFT,
    children: [new TextRun({ text: cv.namn, bold: true, size: 44, color: look.color, font: look.font })],
  }));
  const alignment = template === "klassisk" ? AlignmentType.CENTER : AlignmentType.LEFT;
  if (cv.titel) out.push(new Paragraph({ alignment, children: [new TextRun({ text: cv.titel, size: look.size + 4 })] }));
  const contact = [cv.epost, cv.telefon, cv.ort, ...cv.lankar].filter(Boolean).join("  |  ");
  if (contact) out.push(new Paragraph({ alignment, text: contact, spacing: { after: 120 } }));

  if (cv.sammanfattning) { heading("Profil"); para(cv.sammanfattning); }
  if (cv.erfarenhet.length) {
    heading("Arbetslivserfarenhet");
    for (const e of cv.erfarenhet) {
      entry([e.roll, e.arbetsgivare, e.ort].filter(Boolean).join(", "), e.period);
      e.punkter.forEach(bullet);
    }
  }
  if (cv.utbildning.length) {
    heading("Utbildning");
    for (const u of cv.utbildning) {
      entry([u.namn, u.skola].filter(Boolean).join(", "), u.period);
      if (u.detaljer) para(u.detaljer);
    }
  }
  if (cv.kompetenser.length) { heading("Kompetenser"); para(cv.kompetenser.join(", ")); }
  if (cv.sprak.length) { heading("Språk"); cv.sprak.forEach((s) => para([s.sprak, s.niva].filter(Boolean).join(": "), 20)); }
  for (const o of cv.ovrigt) { heading(o.rubrik); o.punkter.forEach(bullet); }

  return pack(out, look);
}

export function letterToDocx(letter: Letter, cv: Cv | null, template: Template): Promise<Blob> {
  const look = LOOK[template];
  const out: Paragraph[] = [];
  if (cv) {
    out.push(new Paragraph({ children: [new TextRun({ text: cv.namn, bold: true })] }));
    const contact = [cv.epost, cv.telefon, cv.ort].filter(Boolean).join("  |  ");
    if (contact) out.push(new Paragraph({ text: contact, spacing: { after: 360 } }));
  }
  out.push(new Paragraph({
    heading: HeadingLevel.HEADING_1,
    spacing: { after: 200 },
    children: [new TextRun({ text: letter.rubrik, bold: true, size: look.size + 8, color: look.color, font: look.font })],
  }));
  for (const part of letter.text.split(/\n\s*\n/)) {
    const lines = part.split("\n");
    out.push(new Paragraph({
      spacing: { after: 180, line: 290 },
      children: lines.map((text, i) => new TextRun({ text, break: i > 0 ? 1 : 0 })),
    }));
  }
  return pack(out, look);
}

function pack(children: Paragraph[], look: { font: string; size: number }) {
  return Packer.toBlob(new Document({
    styles: { default: { document: { run: { font: look.font, size: look.size } } } },
    sections: [{
      properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: MARGIN, bottom: MARGIN, left: MARGIN, right: MARGIN } } },
      children,
    }],
  }));
}
