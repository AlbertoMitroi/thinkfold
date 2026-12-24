# Decizii

Ce s-a hotărât despre Thinkfold, cu data. Ce e doar propunere e scris separat, la final.

## 23 decembrie 2026

- **Numele** e Thinkfold, cu domeniul `thinkfold.app`.
- **Pentru orice subiect.** Exemplele sunt generale: rețete, călătorii, învățat, proiecte. Nu ne legăm de un domeniu.
- **Open source și gratuit.** Thinkfold se instalează pe calculatorul omului, pe macOS și Windows (și Linux). Un produs plătit poate veni mai târziu. Hotărârea înlocuiește „Thinkfold Cloud” și „totul în cloud”.
- **Notițele sunt fișiere** Markdown și Excalidraw, în folderul omului. Fără cont.
- **Se instalează cu un prompt** dat oricărui asistent care poate rula comenzi. Pașii sunt în `app/site/public/install.md`.
- **Asistenții lucrează prin MCP**, iar aceleași lucruri se pot face din terminal, cu `thinkfold`.
- **Documentele devin wiki.** Omul alege documente și un asistent pe care îl are deja, iar acesta face pagini legate, în dosarul Wiki.
- **Telefonul intră prin Tailscale**, criptat, fără nimic deschis spre internet.
- **Bun și pentru firme:** reguli puse de administrator, jurnal, fără telemetrie. Vezi `firme.md`.
- **Stilul**: cer albastru și avion de hârtie pe pagina de start; bară bleu, hârtie crem și titluri cu markerul în aplicație.
- **Dosare ca foldere adevărate**, oricât de adânci, cu arborele în stânga și fiecare dosar ca pagină. Notițele și planșele stau împreună în ele. Un nume rămâne unic în tot folderul, deci legăturile nu depind de dosar. Etichetele rămân pentru ce se întâlnește în mai multe dosare.
- **Harta se citește ca o hartă de drumuri:** de departe se văd dosarele, de aproape notițele, iar derularea mărește. Tragi harta, nu notițele.
- **Pagina `/second-brain`** spune istoria gândirii dincolo de creier. Engleza e limba principală, româna e la `/ro/second-brain`. Istoria are surse, iar părerea noastră e separată.
- **Pe disc, totul în engleză**, în orice limbă a interfeței: foldere, câmpuri din antet, unelte MCP. Un folder se poate muta la altcineva sau pe alt calculator fără traduceri. Folderele făcute înainte de versiunea publică au nume românești; aplicația le recunoaște și scrie mai departe în ele, fără să redenumească nimic.
- **15 limbi.** Româna și engleza se scriu, fiecare în limba ei, și stau perechi, la locul lor (`t(...)`). Celelalte 13 sunt traduse din engleză, în `app/src/limbi`: vezi `limbi.md`. Araba așteaptă, fiindcă cere și aranjarea de la dreapta la stânga. Alegerea e în configurația locală, nu în notițe; până atunci o dau browserul (`Accept-Language`) sau sistemul. Doar paginile aplicației citesc antetele, deci se desenează la cerere; paginile publice rămân statice. Numele folderelor, adresele, formatele fișierelor și numele uneltelor MCP nu se traduc.
- **Site-ul public stă pe Vercel**, la `thinkfold.app`, ca fișiere statice din `app/site`. Pașii sunt în `publicare.md`.
- **Tipărirea și exportul pornesc din același document curat** (PDF, Word, HTML, Markdown, text). PDF-ul îl face fereastra de tipărire a browserului: un PDF scris de noi ar cere un font TrueType cu diacritice și un motor de pagini în pachet.
- **Site-ul e pe engleză la adresele principale**, cu româna la `/ro/...`. Limba se alege după țară, o singură dată, pe `/`; butonul din antet câștigă mereu.
- **Demo-ul e aplicația adevărată**, în browser, cu exemple care țin cât fila. Nu trimite nimic și se iese cu un buton.
- **Logourile se iau de pe `svgl.app`**, apoi stau în proiect: nici site-ul, nici aplicația nu le cer din altă parte. Mărcile aparțin proprietarilor lor.
- **Mai multe programe pot scrie deodată** în folder (aplicația, terminalul, MCP): fiecare schimbare ia pe rând zăvorul `.thinkfold/lock`.
- **Calendarul e o foaie de calendar.** Se trage de colț și se rupe; săgețile fac la fel. Fără bibliotecă de animație, iar cu mișcare redusă luna doar se schimbă.
- **O intrare din calendar e o notiță** în `Calendar/`, cu câmpurile în antet. Se leagă, se caută și se scrie de mână. Un câmp greșit rămâne în fișier și apare la „De reparat”.
- **Calendarul doar notează.** Nu plătește, nu se leagă de bănci și nu schimbă valute: totalurile sunt pe fiecare monedă.
- **Bifele se urmăresc din luna în care ai adăugat intrarea**, ca un abonament vechi să nu vină cu restanțe inventate.
- **Siglele stau în aplicație** (simple-icons, CC0, iar cele color de pe svgl.app) și se încarcă doar în calendar. Ce nu e acolo primește o pătrățică de hârtie cu prima literă sau imaginea ta. Mărcile sunt ale proprietarilor lor.
- **Export `.ics`, fără import deocamdată.**

## Alese de noi, de confirmat

- **Server local mic și interfață web**, cu iconiță proprie, în loc de aplicație nativă. Același cod merge pe calculator și pe telefon.
- **Un singur pachet npm**, cu toate bibliotecile în el. Instalarea nu mai descarcă altceva.
- **Asistentul care face wiki-ul pornește fără unelte** și răspunde doar cu text. Paginile le scrie Thinkfold, după regulile lui, iar o rulare se poate anula.
- **Licența Apache-2.0**: permisivă, cunoscută în firme, cu acord explicit pentru patente.

## Cum arată

Referințele alese, în `referinte/`:

- `pagina-de-start.webp`
- `acasa.webp`
- `notita.webp`
- `plansa.webp`
- `al-doilea-creier-antet.webp` și `al-doilea-creier-pagina.webp`: doar pentru aspect. Au greșeli de conținut (numele lui Gilbert, demonstrația lui Engelbart pusă în 1962); textul bun e în `app/src/ui/history/text.ts`.

Culorile și fonturile sunt variabile în `app/src/app/globals.css`. Ce pare desenat de mână e în `app/src/ui/ink.tsx`.

## Lăsate pentru mai târziu

- Inbox, spații, recapitulare, întrebări către AI în aplicație.
- Aplicație nativă, semnată, pentru cine nu are Node.
- Varianta cloud, cu conturi și criptare în browser. E întreagă pe branch-ul `cloud-arhiva`, dar nu mai e întreținută.
