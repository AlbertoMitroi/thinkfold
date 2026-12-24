# Publicarea paginilor publice

Site-ul de la `thinkfold.app` prezintă aplicația. Aplicația nu rulează acolo: se instalează pe calculator. Lista paginilor e în `app/src/ui/site/pages.ts`.

Site-ul e în 15 limbi: engleza pe adresele principale (`/install`), româna sub `/ro` (`/ro/instalare`), celelalte sub codul lor, cu numele englezești ale paginilor (`/es/install`).

Paginile se construiesc ca fișiere statice, în `app/site/out`, și stau pe Vercel. Configurația e în `app/site/vercel.json`: comenzile de construire, antetele de securitate și regulile pentru limbă.

Nimic nu se publică fără acordul lui Alberto.

## Înainte de prima publicare

| Ce | De ce |
|---|---|
| Depozitul de pe GitHub e public | „Vezi codul”, licența și `docs/firme.md` duc acolo |
| Pachetul `thinkfold` e pe npm | Altfel, instalarea nu merge |
| `app/site/public/install.md` există | Promptul trimite asistentul la el |
| Fișierul `LICENSE` e în depozit, cu licența din `app/src/ui/public.ts` | Paginile `/license` și `/ro/licenta` trimit la el |
| Funcția de documente e în pachetul publicat (`thinkfold sources add`, `thinkfold wiki`) | Site-ul o descrie în articole, `/faq` și `/compare`, în ambele limbi |
| [Raportarea privată a vulnerabilităților](https://docs.github.com/en/code-security/how-tos/report-and-fix-vulnerabilities/report-privately) e pornită pe GitHub | Pagina de contact și `/.well-known/security.txt` trimit la ea |

Apoi verifici, din `app/`:

```bash
pnpm build:site && pnpm test:site
```

## Prima dată

1. Intri pe https://vercel.com cu contul de GitHub.
2. **Add New > Project** și alegi depozitul.
3. La **Root Directory** pui `app/site`. Lași pornit „Include files outside the root directory”: paginile stau în `app/src`.
4. Restul vine din `vercel.json`. Nu trebuie nicio variabilă.
5. Apeși **Deploy**. Primești o adresă care se termină în `vercel.app`.
6. Te uiți, în ambele limbi, la prima pagină, la `/install` și `/ro/instalare`, la un articol, la butonul de limbă și la meniul de pe telefon. În jurnalul construirii, versiunea pnpm trebuie să înceapă cu 10.

Din terminal, fără GitHub, pornind din rădăcina depozitului:

```bash
npx vercel@latest link
```

În proiectul creat pui același Root Directory, din **Settings**. Fără `--prod` primești doar o adresă de probă:

```bash
npx vercel@latest
```

```bash
npx vercel@latest --prod
```

Înainte de domeniu, pe adresa `vercel.app`, deschide consola browserului pe prima pagină, `/faq` și un articol: nu trebuie să apară erori de Content-Security-Policy. Apasă butonul de copiere.

## Domeniul

1. În proiect, **Settings > Domains > Add Existing**, scrii `thinkfold.app`.
2. Vercel propune și `www.thinkfold.app`. Îl pui să trimită spre `thinkfold.app`, nu invers: adresele canonice sunt fără `www`.
3. La firma de unde e cumpărat domeniul, pui înregistrările DNS arătate de Vercel. De obicei: o înregistrare `A` pentru `thinkfold.app` (nume `@`) și una `CNAME` pentru `www`. Valorile se iau din pagina proiectului, nu din documente vechi. Ștergi înregistrările `A`, `AAAA` sau `CNAME` vechi pe aceleași nume.
4. Aștepți până Vercel arată „Valid Configuration”, de la câteva minute la o zi. Certificatul HTTPS se face singur. Domeniile `.app` merg doar pe HTTPS.
5. Verifici:

   ```bash
   dig +short thinkfold.app
   ```

   ```bash
   curl -sI https://www.thinkfold.app
   ```

Ce faci după publicare, pentru căutare și asistenți, e în `seo.md`.

## Limba la adresa principală

Regulile sunt în `redirects`, din `app/site/vercel.json`, și se aplică doar pe `/`. Orice altă adresă rămâne în limba ei. În ordine:

1. Cookie `limba=ro`: `/ro`. La fel pentru fiecare limbă; regulile le scrie `pnpm limbi`.
2. Fără cookie, țara (antetul `x-vercel-ip-country`, pus de Vercel după adresa IP): `RO` și `MD` merg la `/ro`, `MX` la `/es`. Lista e în `COUNTRIES`, din `app/scripts/limbi-lib.mjs`. Țările cu mai multe limbi (Elveția, Belgia, Canada, India) lipsesc: acolo hotărăște browserul.
3. Fără cookie, prima limbă cerută de browser (`accept-language`).
4. Altfel, engleza.

Cookie-ul `limba` (codul limbii, un an, fără identificator) îl pune `app/site/public/site.js`, doar la apăsarea butonului de limbă. E singurul cookie al site-ului, iar `/privacy` spune asta: dacă schimbi regula sau cookie-ul, schimbă și `app/src/ui/site/legal.ts`.

`pnpm test:site` încearcă regulile pe serverul de probă, cu antetul de țară inventat. După publicare trebuie verificate pe Vercel. Cookie-ul se poate verifica de oriunde. Primul răspuns e 307 spre `/ro`, al doilea 200:

```bash
curl -sI -b limba=ro https://thinkfold.app/
```

```bash
curl -sI -b limba=en https://thinkfold.app/
```

Țara nu se poate încerca cu `curl -H`: Vercel pune singur `x-vercel-ip-country`, peste ce trimiți. Verifică de pe o conexiune adevărată din altă țară, printr-un VPN sau cu ajutorul cuiva aflat acolo: într-o fereastră privată, cu browserul în engleză, `thinkfold.app` trebuie să rămână pe engleză. Apoi oprești VPN-ul (sau treci pe un telefon cu rețea din România, tot cu browserul în engleză și fereastră privată): trebuie să ajungi la `/ro`.

## După fiecare schimbare

**Cu depozitul legat de Vercel, orice push pe `main` publică singur.** Celelalte ramuri primesc adrese de probă. Dacă vrei să publici doar de mână, pui în `vercel.json`:

```json
"git": { "deploymentEnabled": false }
```

Dacă ai schimbat aplicația sau un titlu, refă întâi pozele: vezi `seo.md`.

Dacă a ieșit prost, te întorci la varianta dinainte din pagina proiectului, cu **Instant Rollback**.

## De știut

- Antetele și regulile de limbă se schimbă doar în `vercel.json`. `pnpm test:site` le aplică pe un server mic (`tests/static.mjs`), dar acela nu e Vercel. După prima publicare, verifică de pe adresa primită:

  ```bash
  curl -sI https://thinkfold.app/install
  ```

  Trebuie să vezi `content-security-policy`. La `/nori.webp` și `/og/blog.jpg`, `cache-control` cu `max-age=604800`. La `/llms-full.txt`, `/ro/llms.txt`, `/ro/llms-full.txt`, `/ro/install.md` și `/.well-known/security.txt`, răspuns 200.

- O regulă nouă se scrie ca expresie regulată, fără `:nume` și fără `(?:` (un grup într-un grup nu e primit de Vercel), și nu pune un antet pus deja de altă regulă pe aceeași adresă.
- Politica de securitate nu lasă nimic de pe alte servere. Statisticile Vercel, un formular sau un font din afară cer schimbarea ei și a paginilor `/privacy` și `/ro/confidentialitate`.
