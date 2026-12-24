import { type Lang, pick } from '../../core/lang'
import type { Block } from './rich'

/** Ghidul de la /ajutor. `id` e ancora: alte pagini trimit la ea, deci nu se schimbă fără să cauți cine o folosește. */
export type Row = [string, string]
export type Topic = { id: string; name: string; title: string; body: Block[]; table?: { head: Row; rows: Row[]; code?: boolean }; more?: Block[] }

const KEYS: Row[] = [
  ['⌘K sau Ctrl K', 'Caută în titluri și în textul notițelor'],
  ['⌘J sau Ctrl J', 'Scrie repede un rând în pagina de azi'],
  ['/', 'Deschide meniul cu titluri, liste, căsuțe, tabele și planșe'],
  ['[[', 'Leagă notița de alta, aleasă din listă'],
  ['⌘B sau Ctrl B', 'Text îngroșat'],
  ['⌘I sau Ctrl I', 'Text înclinat'],
  ['⌘Z sau Ctrl Z', 'Anulează ultima schimbare'],
  ['Esc', 'Închide fereastra deschisă'],
]
const SIGNS: Row[] = [
  ['# Titlu', 'Titlu mare. Cu două sau trei semne #, titlul e mai mic'],
  ['**gras**', 'Text îngroșat'],
  ['*înclinat*', 'Text înclinat'],
  ['- pâine', 'Listă cu puncte'],
  ['1. primul', 'Listă numerotată'],
  ['- [ ] sună la cabană', 'Căsuță de bifat. Treaba apare și la „De făcut”'],
  ['> o vorbă', 'Citat'],
  ['[[Weekend la munte]]', 'Legătură către o notiță'],
  ['[[Weekend la munte|excursia]]', 'Aceeași legătură, dar se vede cuvântul „excursia”'],
  ['![[Traseu.excalidraw]]', 'O planșă, arătată direct în notiță'],
  ['#călătorii', 'Etichetă. Nu pui spațiu după #'],
]

/** Comenzile din terminal. Aceleași pe macOS, Windows și Linux. */
const COMMANDS: Row[] = [
  ['thinkfold open', 'Deschide aplicația'],
  ['thinkfold search maia', 'Caută în notițe'],
  ['thinkfold read "Pâine cu maia"', 'Arată o notiță'],
  ['thinkfold recent', 'Arată ce s-a schimbat de curând'],
  ['thinkfold links "Pâine cu maia"', 'Arată ce notițe sunt legate de ea'],
  ['thinkfold tags', 'Arată toate etichetele'],
  ['thinkfold add "sun la cabană"', 'Scrie un rând în pagina de azi'],
  ['thinkfold new "Idei"', 'Face o notiță nouă'],
  ['thinkfold append "Idei" "încă una"', 'Adaugă la sfârșitul unei notițe'],
  ['thinkfold todo', 'Arată ce ai de făcut. Cu un text la sfârșit, adaugă o treabă'],
  ['thinkfold done cabană', 'Bifează treaba în care apare cuvântul'],
  ['thinkfold rename "Idei" "Idei bune"', 'Redenumește și repară legăturile'],
  ['thinkfold trash "Idei"', 'Mută notița în Gunoi. `restore` o pune la loc'],
  ['thinkfold import arhiva.zip', 'Aduce notițe din fișiere, arhive sau foldere'],
  ['thinkfold export', 'Salvează tot într-o arhivă. Cu un nume și `--to docx`, salvează o notiță sau un dosar'],
  ['thinkfold sources', 'Arată documentele aduse și care sunt deja în wiki'],
  ['thinkfold sources add contract.pdf', 'Adaugă un document la surse'],
  ['thinkfold wiki --new --with claude', 'Scrie pagini de wiki din sursele noi. Merge și cu `codex` sau `ollama`'],
  ['thinkfold wiki undo', 'Anulează ultima rulare'],
  ['thinkfold talks', 'Numără conversațiile din Claude Code și Codex. Cu `--write` le aduce'],
  ['thinkfold connect --all', 'Conectează asistenții găsiți. `disconnect` îi deconectează'],
  ['thinkfold journal', 'Arată ce au schimbat asistenții'],
  ['thinkfold phone on', 'Pornește accesul de pe telefon. `phone off` îl oprește'],
  ['thinkfold lock', 'Deconectează toate telefoanele și browserele'],
  ['thinkfold lang es', 'Trece în spaniolă. Fiecare limbă are codul ei, de exemplu `ro`, `en` sau `ja`'],
  ['thinkfold start', 'Pornește aplicația în fundal. `stop` o oprește'],
  ['thinkfold service off', 'Aplicația nu mai pornește odată cu calculatorul'],
  ['thinkfold status', 'Arată ce merge și ce nu. `doctor` verifică mai amănunțit'],
  ['thinkfold update', 'Instalează versiunea nouă. `news` arată ce s-a schimbat'],
  ['thinkfold uninstall', 'Scoate aplicația și lasă notițele la locul lor'],
]

const KEYS_EN: Row[] = [
  ['⌘K or Ctrl K', 'Search the titles and text of your notes'],
  ['⌘J or Ctrl J', 'Add a quick line to today’s page'],
  ['/', 'Open the menu with headings, lists, checkboxes, tables and boards'],
  ['[[', 'Link to another note, picked from a list'],
  ['⌘B or Ctrl B', 'Bold text'],
  ['⌘I or Ctrl I', 'Italic text'],
  ['⌘Z or Ctrl Z', 'Undo the last change'],
  ['Esc', 'Close the open window'],
]
const SIGNS_EN: Row[] = [
  ['# Title', 'Large heading. With two or three # signs, it’s smaller'],
  ['**bold**', 'Bold text'],
  ['*italic*', 'Italic text'],
  ['- bread', 'Bulleted list'],
  ['1. first', 'Numbered list'],
  ['- [ ] call the cabin', 'A checkbox. The task also shows up under “To do”'],
  ['> her words', 'Quote'],
  ['[[Weekend in the mountains]]', 'Link to a note'],
  ['[[Weekend in the mountains|the trip]]', 'The same link, shown as “the trip”'],
  ['![[Route.excalidraw]]', 'A board, shown right inside the note'],
  ['#travel', 'Tag. Don’t put a space after #'],
]
const COMMANDS_EN: Row[] = [
  ['thinkfold open', 'Open the app'],
  ['thinkfold search sourdough', 'Search your notes'],
  ['thinkfold read "Sourdough bread"', 'Show a note'],
  ['thinkfold recent', 'Show what changed recently'],
  ['thinkfold links "Sourdough bread"', 'Show which notes are linked to it'],
  ['thinkfold tags', 'Show all tags'],
  ['thinkfold add "call the cabin"', 'Add a line to today’s page'],
  ['thinkfold new "Ideas"', 'Make a new note'],
  ['thinkfold append "Ideas" "one more"', 'Add to the end of a note'],
  ['thinkfold todo', 'Show your to-dos. With text at the end, add a task'],
  ['thinkfold done cabin', 'Check off the task that contains the word'],
  ['thinkfold rename "Ideas" "Good ideas"', 'Rename and fix the links'],
  ['thinkfold trash "Ideas"', 'Move the note to Trash. `restore` puts it back'],
  ['thinkfold import archive.zip', 'Import notes from files, archives or folders'],
  ['thinkfold export', 'Save everything in one archive. With a name and `--to docx`, save one note or folder'],
  ['thinkfold sources', 'Show the documents you added and which ones are in the wiki'],
  ['thinkfold sources add contract.pdf', 'Add a document to Sources'],
  ['thinkfold wiki --new --with claude', 'Write wiki pages from new sources. Also works with `codex` or `ollama`'],
  ['thinkfold wiki undo', 'Undo the last run'],
  ['thinkfold talks', 'Count your Claude Code and Codex chats. With `--write`, import them'],
  ['thinkfold connect --all', 'Connect the assistants it finds. `disconnect` disconnects them'],
  ['thinkfold journal', 'Show what assistants changed'],
  ['thinkfold phone on', 'Turn on phone access. `phone off` turns it off'],
  ['thinkfold lock', 'Sign out every phone and browser'],
  ['thinkfold lang es', 'Switch to Spanish. Each language has its own code, such as `en`, `fr` or `ja`'],
  ['thinkfold start', 'Start the app in the background. `stop` stops it'],
  ['thinkfold service off', 'Don’t start the app when the computer starts'],
  ['thinkfold status', 'Show what works and what doesn’t. `doctor` checks more closely'],
  ['thinkfold update', 'Install the new version. `news` shows what changed'],
  ['thinkfold uninstall', 'Remove the app and leave your notes where they are'],
]

const RO: Topic[] = [
  {
    id: 'pornire', name: 'Primii pași', title: 'Cum pornești?',
    body: [
      { steps: ['Instalezi Thinkfold: [trimiți un mesaj asistentului tău AI sau rulezi două comenzi](/instalare).', 'Apeși **Nou**, scrii un titlu și alegi o notiță sau o planșă.', 'Scrii. Se salvează singur, deci nu ai de căutat un buton de salvare.', 'Scrii `[[` ca să legi notița de alta. Dacă cealaltă nu există încă, o creezi pe loc.'] },
      'Nu știi ce să scrii la început? Vezi [cum începi un al doilea creier](/blog/ce-e-al-doilea-creier).',
    ],
  },
  { id: 'scurtaturi', name: 'Scurtături', title: 'Ce scurtături există?', body: ['Pe Mac folosești tasta `⌘`, pe Windows și Linux tasta `Ctrl`.'], table: { head: ['Taste', 'Ce fac'], rows: KEYS, code: true } },
  {
    id: 'markdown', name: 'Markdown', title: 'Ce semne Markdown merg?',
    body: ['Markdown înseamnă să formatezi textul cu semne simple, pe care le înțeleg multe programe. Nu trebuie să îl știi: meniul care apare la `/` face același lucru. Semnele se transformă în timp ce scrii.'],
    table: { head: ['Scrii', 'Obții'], rows: SIGNS, code: true },
  },
  {
    id: 'legaturi', name: 'Legături și hartă', title: 'Cum leg notițele?',
    body: [
      'Scrii `[[` și câteva litere din titlu, apoi alegi notița din listă. Legătura se vede din ambele părți: în cealaltă notiță, la „Apare în”, găsești notițele care trimit la ea.',
      'Când redenumești o notiță, legăturile către ea se repară singure. O legătură punctată duce la o notiță care nu există încă. Apeși pe ea și o creezi.',
      'Pagina **Harta** arată dosarele și notițele, unite prin linii. De departe vezi dosarele, iar când apropii vezi notițele. Apeși pe o notiță ca să o deschizi.',
    ],
  },
  {
    id: 'planse', name: 'Planșe', title: 'Cum desenez o planșă?',
    body: [
      'Apeși **Nou** și alegi **Planșă**. Dacă o vrei direct într-o notiță, o alegi din meniul de la `/`. Ai forme, săgeți, desen liber, text și imagini.',
      'Cu „Bilețel” adaugi o foiță pe care scrii. Cu „Pune o notiță” adaugi pe planșă o legătură către o notiță.',
      'O planșă pusă într-o notiță se vede ca o imagine. Apeși pe ea ca să o deschizi.',
    ],
  },
  {
    id: 'zile', name: 'Zile', title: 'Ce e pagina de azi?',
    body: ['Fiecare zi are o notiță a ei, cu data în titlu. Ce notezi repede cu `⌘J` sau `Ctrl J` ajunge în cea de azi. În **Calendar**, zilele în care ai scris sunt colorate, iar un click pe o zi îi deschide pagina. Despre obiceiul acesta citești în [Pagina zilei](/blog/pagina-zilei).'],
  },
  {
    id: 'de-facut', name: 'De făcut', title: 'Cum merge pagina De făcut?',
    body: ['Adună căsuțele nebifate din toate notițele. Scrii `[ ]` la începutul unui rând, în orice notiță. Sau adaugi o treabă chiar în pagina **De făcut**, iar ea ajunge în ziua de azi. Când bifezi ceva în listă, se bifează și în notiță.'],
  },
  {
    id: 'dosare', name: 'Dosare', title: 'Cum pun notițele în dosare?',
    body: [
      'Un dosar din aplicație e un folder adevărat din `~/Thinkfold`. În el stau și notițe, și planșe, și alte dosare. Poți muta o notiță oriunde, iar legăturile către ea merg în continuare.',
      'Un dosar șters ajunge în Gunoi. Dacă nu vrei dosare, nu ai nevoie de ele: căutarea și legăturile merg și așa.',
    ],
  },
  {
    id: 'etichete', name: 'Etichete și fixate', title: 'Cum fac ordine?',
    body: ['Scrii o etichetă, de exemplu `#rețete`, oriunde în text. Apoi poți vedea doar notițele cu eticheta aceea. Notițele pe care le deschizi des le poți fixa, ca să rămână sus. Pe celelalte le găsești prin căutare. Pentru mai multă ordine, citește [Legături în loc de foldere](/blog/legaturi-in-loc-de-foldere).'],
  },
  {
    id: 'sabloane', name: 'Șabloane', title: 'Cum folosesc un șablon?',
    body: [
      'Un șablon e o notiță gata împărțită, pe care doar o completezi. Când apeși **Nou**, alegi sub nume de la ce pornești: Goală, Proiect, Întâlnire, Ce am citit sau Săptămâna mea.',
      'Îți poți face și șabloanele tale. Pui eticheta `#șablon` pe orice notiță și o găsești în listă. În locul semnelor `{{data}}` și `{{titlu}}`, Thinkfold scrie singur data și titlul.',
    ],
  },
  {
    id: 'asistenti', name: 'Asistent AI', title: 'Cum conectez un asistent AI?',
    body: [
      'Comanda `thinkfold setup` îi conectează pe cei pe care îi găsește pe calculator. Dacă instalezi unul mai târziu, scrii `thinkfold connect --all` și îl repornești.',
      'Apoi îi vorbești normal: „caută ce am scris despre maia” sau „notează că sun vineri la cabană”. Ce poate face și ce nu citești la [Asistenți AI](/asistenti). Ce ajunge la firma lui citești la [Securitate](/securitate#asistenti).',
    ],
  },
  {
    id: 'comenzi', name: 'Comenzi de terminal', title: 'Ce comenzi există?',
    body: ['Terminalul e fereastra în care îi dai calculatorului comenzi scrise. Tot ce faci des în aplicație poți face și de acolo, cu aceleași notițe. Dacă scrii scripturi, adaugă `--json`. Lista întreagă o vezi cu `thinkfold help`.'],
    table: { head: ['Comanda', 'Ce face'], rows: COMMANDS, code: true },
  },
  {
    id: 'import', name: 'Import', title: 'Cum aduc notițele din altă parte?',
    body: [
      'În **Setări**, la „Adu notițe”, alegi fișiere sau un folder întreg. Merg fișiere `.md` și `.excalidraw`, imagini de cel mult 25 MB și arhive `.zip`. Ce ai deja nu se schimbă. Dacă un nume e ocupat, notița nouă primește „(import)” la sfârșitul numelui.',
      { list: ['**Din Obsidian:** alegi direct folderul în care ții notițele. Sunt deja fișiere Markdown. Fișierele Canvas și Bases nu se importă.', '**Din Notion:** alegi [Export, apoi „Markdown & CSV”](https://www.notion.com/help/export-your-content) și aduci arhiva primită. Bazele de date vin ca fișiere CSV, iar pe acestea nu le importăm.', '**Din ChatGPT și Claude:** ceri exportul din contul tău de acolo și aduci arhiva. Fiecare conversație devine o notiță.', '**Din Claude Code și Codex:** conversațiile sunt deja pe calculator. Le aduci din **Setări**, doar dacă vrei. Parolele și cheile pe care le recunoaștem sunt scoase din text.'] },
    ],
  },
  {
    id: 'documente', name: 'Documente și wiki', title: 'Cum fac un wiki din documente?',
    body: [
      'Un wiki e un set de pagini scurte, legate între ele. La **Surse** alegi fișiere sau un folder întreg: PDF, Word, PowerPoint, HTML, Markdown, text sau CSV. Apoi alegi cine scrie paginile: Claude, Codex sau un model care rulează la tine, prin Ollama.',
      'Paginile apar în dosarul `Wiki`. Dacă nu îți place ce a ieșit, anulezi toată rularea. Un PDF scanat trebuie trecut întâi printr-un program de recunoaștere a textului (OCR). Pașii, și ce pleacă de pe calculator, sunt la [Documente](/documente).',
    ],
  },
  {
    id: 'export', name: 'Export și tipărire', title: 'Cum iau notițele cu mine?',
    body: [
      '**Pe toate:** copiezi folderul `~/Thinkfold`, pentru că sunt fișiere obișnuite. Sau apeși „Descarcă tot” în **Setări** și primești o arhivă `.zip` cu notițe, planșe, imagini și ce e în Gunoi.',
      '**Pe una singură:** deschizi meniul notiței și alegi „Tipărește și exportă”, sau apeși `⌘P` ori `Ctrl P`. O poți tipări sau salva ca PDF, Word, HTML, Markdown ori text. O planșă se salvează ca PDF, PNG, SVG sau fișier Excalidraw, iar un dosar întreg ca arhivă `.zip`.',
      '**Din terminal:** `thinkfold export "Pâine cu maia" --to docx` face un fișier Word. Merg și `html`, `md` sau `txt`.',
    ],
  },
  {
    id: 'gunoi', name: 'Gunoi', title: 'Am șters ceva din greșeală. Ce fac?',
    body: ['Deschizi **Gunoi** și apeși „Pune la loc”. Ce e în Gunoi rămâne acolo până ștergi tu. După aceea nu mai poate fi adus înapoi.'],
  },
  {
    id: 'setari', name: 'Setări', title: 'Cum schimb limba sau culorile?',
    body: ['Deschizi **Setări**. La „Limba” alegi limba aplicației. La „Culori” alegi Deschis, Întunecat sau Automat, adică la fel ca sistemul tău. Tot acolo alegi mărimea textului: mic, normal sau mare. Aplicația ține minte alegerile separat pentru fiecare browser.'],
  },
  {
    id: 'probleme', name: 'Când ceva nu merge', title: 'Ceva nu merge. Ce fac?',
    body: [
      'Scrii `thinkfold doctor` în terminal și vezi ce merge și ce nu. Dacă tot nu te-ai lămurit, caută mai jos:',
      { list: [
        '**Terminalul nu găsește comanda** `thinkfold`: închide terminalul și deschide-l din nou. Apoi scrie `node --version` și verifică dacă arată 22 sau mai mult.',
        '**npm spune** `EACCES`: nu ai voie să scrii în folderul lui npm. Nu folosi `sudo`. Pe Mac și Linux scrii `npm install -g --prefix ~/.local thinkfold`, iar comanda devine `~/.local/bin/thinkfold`. npm explică și [cum rezolvi definitiv](https://docs.npmjs.com/resolving-eacces-permissions-errors-when-installing-packages-globally/).',
        '**PowerShell spune că nu poate rula scripturi:** deschide „Command Prompt” și scrie acolo aceeași comandă.',
        '**Asistentul nu vede notițele:** închide-l de tot și pornește-l din nou.',
        '**Telefonul nu deschide pagina:** verifică dacă Tailscale e pornit și pe calculator, și pe telefon, cu același cont. Verifică și dacă nu a adormit calculatorul. Codul ține cel mult zece minute: ceri altul cu `thinkfold phone code`.',
        '**Aplicația te întreabă ce variantă păstrezi:** notița s-a schimbat și în altă parte. Citește-le pe amândouă înainte să alegi.',
      ] },
      'Tot nu merge? Scrie-ne [pe GitHub](/contact) ce ai făcut și ce s-a întâmplat.',
    ],
  },
]

const EN: Topic[] = [
  {
    id: 'getting-started', name: 'First steps', title: 'How do I start?',
    body: [
      { steps: ['Install Thinkfold: [send one message to your AI assistant or run two commands](/instalare).', 'Press **New**, type a title and choose a note or a board.', 'Write. It saves by itself, so there is no save button to look for.', 'Type `[[` to link the note to another one. If the other note doesn’t exist yet, you create it on the spot.'] },
      'Not sure what to write first? See [how to start a second brain](/blog/ce-e-al-doilea-creier).',
    ],
  },
  { id: 'shortcuts', name: 'Shortcuts', title: 'What shortcuts are there?', body: ['On a Mac you use the `⌘` key, on Windows and Linux the `Ctrl` key.'], table: { head: ['Keys', 'What they do'], rows: KEYS_EN, code: true } },
  {
    id: 'markdown', name: 'Markdown', title: 'Which Markdown marks work?',
    body: ['Markdown means formatting text with simple marks that many programs understand. You don’t need to know it: the menu that opens with `/` does the same thing. The marks turn into formatting as you type.'],
    table: { head: ['You type', 'You get'], rows: SIGNS_EN, code: true },
  },
  {
    id: 'links', name: 'Links and map', title: 'How do I link notes?',
    body: [
      'Type `[[` and a few letters of the title, then pick the note from the list. The link shows on both sides: in the other note, under “Mentioned in”, you find the notes that point to it.',
      'When you rename a note, the links to it fix themselves. A dotted link leads to a note that doesn’t exist yet. Click it to create the note.',
      'The **Map** page shows your folders and notes, joined by lines. From far away you see the folders, and when you zoom in you see the notes. Click a note to open it.',
    ],
  },
  {
    id: 'boards', name: 'Boards', title: 'How do I draw a board?',
    body: [
      'Press **New** and choose **Board**. If you want it right inside a note, pick it from the `/` menu. You get shapes, arrows, free drawing, text and images.',
      '“Sticky note” adds a small slip of paper you can write on. “Add a note” puts a link to a note on the board.',
      'A board inside a note looks like a picture. Click it to open it.',
    ],
  },
  {
    id: 'days', name: 'Days', title: 'What is today’s page?',
    body: ['Every day has its own note, with the date as its title. Whatever you write quickly with `⌘J` or `Ctrl J` goes into today’s. In the **Calendar**, days you wrote on are colored in, and clicking a day opens its page. You can read about the habit in [Daily notes](/blog/pagina-zilei).'],
  },
  {
    id: 'todos', name: 'To do', title: 'How does the To do page work?',
    body: ['It gathers the unchecked boxes from all your notes. Type `[ ]` at the start of a line, in any note. Or add a task right on the **To do** page, and it goes into today’s page. When you check something off in the list, it’s checked in the note too.'],
  },
  {
    id: 'folders', name: 'Folders', title: 'How do I put notes in folders?',
    body: [
      'A folder in the app is a real folder inside `~/Thinkfold`. It can hold notes, boards and other folders. You can move a note anywhere, and the links to it keep working.',
      'A deleted folder goes to Trash. If you don’t want folders, you don’t need them: search and links work without them.',
    ],
  },
  {
    id: 'tags', name: 'Tags and pins', title: 'How do I keep things tidy?',
    body: ['Type a tag, such as `#recipes`, anywhere in the text. Then you can see only the notes with that tag. You can pin the notes you open often, so they stay on top. You find the rest by searching. For more on keeping order, read [Links instead of folders](/blog/legaturi-in-loc-de-foldere).'],
  },
  {
    id: 'templates', name: 'Templates', title: 'How do I use a template?',
    body: [
      'A template is a note that is already laid out, so you only fill it in. When you press **New**, you choose under the name what to start from: Blank, Project, Meeting, Something I read or My week.',
      'You can also make your own. Put the `#template` tag on any note and you’ll find it in the list. Where you write `{{date}}` and `{{title}}`, Thinkfold fills in the date and the title.',
    ],
  },
  {
    id: 'assistants', name: 'AI assistant', title: 'How do I connect an AI assistant?',
    body: [
      'The `thinkfold setup` command connects the ones it finds on your computer. If you install one later, type `thinkfold connect --all` and restart it.',
      'Then just talk to it: “find what I wrote about sourdough” or “write down that I’m calling the cabin on Friday”. What it can and can’t do is on the [AI assistants](/asistenti) page. What reaches the company behind it is on the [Security](/securitate#asistenti) page.',
    ],
  },
  {
    id: 'commands', name: 'Terminal commands', title: 'What commands are there?',
    body: ['The terminal is the window where you give your computer typed commands. Everything you do often in the app also works from there, with the same notes. If you write scripts, add `--json`. To see the full list, type `thinkfold help`.'],
    table: { head: ['Command', 'What it does'], rows: COMMANDS_EN, code: true },
  },
  {
    id: 'import', name: 'Import', title: 'How do I bring in notes from somewhere else?',
    body: [
      'In **Settings**, under “Import notes”, pick files or a whole folder. You can use `.md` and `.excalidraw` files, images up to 25 MB and `.zip` archives. What you already have doesn’t change. If a name is taken, the new note gets “(import)” at the end of its name.',
      { list: ['**From Obsidian:** pick the folder where you keep your notes. They are already Markdown files. Canvas and Bases files are not imported.', '**From Notion:** choose [Export, then “Markdown & CSV”](https://www.notion.com/help/export-your-content) and import the archive you get. Databases come as CSV files, and we don’t import those.', '**From ChatGPT and Claude:** ask for the export from your account there and import the archive. Each chat becomes a note.', '**From Claude Code and Codex:** the chats are already on your computer. You bring them in from **Settings**, only if you want to. Passwords and keys that we recognize are taken out of the text.'] },
    ],
  },
  {
    id: 'documents', name: 'Documents and wiki', title: 'How do I make a wiki from documents?',
    body: [
      'A wiki is a set of short pages, linked to each other. Under **Sources**, pick files or a whole folder: PDF, Word, PowerPoint, HTML, Markdown, text or CSV. Then choose who writes the pages: Claude, Codex or a model that runs on your computer, through Ollama.',
      'The pages appear in the `Wiki` folder. If you don’t like the result, you undo the whole run. A scanned PDF has to go through a text recognition program (OCR) first. The steps, and what leaves your computer, are on the [Documents](/documente) page.',
    ],
  },
  {
    id: 'export', name: 'Export and print', title: 'How do I take my notes with me?',
    body: [
      '**All of them:** copy the `~/Thinkfold` folder, because they are ordinary files. Or press “Download everything” in **Settings** to get a `.zip` archive with your notes, boards, images and whatever is in Trash.',
      '**Just one:** open the note’s menu and choose “Print and export”, or press `⌘P` or `Ctrl P`. You can print it or save it as PDF, Word, HTML, Markdown or text. A board can be saved as PDF, PNG, SVG or an Excalidraw file, and a whole folder as a `.zip` archive.',
      '**From the terminal:** `thinkfold export "Sourdough bread" --to docx` makes a Word file. `html`, `md` and `txt` work too.',
    ],
  },
  {
    id: 'trash', name: 'Trash', title: 'I deleted something by mistake. What now?',
    body: ['Open **Trash** and press “Restore”. What is in Trash stays there until you delete it. After that, it can’t be brought back.'],
  },
  {
    id: 'settings', name: 'Settings', title: 'How do I change the language or colors?',
    body: ['Open **Settings**. Under “Language”, choose the language of the app. Under “Colors”, choose Light, Dark or Auto, which means the same as your system. You also choose the text size there: small, medium or large. The app remembers your choices separately for each browser.'],
  },
  {
    id: 'problems', name: 'When something breaks', title: 'Something doesn’t work. What now?',
    body: [
      'Type `thinkfold doctor` in a terminal to see what works and what doesn’t. If that doesn’t settle it, look below:',
      { list: [
        '**The terminal can’t find the command** `thinkfold`: close the terminal and open it again. Then type `node --version` and check that it shows 22 or later.',
        '**npm says** `EACCES`: you aren’t allowed to write in npm’s folder. Don’t use `sudo`. On Mac and Linux, type `npm install -g --prefix ~/.local thinkfold`, and the command becomes `~/.local/bin/thinkfold`. npm also explains [how to fix it for good](https://docs.npmjs.com/resolving-eacces-permissions-errors-when-installing-packages-globally/).',
        '**PowerShell says it can’t run scripts:** open “Command Prompt” and type the same command there.',
        '**The assistant doesn’t see your notes:** quit it completely and start it again.',
        '**The phone doesn’t open the page:** check that Tailscale is on, with the same account, on both the computer and the phone. Also check that the computer hasn’t gone to sleep. The code lasts ten minutes at most: get another one with `thinkfold phone code`.',
        '**The app asks which version to keep:** the note also changed somewhere else. Read both before you choose.',
      ] },
      'Still stuck? Tell us [on GitHub](/contact) what you did and what happened.',
    ],
  },
]
export const HELP = (l: Lang) => pick(l)(RO, EN)
