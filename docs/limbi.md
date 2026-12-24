# Limbi

Româna și engleza stau în cod, pereche. Celelalte 13 (`es`, `pt`, `fr`, `de`, `it`, `pl`, `ru`, `tr`, `id`, `hi`, `ja`, `ko`, `zh`) stau în dicționare: `app/src/limbi/<cod>/<parte>.json`, cu textul englezesc drept cheie.

- O traducere lipsă apare în engleză.
- O limbă apare în meniu, la întrebarea din `thinkfold setup`, în sitemap și în `hreflang` doar când e completă. Lista o scrie `pnpm limbi` în `app/src/limbi/gata.json`, iar tot el pune trimiterile în `app/site/vercel.json`.
- O limbă începută (cu cel puțin un text) trebuie să fie completă: altfel cade `tests/limbi.test.ts`.

## Adaugi un text

| Ce ai | Cum scrii |
|---|---|
| text simplu | `t('Caută', 'Search')` |
| cu valori | `t('Salut, {name}', 'Hello, {name}', { name })` |
| cu număr | `many(n, 'o notiță', 'notițe', 'one note', 'notes')`, sau propoziții întregi cu `{n}` |
| cu elemente în frază | `rich(t('Scrie <1>[[</1> și alege.', 'Type <1>[[</1> and pick one.'), [(c) => <code>{c}</code>])` |
| același cuvânt, alt sens | `t('Nou{@filtru}', 'New{@filter}')`: partea cu `@` nu se vede |
| pagini publice | `const t = pick(l)`, apoi la fel |
| cuvânt subliniat într-un titlu | `t('Începe cu _un document._', 'Start with _one document._')`, desenat de `Marked` din `src/ui/site/chrome.tsx` |
| text care intră în fișiere și e recunoscut mai târziu (titluri în wiki, documente, conversații) | `word('page', { n })`, din `src/core/words.ts`, cu toate limbile una lângă alta: așa e recunoscut și după ce omul schimbă limba |
| obiecte și liste întregi | `render(l, obiectul englezesc)` |
| ancore | `id('ro', 'en')`: nu se traduc |
| text într-un desen SVG | `<Label>` din `src/ui/fit.tsx`, nu `<text>`: se micșorează ca să încapă. `max` e lățimea formei din jur; `en=""` la o frază cu valori, ca să hotărască doar forma |

- Nu lipi fraze din bucăți: ordinea cuvintelor diferă. `pnpm test` cade și numește fișierul.
- `t()` se cheamă la desenare, nu într-o constantă de modul.
- Apoi `pnpm limbi` (strânge textele în `src/limbi/_sursa`) și `pnpm test`.
- Text rămas în forma veche (șablon în `t`, bucăți lipite): `node scripts/limbi-trecere.mjs` îl trece singur și spune ce a lăsat.
- Ramura sistemului are două commit-uri: sistemul și ce a trecut scriptul. Peste o bază mai nouă: `git cherry-pick` pe primul, apoi `node scripts/limbi-trecere.mjs && pnpm limbi` și un commit cu rezultatul.

## Traduci

Din `app/`:

```bash
pnpm limbi es aplicatie
```

```bash
pnpm limbi es src/limbi/_de-tradus/es.json
```

1. Prima comandă scrie `src/limbi/_de-tradus/es.json`: numai ce lipsește sau e greșit, cu regulile, termenii ficși din `docs/ton.md`, locul din cod și lungimea maximă.
2. Traducătorul completează `tr` și dă înapoi tot fișierul.
3. A doua comandă pune ce trece verificarea și spune pe nume ce a lăsat.
4. Repeți până nu mai lipsește nimic. `pnpm limbi` arată starea fiecărei limbi; `pnpm limbi es`, fără parte, pune într-un singur fișier tot ce lipsește.

Părțile sunt `aplicatie`, `unelte` (terminal, server, MCP), `demo`, `site`, `articole`, `istorie`. Începe cu `aplicatie`: de acolo vin numele de pe butoane, pe care celelalte părți le refolosesc. Fără nume de parte, fișierul le cuprinde pe toate.

## Ce nu se traduce

- Numele: Thinkfold, MCP, Markdown, Excalidraw, Tailscale, Ollama.
- Comenzile, numele folderelor de pe disc, numele uneltelor MCP, cheile din `policy.json`.
- Uneltele MCP și descrierile lor, plus cererea către asistent pentru wiki: română sau engleză.

## După ce o limbă e completă

1. `pnpm build && node scripts/captura.mjs <cod>`: pozele aplicației.
2. `pnpm build:site && node scripts/previzualizare.mjs && pnpm build:site`: imaginile de distribuire.
3. `pnpm test && pnpm test:app && pnpm test:site && pnpm test:demo`.
4. Privește site-ul, aplicația și demo-ul la 1440 și 390 px.
5. Adu la zi ce numește limbile: `README.md`, `README.ro.md` (inclusiv `thinkfold lang`), paginile de comparație (`src/ui/site/compare.ts`).

## Adaugi o limbă

1. O linie în `LANGS` din `src/core/lang.ts`: numele în limba ei, eticheta, formatul pentru date și numere, moneda propusă în calendar.
2. Țările ei în `COUNTRIES` din `scripts/limbi-lib.mjs`, și cum se adresează cititorului în `YOU` din `scripts/limbi.mjs`.
3. Dacă are alt alfabet: un font de mână în `src/app/limbi.css` și, la nevoie, înălțimea rândului.
4. `pnpm limbi` îi face folderul.

O limbă scrisă de la dreapta la stânga (araba) cere în plus `dir="rtl"` și o trecere prin CSS: nu e făcută.

## Limba de probă

`xx` se face singură din engleză: litere cu semne, cu 40% mai lungă, între `⟦ ⟧`. Ce apare fără semne n-a trecut prin sistem.

- Aplicația și terminalul: `THINKFOLD_LANG=xx`.
- Site-ul și demo-ul: `THINKFOLD_LIMBI=xx pnpm build:site`, apoi `/xx`.
