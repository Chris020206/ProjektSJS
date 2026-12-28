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

## Innan sajten öppnas för andra

- **Kostnad.** Alla som når sajten använder din nyckel. Sätt en månadsgräns i Claude Console. Spärren i `lib/ratelimit.ts` räknar per serverprocess och räcker inte för många användare; lägg till inloggning eller en delad räknare.
- **Personuppgifter.** Inget sparas på servern, men CV-innehåll skickas till Anthropic. Du är personuppgiftsansvarig och behöver en integritetspolicy och ett personuppgiftsbiträdesavtal.
- **Lagring.** Allt ligger i besökarens webbläsare. Konton som fungerar på flera enheter kräver en databas.

## Test

```bash
npm test
npm run typecheck
```
