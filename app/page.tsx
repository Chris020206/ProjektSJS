import type { Metadata } from "next";
import { CvView } from "@/components/CvView";
import { Logo } from "@/components/Logo";
import { StartLink } from "@/components/StartLink";
import { DESCRIPTION, SITE_NAME } from "@/lib/site";
import type { Template } from "@/lib/state";
import type { Cv } from "@/lib/types";
import s from "./start.module.css";

export const metadata: Metadata = { title: `${SITE_NAME} – hitta jobb och skriv CV med AI`, description: DESCRIPTION };

// Personen, arbetsgivarna och annonserna på startsidan är påhittade, och det står på sidan.
const EXAMPLE: Cv = {
  namn: "Amira Lindqvist",
  titel: "Undersköterska",
  epost: "amira@example.com",
  telefon: "070-000 00 00",
  ort: "Göteborg",
  lankar: [],
  sammanfattning: "Undersköterska med sex års erfarenhet av hemtjänst och särskilt boende. Van att arbeta självständigt och att handleda nya kollegor.",
  erfarenhet: [
    {
      roll: "Undersköterska", arbetsgivare: "Björkbackens hemtjänst", ort: "Göteborg", period: "2021 – pågående",
      punkter: ["Planerar och utför besök hos tio till tolv personer per pass", "Stöttar personer med demenssjukdom och deras anhöriga", "Dokumenterar insatser och rapporterar avvikelser", "Handleder elever under deras praktik"],
    },
    {
      roll: "Vårdbiträde", arbetsgivare: "Solgläntans äldreboende", ort: "Mölndal", period: "2019 – 2021",
      punkter: ["Hjälpte de boende med måltider, hygien och aktiviteter", "Ansvarade för beställning av förbrukningsmaterial"],
    },
  ],
  utbildning: [{ namn: "Vård- och omsorgsprogrammet", skola: "Exempelgymnasiet, Göteborg", period: "2016 – 2019", detaljer: "" }],
  kompetenser: ["Omvårdnad", "Demensvård", "Dokumentation", "Handledning", "Förflyttningsteknik"],
  sprak: [{ sprak: "Svenska", niva: "modersmål" }, { sprak: "Arabiska", niva: "flytande" }],
  ovrigt: [{ rubrik: "Körkort", punkter: ["B"] }],
};

const TEMPLATES: [Template, string, string][] = [
  ["klassisk", "Klassisk", "Stram och traditionell."],
  ["modern", "Modern", "Tydliga rubriker och kompetenser i en egen spalt."],
  ["kompakt", "Kompakt", "Får plats med mycket på en sida."],
];

export default function Page() {
  return (
    <main className={s.start}>
      <div className={s.hero}>
        <header className={s.head}>
          <p className={s.logo}><Logo /></p>
        </header>
        <div className={s.pitch}>
          <h1><span>Hitta jobbet. </span><span>Visa att du passar.</span></h1>
          <p>Berätta för en AI-coach vad du kan och vill. Den letar bland annonserna i Platsbanken och hjälper dig skriva CV och personligt brev för just det jobbet.</p>
          <StartLink className={s.cta} />
          <p className={s.terms}>Gratis, och du behöver inget konto.</p>
        </div>
        <figure className={s.match}>
          <div className={s.ad}>
            <p className={s.kind}>Annonsen</p>
            <h2>Undersköterska till hemtjänsten</h2>
            <p className={s.employer}>Lövgårdens omsorg, Göteborg</p>
            <p>Du är trygg i att <mark>arbeta självständigt</mark> och har erfarenhet av <mark>demensvård</mark>.</p>
            <p>Du är van att <mark>dokumentera</mark> och har <mark>B&#8209;körkort</mark>.</p>
          </div>
          <div className={s.cv}>
            <p className={s.kind}>Ditt CV</p>
            <h2>Amira Lindqvist</h2>
            <p className={s.role}>Undersköterska</p>
            <p>Sex års erfarenhet av hemtjänst och särskilt boende. Van att <mark>arbeta självständigt</mark>.</p>
            <h3>Björkbackens hemtjänst</h3>
            <ul>
              <li>Stöttar personer med <mark>demenssjukdom</mark> och deras anhöriga</li>
              <li><mark>Dokumenterar</mark> insatser och rapporterar avvikelser</li>
            </ul>
            <h3>Körkort</h3>
            <p><mark>B</mark></p>
          </div>
          <figcaption>Påhittat exempel. Det gula visar var CV:t svarar på annonsen.</figcaption>
        </figure>
      </div>

      <section className={s.steps} aria-labelledby="steg">
        <h2 id="steg">Så går det till</h2>
        <ol>
          <li>
            <div>
              <h3>Du berättar</h3>
              <p>Ladda upp ett gammalt CV som PDF, Word eller textfil, eller börja från noll. Coachen ställer en fråga i taget om vad du har gjort, vad du trivs med och var du kan jobba.</p>
            </div>
            <div className={s.chat}>
              <p className={s.you}><span className="file">gammalt-cv.pdf</span><br />Jag trivs i hemtjänsten men vill slippa jobba natt.</p>
              <p>Då letar jag efter dag- och kvällstjänster. Vad är du mest nöjd med från en vanlig arbetsdag?</p>
              <p className={s.you}>När jag har lärt upp någon ny och det klickar.</p>
            </div>
          </li>
          <li>
            <div>
              <h3>Du får jobb att välja på</h3>
              <p>Coachen söker bland aktuella annonser i Platsbanken, även på yrkestitlar du kanske inte själv har tänkt på. Du kan också söka på egen hand och spara det som ser bra ut.</p>
            </div>
            <ul className={s.ads}>
              <li><strong>Undersköterska till hemtjänsten</strong><span>Lövgårdens omsorg, Göteborg</span><span>Heltid, tills vidare</span></li>
              <li><strong>Handledare inom äldreomsorg</strong><span>Ekuddens vårdboende, Mölndal</span><span>Deltid, tills vidare</span></li>
              <li><strong>Boendestödjare</strong><span>Stödhuset Kajen, Göteborg</span><span>Heltid, vikariat</span></li>
            </ul>
          </li>
          <li>
            <div>
              <h3>Du söker med rätt papper</h3>
              <p>För varje jobb kan du få ett eget CV och ett personligt brev. Ändra det du vill, ladda ner som PDF eller Word och skicka in ansökan själv via annonsen.</p>
            </div>
            <div className={s.letter}>
              <p><strong>Ansökan till tjänsten som undersköterska</strong></p>
              <p>Hej! I sex år har jag arbetat inom hemtjänst och på särskilt boende. Jag planerar mina egna besök och är van att fatta beslut på plats.</p>
              <p>Det jag är mest nöjd med är när jag har lärt upp en ny kollega och ser att det fungerar.</p>
            </div>
          </li>
        </ol>
        <p className={s.note}>Samtalet, annonserna och brevet är påhittade exempel.</p>
      </section>

      <section className={s.templates} aria-labelledby="mallar">
        <h2 id="mallar">Samma CV i tre mallar</h2>
        <p>Byt mall med ett klick. Innehållet följer med.</p>
        <ul tabIndex={0} aria-labelledby="mallar">
          {TEMPLATES.map(([id, name, text]) => (
            <li key={id}>
              <div className={s.crop} role="img" aria-label={`Exempel på CV i mallen ${name}`}>
                <CvView cv={EXAMPLE} template={id} />
              </div>
              <h3>{name}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className={s.facts} aria-labelledby="veta">
        <h2 id="veta">Bra att veta innan du börjar</h2>
        <dl>
          <div>
            <dt>Vart tar mina uppgifter vägen?</dt>
            <dd>Samtal och dokument sparas i din egen webbläsare. När du chattar skickas de till AI-tjänsten Claude för att du ska få svar. Ta bort personnummer först. <a href="/integritet">Så hanteras dina uppgifter</a></dd>
          </div>
          <div>
            <dt>Kan jag lita på det AI:n skriver?</dt>
            <dd>Den ska bara använda det du har berättat och fråga om något saknas. Ändå kan den ha fel, så läs igenom allt innan du skickar in det.</dd>
          </div>
          <div>
            <dt>Var kommer annonserna ifrån?</dt>
            <dd>Från Arbetsförmedlingens öppna söktjänst för Platsbanken. Sajten är fristående och drivs inte av Arbetsförmedlingen.</dd>
          </div>
          <div>
            <dt>Måste jag skriva på svenska?</dt>
            <dd>Nej, coachen svarar på det språk du skriver på. CV och brev skrivs på annonsens språk, om du inte ber om något annat.</dd>
          </div>
        </dl>
      </section>

      <section className={s.end}>
        <h2>Börja med det du redan vet</h2>
        <p>Ett gammalt CV räcker, eller bara en tanke om vad du vill göra härnäst.</p>
        <StartLink className={s.cta} />
      </section>
      <footer className={s.foot}>
        <span>{SITE_NAME}</span>
        <a href="/integritet">Så hanteras dina uppgifter</a>
      </footer>
    </main>
  );
}
