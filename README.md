# Nästa jobb

En webbplats där jobbsökande laddar upp sitt CV, pratar med en AI-coach, får jobbförslag från Platsbanken och skapar CV och personliga brev.

## Kom igång

### 1. Installera Node.js

Du behöver [Node.js](https://nodejs.org/) 20.9 eller senare. Skriv `node -v` i terminalen för att se vilken version du har.

### 2. Skapa en API-nyckel hos Claude

Nyckeln är ett lösenord som låter sajten använda AI:n och dra av kostnaden från dina krediter.

1. Logga in på [Claude Console](https://platform.claude.com/) och fyll på krediter. Ett abonnemang på claude.ai räcker inte, API:et betalas separat.
2. Öppna sidan [API keys](https://platform.claude.com/keys/api-keys) och klicka på **Create key**.
3. Får du först välja mellan olika sätt att ansluta, klicka på **Somewhere else**. De andra valen behövs inte för den här sajten.
4. Fyll i formuläret:

   | Fält | Välj |
   |---|---|
   | Namn | Valfritt, till exempel `nasta-jobb` |
   | **Expires** | Hur länge nyckeln ska fungera, till exempel 30 dagar för att prova. Det går inte att ändra senare, men du kan alltid skapa en ny nyckel. |
   | **Linked account** | Ditt eget namn, markerat **(you)** |
   | **Scope** | Din workspace, till exempel **Default**. Välj inte **Organization**, då fungerar inte sajten utan ändringar i koden. |

5. Kopiera nyckeln direkt. Den börjar med `sk-ant-` och visas bara en gång. Tappar du bort den skapar du en ny.

### 3. Lägg in nyckeln i sajten

Packa upp zip-filen och öppna en terminal i mappen `nasta-jobb`, den som innehåller `package.json`. I Windows: öppna mappen i Utforskaren, skriv `powershell` i adressfältet och tryck Enter.

Skapa filen `.env.local` genom att kopiera exempelfilen.

Windows (PowerShell):

```powershell
Copy-Item .env.example .env.local
notepad .env.local
```

Mac:

```bash
cp .env.example .env.local
open -e .env.local
```

Klistra in nyckeln direkt efter likhetstecknet, utan mellanslag eller citattecken, och spara:

```
ANTHROPIC_API_KEY=sk-ant-din-nyckel
```

Dela aldrig nyckeln eller filen `.env.local` med någon, och klistra inte in nyckeln i en chatt. Har den kommit ut raderar du den i Claude Console och skapar en ny. Lägg den aldrig i en variabel som börjar med `NEXT_PUBLIC_`, för då blir den synlig för alla besökare.

### 4. Starta sajten

```bash
npm install
npm run dev
```

Öppna <http://localhost:3000>, klicka på **Kom igång** och skriv "hej" i chatten. Svarar AI:n är allt rätt inkopplat. Stäng av med Ctrl+C i terminalen.

### Om det inte fungerar

| Det som händer | Gör så här |
|---|---|
| "Servern saknar API-nyckel" | Kontrollera att filen heter exakt `.env.local`, inte `.env.local.txt`, och ligger bredvid `package.json`. Starta om med Ctrl+C och `npm run dev`. |
| "API-nyckeln godkändes inte" | Nyckeln är felkopierad, raderad eller har gått ut. Skapa en ny och starta om. |
| "Krediterna för AI:n är slut" | Fyll på i Claude Console. |
| PowerShell säger att `npm.ps1` inte får köras | Skriv `npm.cmd` i stället för `npm`. |
| Jobbsökningen fungerar men inte chatten | Sökningen behöver ingen nyckel, så felet ligger i nyckeln. Läs felmeddelandet i chatten. |

### Välj AI-modell

Sajten använder den billigaste modellen, Claude Haiku 5.5. Tycker du att CV och brev blir för svaga kan du byta modell på raden `ANTHROPIC_MODEL` i `.env.local` och starta om:

| Modell | Pris per miljon tokens, in / ut |
|---|---|
| `claude-haiku-5-5` | 0,10 / 0,50 dollar |
| `claude-sonnet-5-6` | 2 / 10 dollar |
| `claude-opus-5-6` | 4 / 20 dollar |

Hela samtalet skickas med varje gång, så långa samtal kostar mer. För Haiku blir priset fem gånger högre när samtalet passerar 100 000 tokens. Klicka på **Nytt samtal** ibland; din profil och dina dokument finns kvar. Följ förbrukningen i Claude Console och se [aktuella priser](https://platform.claude.com/docs/en/about-claude/pricing).

## Så hänger det ihop

| Del | Var |
|---|---|
| Sajtens namn | `lib/site.ts` |
| Startsidan | `app/page.tsx`, `app/start.module.css` |
| Verktyget (`/verktyg`) | `components/App.tsx` |
| AI:ns instruktioner och verktyg | `lib/assistant.ts` |
| Samtalet med Claude (strömmas) | `app/api/chat/route.ts` |
| Arbetsförmedlingens JobSearch API | `lib/jobsearch.ts` |
| Text ur PDF, Word och textfiler | `lib/extract.ts` |
| CV-mallar på skärm och i PDF | `components/CvView.tsx`, `app/globals.css` |
| Word-export | `lib/docx.ts` |
| Det som sparas i webbläsaren | `lib/state.ts` |

En ny CV-mall kräver ett namn i `Template` (`lib/state.ts`) och `TEMPLATES` (`components/CvPanel.tsx`), regler i `globals.css` och ett typsnitt i `lib/docx.ts`.

## Publicera sajten

Sajten är anpassad för [Vercel](https://vercel.com/), som hämtar koden från GitHub och publicerar varje ändring på `main`. Gratisplanen Hobby gäller privat, icke-kommersiellt bruk.

1. Logga in på Vercel med GitHub och välj **Hobby**.
2. Öppna [vercel.com/new](https://vercel.com/new) och importera `ProjektSJS`.
3. Lägg in variablerna nedan under **Environment Variables** och klicka på **Deploy**.
4. Koppla in [Upstash Redis](https://vercel.com/marketplace/upstash/upstash-kv) med gratisplanen och en region i EU, anslut den till projektet och publicera om. Utan den räknas gränserna per server och blir bara ungefärliga.

| Variabel | Värde |
|---|---|
| `ANTHROPIC_API_KEY` | En egen nyckel för den publicerade sajten |
| `ANTHROPIC_MODEL` | `claude-haiku-5-5` |
| `DAILY_BUDGET_USD` | Högsta AI-kostnad per dygn, till exempel `0.50` |
| `SITE_OWNER` | Namnet som ska stå på integritetssidan |
| `CONTACT_EMAIL` | E-postadressen som ska stå på integritetssidan |

En ändrad variabel börjar gälla först när sajten publiceras om.

### Skydd mot kostnader och missbruk

- `lib/budget.ts` stänger av chatten när dagens budget är slut. Kostnaden är en uppskattning, och svar som redan pågår får bli klara, så summan kan gå över lite.
- `lib/ratelimit.ts` begränsar varje besökare till 15 meddelanden i minuten och 60 per dygn.
- Stäng av auto-reload i Claude Console. Då kan sajten aldrig kosta mer än krediterna du redan köpt.

### Personuppgifter

Integritetssidan ligger på `/integritet` och beskriver hur sajten fungerar i dag. Uppdatera `app/integritet/page.tsx` om du byter leverantör eller börjar spara något på servern. Texten är inte granskad av en jurist.

## Test

```bash
npm test
npm run typecheck
```
