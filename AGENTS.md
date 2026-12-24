# Pentru agenți

Citește întâi `README.md`, apoi `docs/decizii.md`.

## Unde e ce

Codul e în `app/`, documentele în `docs/`, clipurile de prezentare în `videos/`. Comenzile `pnpm` se rulează din `app/`.

- `app/src/core`: funcții pure, fără disc și fără browser. Nume, legături, hartă, `[[legături]]` în Markdown.
- `app/src/core/vault.ts`: regulile notițelor (creare, redenumire, gunoi, căutare), la coadă și cu verificare de versiune.
- `app/src/core/tree.ts`: ce e un dosar și cum arată arborele. Un dosar e un folder adevărat, cu calea lui întreagă (`Notes/Finance/1 Baza`). `Notes/` și `Boards/` sunt locul pentru ce stă liber, iar `Days/`, `Files/`, `Chats/`, `Sources/` și `Calendar/` nu sunt dosare. În interfață: `app/src/ui/dirs.tsx`.
- Calendarul: `core/calendar.ts` are regulile de repetare, antetul unei intrări și `.ics`; o intrare e o notiță din `Calendar/`, iar `core/vault.ts` o scrie (`addEntry`, `editEntry`, `tick`). În interfață `ui/days.tsx` și `ui/calendar/`: `pad.tsx` e blocul de foi, `curl.ts` geometria îndoiturii. Numele câmpurilor (`kind`, `day`, `repeat`, `amount`, `currency`, `until`, `logo`, `paid`, `since`) nu se traduc și nu se schimbă: sunt în fișierele omului. `ui/calendar/logos.ts` e generat de `scripts/sigle.mjs` din simple-icons (CC0) și din `ui/calendar/sigle/` (de pe svgl.app, cu sursele în `README.md` de acolo).
- `app/src/server`: singurul loc care atinge discul. `vault.ts` scrie atomic. `store.ts` hotărăște cine are voie, `pass.ts` ține cheia și codurile, `phone.ts` vorbește cu Tailscale, `connect.ts` leagă asistenții, `config.ts` citește alegerile omului și regulile firmei. Citește `SECURITY.md` înainte să schimbi ceva aici.
- Documentele și wiki-ul: `core/sources.ts` și `core/wiki.ts` au regulile (ce se cere unui asistent, cum se scrie o pagină fără să se piardă ce era), `server/papers.ts` citește fișierele, `server/engines.ts` pornește asistentul fără nicio unealtă, `server/wiki.ts` ține o trecere și o anulează. Textul unui document poate fi ostil: tot ce întoarce asistentul trece prin `pagesOf` și `putPage`.
- `app/cli`: comanda `thinkfold`. `app/mcp`: uneltele pentru asistenți. Se construiesc împreună, în `app/dist`.
- Aplicația nativă: `app/cli/native.ts` aduce Electron și o asamblează la om, `app/cli/desktop.ts` e fereastra (meniu, taste, clic dreapta), pornită din pachetul npm. Pagina află de ea din `data-shell` (`ui/boot.ts`) și primește comenzile meniului prin evenimentul `thinkfold` (`ui/shell.tsx`). Versiunea și sumele de control sunt în `app/cli/electron.json`, scris de `scripts/electron.mjs`. Verificare: `pnpm test:nativ`, după `pnpm pachet`.
- Actualizarea: `app/cli/update.ts` (`update` aduce pachetul, `settle` pune calculatorul la punct cu codul nou), `app/src/server/update.ts` (ce spune npm, încuietoarea, starea), `app/src/ui/version.tsx` (Setări și fereastra cu pași). La o versiune nouă scrii în `app/src/core/news.ts` ce se schimbă pentru om: `pnpm pachet` se oprește fără asta. Ce trebuie mutat la om de la o versiune la alta se pune în `settle`, nu într-o comandă nouă.
- Bara laterală: `app/src/ui/side.tsx` (ascunsă, lățită, chemată de la margine), cu alegerea în `ui/look.ts` și starea dinaintea primei desenări în `ui/boot.ts`. Verificare: `node tests/bara.mjs`, inclus în `pnpm test:app`.
- `app/scripts/pachet.mjs`: face pachetul npm, în `app/pachet`. Nu publica fără acordul userului.
- `app/scripts/lansare.mjs` (`pnpm lansare`): după npm, pune tag-ul și face release-ul de pe GitHub; regulile sunt în `lansare-lib.mjs`, pașii în `docs/lansare.md`. `CHANGELOG.md` și `CHANGELOG.ro.md` se scriu din `app/src/core/news.ts`, cu `pnpm lansare --scrie`, nu de mână. `--da` publică fără să întrebe: doar cu acordul userului.
- `app/src/app/api`: rute subțiri peste `server`.
- `app/src/ui`: interfața. `session.ts` e salvarea unui fișier deschis, `use-document.ts` o leagă de React.
- Harta: `core/regions.ts` hotărăște ținuturile (dosare, teme din legături) și așezarea, `ui/map-camera.ts` ține zoomul și gesturile, `ui/map-draw.ts` desenează pe canvas, iar `ui/map.tsx` le leagă.
- `app/src/ui/history`: pagina `/second-brain` și `/ro/second-brain`. Textele în `text.ts`, sursele în `sources.ts`, desenele în `art.tsx`.
- `app/src/ui/root.tsx`: `<html>` și fonturile. Fiecare grup din `app/src/app` are layoutul lui, ca limba paginii să fie corectă.
- `app/site`: site-ul public, un proiect Next separat, cu engleza pe adresele principale și româna sub `/ro`. Rutele din `site/app` au câteva rânduri; corpul paginilor stă în `src/ui/site/pagini`, lista lor în `src/ui/site/pages.ts`. Limba după țară și alegerea omului sunt în `site/vercel.json`. Nu publica fără acordul userului: vezi `docs/publicare.md`.
- Pe site, o legătură se scrie cu adresa românească fără `/ro` (`/instalare#de-mana`), iar `src/ui/site/lang.tsx` o duce în limba paginii. O ancoră nouă folosită din altă pagină intră în `IDS`.
- Site-ul public nu are React: `app/scripts/static.mjs` îl scoate după build, iar meniul, copierea, căutarea din Întrebări, demo-ul din fereastră și creierul cu foaia care se strâng în logo la scroll (`src/ui/site/meet.tsx`) merg din `app/site/public/site.js`. Un component `'use client'` nou pe o pagină publică are nevoie de perechea lui acolo.
- `app/demo`: demo-ul de la `/demo` și `/ro/demo`, singura excepție cu React. E interfața adevărată peste un disc ținut în memorie: `server.ts` răspunde în locul API-ului, `seed.ts` are notițele de probă. O rută nouă de API folosită de interfață are nevoie de perechea ei în `demo/server.ts`. Verificare: `pnpm test:demo`.
- Export și tipărire: `src/core/export` (fără browser și fără disc, folosit și de CLI), `src/ui/export.tsx` și `src/ui/export-load.ts`.
- Pozele aplicației de pe site se refac cu `node scripts/captura.mjs`, după `pnpm build`, în ambele limbi, din notițele demo-ului. Imaginile de distribuire, cu `node scripts/previzualizare.mjs`, după `pnpm build:site` (cu o bucată din nume, doar pe acelea). Logourile altor aplicații sunt în `site/public/logo` și aparțin proprietarilor lor.
- Simbolul: `app/icons/thinkfold.svg` e desenul întreg, `app/src/app/icon.svg` cel mic, pentru cel mult 24 de pixeli, iar `Emblem` din `app/src/ui/ink.tsx` e sigla din pagini. După o schimbare: toate trei, apoi `node scripts/iconite.mjs`, pe macOS.
- `app/src/ui/ink.tsx`: tot ce pare desenat cu markerul. Stilul stă în `app/src/app/globals.css`, pe variabile.

## Reguli

- Notițele utilizatorului nu se pierd și nu se rescriu fără motiv. Deschiderea unei notițe nu scrie nimic pe disc.
- Teste și încercări doar pe un folder temporar (`THINKFOLD_VAULT`), niciodată pe `~/Thinkfold`.
- Nicio cerere către alte servere: fonturile și planșele merg fără internet. Fără telemetrie.
- Testele nu ating instalarea sau asistenții omului: `THINKFOLD_HOME`, `THINKFOLD_USER` și `HOME` temporare, `THINKFOLD_TAILSCALE` inventat.
- O comandă, o cale sau o regulă schimbată se schimbă și în `README.md`, `docs/firme.md`, `docs/companies.md` și `app/site/public/install.md`, în ambele limbi (`README.ro.md`, `SECURITY.ro.md`, `app/site/public/ro/install.md`).
- Testele nu pornesc niciodată Claude sau Codex adevărat: consumă din abonamentul omului. Programele inventate sunt în `app/tests/motor.mjs`.
- Orice text pentru om se scrie în română și în engleză: `t('română', 'English')`, chemat la desenare, nu într-o constantă de modul. `tests/texte.test.ts` prinde ce a rămas doar în română. Fără liniuța lungă, în nicio limbă. Apoi `pnpm limbi` și traducerile lipsă, după `docs/limbi.md`: o limbă începută trebuie să fie întreagă.
- Celelalte limbi vin din `app/src/limbi/<cod>/`, după textul englezesc. Fără fraze lipite din bucăți: `{valori}`, `many` și `rich`. După un text nou, `pnpm limbi`. Vezi `docs/limbi.md`.
- Numele folderelor de pe disc (`Notes/`, `Days/`), ale câmpurilor din antet, ale uneltelor MCP și ale comenzilor sunt în engleză și nu se traduc. Folderele vechi, cu nume românești, merg mai departe neschimbate: `app/src/core/names.ts`. Nu scrie un nume de folder de mână, ia-l din `FOLDERS`.
- În istorie intră doar ce are sursă. Ce credem noi stă separat, la „Ce urmează?”.
- În meniu apare doar ce există.
- Numele unui dosar stă în adresă doar după `#`, ca să nu ajungă la server.
- Next.js 16: citește `app/node_modules/next/dist/docs` înainte să folosești un API din memorie.
- Lucrează în worktree propriu, sub `.claude/worktrees`, apoi adu munca pe `main`.
- Verificările se fac local, nu pe GitHub. Acolo rămâne doar Windows (`.github/workflows/ci.yml`), pornit cu mâna înainte de o versiune nouă, cu acordul userului.
- După o schimbare vizibilă: `pnpm build && pnpm test:app`, din `app/`. Pentru comandă, MCP sau server și `pnpm test:mcp`, apoi `pnpm pachet && pnpm test:pachet`. Pentru fereastra nativă și `pnpm test:nativ`. Tot pentru comandă, server și fereastră, `pnpm test:linux`, cu Docker pornit. Pentru paginile publice și `pnpm build:site && pnpm test:site && pnpm test:demo`.
