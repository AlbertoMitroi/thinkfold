[English](README.md)

# Thinkfold

**Notițele tale și memoria AI, într-o singură aplicație.** Un al doilea creier, pe calculatorul tău: scrii și desenezi, ideile se leagă între ele, iar asistenții cu care lucrezi caută și notează în același loc.

![Licență: Apache-2.0](.github/badges/license.svg) ![Node 22+](.github/badges/node.svg) ![macOS, Windows, Linux](.github/badges/platforms.svg)

**[Încearcă demo-ul](https://thinkfold.app/ro/demo)** în browser · [Site](https://thinkfold.app/ro) · [Instalare](#instalare) · [Ajutor](https://thinkfold.app/ro/ajutor)

![O notiță în Thinkfold, cu legăturile ei în dreapta](app/site/public/capturi/ro/aplicatia-1280.webp)

- **Al tău.** Notițele sunt fișiere Markdown, într-un folder obișnuit. Fără cont, fără cloud, fără telemetrie.
- **Pentru asistenți.** Claude, Codex, Cursor, OpenCode și alții caută, citesc și scriu prin MCP.
- **Aplicație adevărată.** Are fereastra, iconița și meniul ei pe macOS, Windows și Linux. Nu e o filă de browser.
- **Și pe telefon.** Prin rețeaua ta Tailscale, criptat, fără nimic deschis spre internet.
- **Gratuit și open source.** Interfața e în 15 limbi: română, engleză, spaniolă, portugheză, franceză, germană, italiană, poloneză, rusă, turcă, indoneziană, hindi, japoneză, coreeană și chineză.

## Instalare

Copiază textul ăsta în asistentul tău, dacă poate rula comenzi:

> Instalează Thinkfold pe calculatorul meu, ca aplicație locală, și conectează-l la tine prin MCP. Citește https://thinkfold.app/ro/install.md și urmează pașii de acolo. Spune-mi ce urmează să faci înainte să instalezi ceva.

Sau de mână, cu Node 22 sau mai nou:

```bash
npm install -g thinkfold
thinkfold setup --dry-run
thinkfold setup
```

`--dry-run` arată ce se va schimba, fără să schimbe ceva. Nu cere drepturi de administrator.

`setup` pornește în engleză și întâi te întreabă ce limbă vrei. Fără întrebare: `thinkfold setup --lang ro`.

`setup` pune și aplicația nativă, făcută cu Electron. Pentru ea descarcă o singură dată o arhivă de 121-159 MB de pe github.com, îi verifică suma de control și o pornește de probă. Dacă nu merge pe calculatorul tău, Thinkfold se deschide într-o fereastră de browser, cu aceleași notițe. Fără descărcare: `thinkfold setup --no-app`.

Fiecare schimbare e testată pe macOS, Windows și Linux. Zi de zi a fost folosit până acum doar pe macOS, așa că [spune-ne](https://github.com/AlbertoMitroi/thinkfold/issues) dacă ceva nu merge pe celelalte două.

## Ce știe

- **Notițe** Markdown, cu salvare automată, meniu la `/` și legături la `[[`.
- **Dosare**, oricât de adânci, cu arborele lor în stânga. Notițele și planșele despre același lucru stau împreună. Le tragi cu mouse-ul sau alegi „Mută în dosar”.
- **Planșe** Excalidraw, care se văd direct în notițe.
- **Zile, lucruri de făcut, etichete, harta** legăturilor.
- **Un calendar cu foaie de rupt.** Abonamente, plăți, zile de naștere și evenimente, câte o notiță fiecare. Bifezi ce ai plătit și exporți totul ca `.ics`. Doar notează: nu plătește nimic și nu se leagă de bănci.
- **Documente care devin un wiki.** Aduci contracte, manuale sau cursuri (PDF, Word, PowerPoint, HTML, Markdown, text, CSV), iar Claude, Codex sau un model local din Ollama face din ele pagini scurte, legate între ele, fiecare cu sursa ei. O trecere întreagă se poate anula.
- **Conversațiile** tale cu Claude Code și Codex, plus exporturi din ChatGPT și Claude. Vin doar dacă le ceri, fără parolele și cheile recunoscute.
- **Import** din Obsidian, Notion sau orice folder cu Markdown. **Tipărești** sau salvezi orice notiță ca PDF, Word, HTML, Markdown ori text, iar tot folderul ca arhivă ZIP.

## Comanda `thinkfold`

| | |
|---|---|
| `thinkfold open` | deschide aplicația |
| `thinkfold app on` | pune aplicația nativă; `app off` o scoate și rămâne fereastra de browser |
| `thinkfold connect` | arată asistenții găsiți și care sunt legați |
| `thinkfold phone on` | pornește accesul de pe telefon |
| `thinkfold search <cuvinte>` | caută în tot |
| `thinkfold add <text>` | notează în ziua de azi |
| `thinkfold calendar` | ce urmează; `calendar add`, `calendar done`, `calendar export` |
| `thinkfold sources add <fișiere>` | aduce documente |
| `thinkfold wiki --new` | face pagini din documentele noi, după ce îți spune unde ajunge textul |
| `thinkfold journal` | ce au schimbat asistenții |
| `thinkfold doctor` | ce merge și ce nu |
| `thinkfold lang es` | limba aplicației și a terminalului, după codul ei (`ro`, `en`, `fr`, `ja`…) |
| `thinkfold update` | aduce versiunea nouă; și din Setări, la Versiunea |
| `thinkfold news` | ce s-a schimbat în fiecare versiune |
| `thinkfold uninstall` | scoate tot, în afară de notițe |

Restul sunt în `thinkfold help`. Orice comandă primește `--json`.

## Fișierele tale

- Stau în `~/Thinkfold`: `Notes/` (notițe), `Days/` (zile), `Boards/` (planșe), `Files/` (imagini și atașamente), `Chats/` (conversații), `Sources/` (documente aduse), `Calendar/`. Numele sunt aceleași în orice limbă, ca folderul să se poată muta oriunde.
- Un dosar din aplicație e un folder adevărat în `Notes/`. Legăturile merg după numele notiței, deci mutarea nu strică nimic.
- Le poți deschide și cu alt program. Schimbările apar singure în Thinkfold.
- Un document adus are textul în `Sources/` și originalul, neatins, în `Sources/Originals/`. Paginile făcute din el stau în `Notes/Wiki/`.
- Dacă același fișier se schimbă în două locuri, aplicația întreabă. Nu suprascrie.
- Ce ștergi ajunge în `.trash/`.

## Siguranță

Pe scurt: serverul răspunde doar pe calculatorul tău și doar browserelor pe care le-ai lăsat tu. Ce apără și ce nu apără e în [SECURITY.ro.md](SECURITY.ro.md). Pentru o firmă, vezi [docs/firme.md](docs/firme.md).

## Dezvoltare

```bash
cd app
pnpm install
THINKFOLD_VAULT=/tmp/proba pnpm dev
```

## Site-ul

Paginile de prezentare se construiesc separat, ca fișiere statice, fără aplicație: `pnpm build:site`, apoi `pnpm test:site`. Rezultatul e în `app/site/out`.

Tot `pnpm build:site` construiește și demo-ul (`/demo`, `/ro/demo`): interfața adevărată, în browser, cu notițe de probă ținute în memorie. Codul e în `app/demo`, iar verificarea e `pnpm test:demo`.

- Textele și componentele stau în `app/src/ui/site`. Lista paginilor e în `pages.ts`.
- Cum adaugi un articol sau o pagină: [docs/seo.md](docs/seo.md). Cum se publică: [docs/publicare.md](docs/publicare.md).

Cum contribui: [CONTRIBUTING.ro.md](CONTRIBUTING.ro.md). Cum e gândit: [docs/decizii.md](docs/decizii.md). Ce s-a schimbat în fiecare versiune: [CHANGELOG.ro.md](CHANGELOG.ro.md).

## Licență

[Apache-2.0](LICENSE). Licențele bibliotecilor folosite sunt în pachet, în `THIRD-PARTY.md`.
