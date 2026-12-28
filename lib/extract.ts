import mammoth from "mammoth";
import { extractText, getDocumentProxy } from "unpdf";

export const MAX_FILE = 4_000_000;
const MAX_CHARS = 80_000;

export class ExtractError extends Error {}

export async function extractFile(name: string, bytes: Uint8Array): Promise<string> {
  if (bytes.length > MAX_FILE) throw new ExtractError("Filen är större än 4 MB.");
  const ext = name.toLowerCase().split(".").pop();
  let text: string;
  try {
    if (ext === "pdf") {
      const pdf = await getDocumentProxy(bytes);
      text = (await extractText(pdf, { mergePages: false })).text.join("\n\n");
    } else if (ext === "docx") {
      text = (await mammoth.extractRawText({ buffer: Buffer.from(bytes) })).value;
    } else if (ext === "txt" || ext === "md") {
      text = new TextDecoder().decode(bytes);
    } else {
      throw new ExtractError("Ladda upp en PDF, Word-fil (.docx) eller textfil.");
    }
  } catch (err) {
    if (err instanceof ExtractError) throw err;
    throw new ExtractError("Filen gick inte att läsa. Är den skadad eller lösenordsskyddad?");
  }
  text = text.replace(/\u0000/g, "").replace(/\n{3,}/g, "\n\n").trim();
  if (text.length < 30) {
    throw new ExtractError("Hittade ingen text i filen. En inskannad PDF måste först göras om till text, eller klistra in innehållet i chatten.");
  }
  if (text.length > MAX_CHARS) throw new ExtractError("Dokumentet är för långt. Ladda upp en kortare version.");
  return text;
}
