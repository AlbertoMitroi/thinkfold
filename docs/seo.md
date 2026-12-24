# Găsit de căutare și de asistenți

## Limbi

- Engleza e pe adresele principale (`/features`), româna sub `/ro` (`/ro/functii`), celelalte sub codul lor (`/es/features`). Perechile română-engleză sunt în `pages.ts`, un rând pentru amândouă.
- Fiecare pagină are adresa canonică în limba ei și `hreflang` pentru toate limbile și `x-default` (engleza). Aceleași sunt și în sitemap. Ele ies din `langs()`, din `pages.ts`.
- Doar `/` se mută singură în limba omului, după cookie, țară sau browser: vezi `publicare.md`. Un robot din SUA, fără `accept-language`, vede engleza.
- Textele stau perechi, cu `t('română', 'English')`, iar celelalte limbi vin din `app/src/limbi`. Ancorele la care trimit alte pagini sunt în `IDS`, din `app/src/ui/site/lang.tsx`.

## Ce există

| Ce | Unde |
|---|---|
| Titlu, descriere, adresă canonică, imagine de distribuire | `app/src/ui/site/pages.ts`, un rând pe pagină, în ambele limbi |
| Date structurate (proiect, site, aplicație, cod sursă, articole, întrebări, fir de navigare) | `app/src/ui/site/ld.tsx` |
| Sitemap, robots, manifest | `app/site/app` |
| `llms-full.txt` și `ro/llms-full.txt`, textul întreg al paginilor | `app/scripts/static.mjs`, din paginile construite |
| `llms.txt` și `ro/llms.txt` | `app/src/ui/site/llms.ts` |
| `security.txt` | `app/site/public/.well-known` |
| RSS | `/blog/rss.xml` și `/ro/blog/rss.xml` |
| Pașii pentru asistenți | `app/site/public/install.md` și `ro/install.md`, legate din paginile de instalare, `llms.txt` și `robots.txt` |
| Promptul, comenzile, licența, adresa codului | `app/src/ui/public.ts` |
| Imaginile de distribuire, 1200×630 | `app/site/public/og`, `<limba>-<pagina>.jpg`, făcute de `scripts/previzualizare.mjs` |
| Capturile din aplicație | `app/site/public/capturi/<limba>`, făcute de `scripts/captura.mjs` |

Toate se citesc din aceeași listă, deci o pagină nouă apare singură în sitemap și în `llms.txt`. În `tests/site.mjs` îi adaugi perechea de adrese în `PAIRS`.

În datele structurate, prețul e 0, pentru că aplicația e gratuită. Note, recenzii sau numere de utilizatori nu se pun cât timp nu există.

`robots.txt` lasă toți roboții, inclusiv pe cei ai asistenților AI: și pentru căutare, și pentru antrenare.

Pentru răspunsurile din asistenți contează același lucru ca pentru căutare: răspunsul scurt sus, titluri ca întrebări, surse. Google spune că nu folosește `llms.txt` și nu mai arată întrebările frecvente în rezultate. Le ținem pentru celelalte unelte, nu ne bazăm pe ele.

## Un articol nou

1. Fă fișierul în `app/src/ui/site/articles`, după modelul unuia existent. Răspunsul stă în `answer`.
2. Sursele: deschide pagina, verifică afirmația, apoi adaug-o în `sources.ts`. În text o citezi cu `[cuvinte](#id)`.
3. Desenul: un rând nou în `app/src/ui/site/art-continut.tsx`, cu același nume ca adresa articolului.
4. Pune articolul în lista din `articles/index.ts` și alege-i tema (`topic`): după ea se grupează pe `/blog`.
5. Scrie și varianta engleză, după comentariul din `articles/index.ts`.
6. Refă imaginea de distribuire și verifică, din `app/`:

   ```bash
   pnpm build:site && node scripts/previzualizare.mjs && pnpm build:site
   ```

   ```bash
   pnpm test && pnpm test:site
   ```

`pnpm test` cere 600 până la 1000 de cuvinte, fiecare sursă citată și cel puțin o legătură către o pagină a produsului. În `tests/site.mjs` adaugi perechea de adrese în `POSTS`.

Când schimbi textul unui articol, pune data în `updated`. La celelalte pagini, data stă în `pages.ts`.

## Fără React și cât mai ușor

După construire, `app/scripts/static.mjs` scoate din pagini tot JavaScript-ul Next și lasă doar `app/site/public/site.js`: meniul de pe telefon, butoanele de copiere și căutarea din `/intrebari`. O componentă nouă cu `'use client'` pe o pagină publică nu pornește singură: comportamentul ei se scrie și în `site.js`. `pnpm test:site` pică dacă apare una.

Fonturile nu se preîncarcă. Măsurat la 390 px, cu rețea și procesor încetinite, preîncărcarea întârzia prima desenare cu 300 ms. Rezervele din `continut.css`, potrivite la măsură, țin pagina pe loc până vin fonturile.

Pozele de fundal (`nori.webp`, `nori-start.webp`) au 1440 px lățime. Dacă le refaci, păstrează transparența la calitate maximă, altfel apar dungi în nori.

## Când se schimbă aplicația

Comenzile, asistenții și regulile pentru firme apar pe site așa cum sunt în cod. La o schimbare în `app/cli`, `connect.ts`, `phone.ts` sau `config.ts`, uită-te la paginile de instalare, asistenți, telefon, firme și securitate (în ambele limbi), la `docs/firme.md` și `docs/companies.md` și la tabelul din `help.ts`.

Capturile se fac din aplicația construită, pe un folder temporar cu notițe de exemplu:

```bash
pnpm build && node scripts/captura.mjs
```

## După publicare

1. **Google Search Console:** adaugă domeniul, confirmă-l prin DNS, trimite `https://thinkfold.app/sitemap.xml` (are toate limbile).
2. **Bing Webmaster Tools:** la fel. Poate importa direct din Search Console.
3. Pune o pagină și un articol în [Rich Results Test](https://search.google.com/test/rich-results) și în [Schema Markup Validator](https://validator.schema.org).
4. **IndexNow**, pentru Bing și celelalte motoare din protocol ([documentația](https://www.indexnow.org/documentation)): alegi o cheie de 8 până la 128 de caractere, o pui ca `<cheia>.txt` în `app/site/public`, publici, apoi trimiți adresele din sitemap. `static.mjs` șterge fișierele `.txt` de la rădăcină în afară de cele știute, deci adaugi întâi numele cheii în excepția de acolo. Bing Webmaster Tools are și el un buton de trimitere, dacă nu vrei cheie.
5. Peste câteva săptămâni, întreabă un asistent cu căutare „ce e Thinkfold?” și „what is Thinkfold?” și vezi ce pagină citează.
6. Trimite cuiva un link și uită-te la imaginea de distribuire.
7. Verifică din nou `/compare` la câteva luni: Obsidian și Notion se schimbă. Textele celor două limbi stau împreună. Data verificării e în `app/src/ui/site/compare.ts`.
8. Datele articolelor sunt din ziua în care au fost scrise. Dacă publici mult mai târziu, pune data publicării.
9. `security.txt` expiră la 1 decembrie 2027. Mută data înainte: testul pică după ea.
