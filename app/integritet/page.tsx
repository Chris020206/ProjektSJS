import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Så hanteras dina uppgifter – Nästa jobb" };

const OWNER = process.env.SITE_OWNER?.trim();
const EMAIL = process.env.CONTACT_EMAIL?.trim();

export default function Privacy() {
  return (
    <article className="page">
      <Link href="/">Tillbaka till Nästa jobb</Link>
      <h1>Så hanteras dina uppgifter</h1>
      <p>Du behöver inget konto. Dina samtal, din profil och dina dokument sparas i din egen webbläsare. Sajten har ingen databas med ditt CV eller dina samtal.</p>

      <h2>Vem ansvarar</h2>
      <p>
        {OWNER ? `${OWNER} driver sajten och är personuppgiftsansvarig.` : "Den som driver sajten är personuppgiftsansvarig."}{" "}
        {EMAIL ? <>Kontakt: <a href={`mailto:${EMAIL}`}>{EMAIL}</a>.</> : "Kontaktuppgifter är inte inlagda än."}
      </p>

      <h2>Vad som skickas, och vart</h2>
      <ul>
        <li><strong>Anthropic</strong> får det du skriver i chatten, texten i filer du laddar upp, din profil och de CV och brev som skapas. Det behövs för att AI:n Claude ska kunna svara. Anthropic finns i USA. Uppgifterna används enligt deras villkor inte för att träna modeller och raderas normalt inom 30 dagar. De kan sparas längre om lagen kräver det eller om innehållet bryter mot Anthropics regler, och då i upp till två år.</li>
        <li><strong>Arbetsförmedlingens</strong> öppna söktjänst får sökorden, till exempel yrke och ort, men inte vem du är.</li>
        <li><strong>Vercel</strong> driver servern som sajten körs på. Din IP-adress och tekniska uppgifter om besöket kan finnas i deras loggar under en kort tid. Filer du laddar upp läses på servern och sparas inte där.</li>
        <li><strong>Upstash</strong> kan användas för att räkna antal anrop, så att ingen förbrukar hela AI-budgeten. Där lagras en kod som räknas fram ur din IP-adress, i högst ett dygn. Inget av det du skriver finns där.</li>
      </ul>

      <h2>Varför det är tillåtet</h2>
      <p>Det du skickar till AI:n behandlas för att ge dig den tjänst du ber om. Spärren mot missbruk bygger på ett berättigat intresse av att hålla sajten igång. Vercel, Upstash och Anthropic kan behandla uppgifter utanför EU, och det sker enligt deras personuppgiftsbiträdesavtal.</p>

      <h2>Vad du bör låta bli att dela</h2>
      <p>Ta bort personnummer och skriv inte om hälsa, religion, facklig tillhörighet eller annat känsligt. Ta inte heller med uppgifter om referenspersoner som inte har sagt ja.</p>

      <h2>Radera och dina rättigheter</h2>
      <p>Knappen Radera allt under Profil tar bort allt som sparats i webbläsaren. Du har också rätt att få veta vilka uppgifter som finns om dig, få dem rättade eller raderade och invända mot hur de används. Är du missnöjd kan du klaga hos <a href="https://www.imy.se/">Integritetsskyddsmyndigheten</a>.</p>

      <h2>Lagring i webbläsaren</h2>
      <p>Sajten använder inga kakor för spårning eller reklam. Webbläsarens lagring används bara för att ditt arbete ska finnas kvar nästa gång. Delar du dator med andra bör du radera allt när du är klar.</p>

      <p className="fine">Senast ändrad 28 december 2026.</p>
    </article>
  );
}
