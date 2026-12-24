import { type Lang, pick } from '../../core/lang'

/** Întrebările frecvente. Primul rând al răspunsului trebuie să se înțeleagă singur. */
export type Question = { q: string; a: string; home?: boolean }
type Group = { title: string; items: Question[] }
const RO: Group[] = [
  {
    title: 'Despre Thinkfold',
    items: [
      { q: 'Ce este Thinkfold?', a: 'Thinkfold e o aplicație gratuită pentru notițe, pe care o instalezi pe calculatorul tău. Scrii, desenezi și legi ideile între ele. Dacă vrei, asistentul tău AI poate căuta în notițe și poate scrie în ele. E open source, adică oricine îi poate citi codul.', home: true },
      { q: 'Cât costă?', a: 'Nimic. Ai toate funcțiile gratuit, fără cont. Îl poți folosi și la serviciu, pentru că licența permite asta. Ce ai voie să faci cu el scrie la [Licență](/licenta).', home: true },
      { q: 'Pentru cine e?', a: 'Pentru oricine vrea să nu mai țină totul în cap: rețete, călătorii, cursuri, proiecte, idei. Ca să începi, îți ajunge să știi să scrii la calculator.' },
      { q: 'Are inteligență artificială în ea?', a: 'Nu. Thinkfold nu are un AI al ei. Dacă vrei, o conectezi la asistentul pe care îl folosești deja, cum ar fi Claude sau Codex. Fără asistent, scrii, desenezi și cauți la fel de bine.' },
      { q: 'Merge fără internet?', a: 'Da. Îți trebuie internet doar când instalezi sau actualizezi aplicația și când folosești un asistent AI care rulează pe serverele altcuiva.', home: true },
      { q: 'Cu ce e diferit de Obsidian sau Notion?', a: 'Thinkfold e open source, ține notițele în fișiere pe calculatorul tău și se conectează la asistentul tău AI încă de la instalare. Obsidian are extensii și aplicații de telefon. Notion e mai bun când lucrați mai mulți. Le găsești comparate, cu surse, la [Comparație](/comparatie).' },
      { q: 'Pot lucra cu altcineva la aceeași notiță?', a: 'Nu. Thinkfold e pentru un singur om, pe calculatorul lui. Dacă lucrați mai mulți la aceleași pagini, Notion vi se potrivește mai bine. Vezi [comparația](/comparatie).' },
    ],
  },
  {
    title: 'Instalare',
    items: [
      { q: 'Cum se instalează?', a: 'Copiezi mesajul de pe prima pagină și îl trimiți unui asistent AI care poate rula comenzi, cum ar fi Claude Code, Codex, Cursor sau OpenCode. El face restul. Dacă vrei să instalezi chiar tu, scrii în terminal `npm install -g thinkfold`, apoi `thinkfold setup`. Toți pașii sunt la [Instalare](/instalare).', home: true },
      { q: 'Pe ce calculatoare merge?', a: 'Pe macOS, Windows și Linux. Ai nevoie de Node.js 22 sau mai nou, un program gratuit, dar nu și de drepturi de administrator. Fiecare schimbare e testată pe toate trei. Zi de zi l-am folosit până acum doar pe macOS, așa că dacă ceva nu merge pe Windows sau Linux, [spune-ne](/contact).' },
      { q: 'E sigur să las un asistent AI să instaleze ceva?', a: 'Depinde de pașii pe care îi urmează, iar aici îi poți citi înainte, în [install.md](/ro/install.md). Mesajul îi cere să îți spună ce face înainte să instaleze. Comanda `thinkfold setup --dry-run` arată planul fără să schimbe nimic. Dacă tot nu vrei, instalezi chiar tu, cu două comenzi.' },
      { q: 'Cum dezinstalez?', a: 'Scrii `thinkfold uninstall`, apoi `npm uninstall -g thinkfold`. Notițele nu se șterg. Folderul `~/Thinkfold` rămâne la locul lui până îl ștergi tu.' },
    ],
  },
  {
    title: 'Asistenți AI',
    items: [
      { q: 'Cu ce asistenți AI merge?', a: 'Cu Claude Code, Claude Desktop, Codex, Cursor, OpenCode, VS Code, GitHub Copilot, Gemini CLI și Windsurf. Comanda `thinkfold setup` îi conectează pe cei pe care îi găsește. Merge și cu orice alt program care știe [MCP](/blog/mcp-pe-intelesul-tuturor): `thinkfold connect --print` îți arată ce ai de copiat.', home: true },
      { q: 'Merge cu ChatGPT din browser sau cu Claude de pe telefon?', a: 'Nu direct. Niciunul nu poate porni un program de pe calculatorul tău, iar ChatGPT [se conectează doar la servere aflate pe internet](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt). Merge în schimb Codex, tot de la OpenAI. Conversațiile vechi din ChatGPT le poți aduce în Thinkfold din exportul lor.' },
      { q: 'Ce vede asistentul din notițele mele?', a: 'Doar ce caută și ce deschide. La wiki vede documentul ales și paginile înrudite. Textul acela ajunge la firma asistentului, după regulile ei, ca orice îi scrii într-o conversație. Thinkfold nu trimite nimic altceva.', home: true },
      { q: 'Poate un asistent să-mi strice notițele?', a: 'Poate scrie și poate schimba, pentru că asta îi ceri. Nu poate șterge definitiv: ce șterge ajunge în Gunoi, de unde pui la loc. Nici nu poate scrie peste o variantă mai nouă decât cea pe care a citit-o. Comanda `thinkfold journal` îți arată ce a schimbat fiecare asistent.' },
    ],
  },
  {
    title: 'Documente și wiki',
    items: [
      { q: 'Poate Thinkfold să facă un wiki din documentele mele?', a: 'Da. Aduci fișiere PDF, Word, PowerPoint, HTML, Markdown, text sau CSV. Un asistent AI scrie din ele pagini scurte, legate între ele, în dosarul `Wiki`. Fiecare pagină spune din ce document vine. Mai multe, în [articolul despre LLM wiki](/blog/ce-e-un-llm-wiki).' },
      { q: 'Cine scrie paginile de wiki și unde ajunge textul?', a: 'Alegi tu. Cu Claude Code sau Codex, textul ajunge la firma lor, prin contul tău. Cu un model care rulează la tine, prin Ollama, textul rămâne pe calculator. În toate cazurile, asistentul primește doar textul, fără acces la fișierele tale.' },
      { q: 'Pot anula dacă nu îmi place ce a scris?', a: 'Da. Comanda `thinkfold wiki undo` anulează ultima rulare, adică tot ce a scris asistentul atunci. Paginile pe care le-ai schimbat tu între timp rămân cum le-ai lăsat.' },
      { q: 'Citește și PDF-uri scanate?', a: 'Nu, dacă au în ele doar poze ale paginilor. Treci-le întâi printr-un program de recunoaștere a textului (OCR).' },
    ],
  },
  {
    title: 'Notițe și planșe',
    items: [
      { q: 'Cum leg două notițe?', a: 'Scrii `[[` și alegi notița din listă. Legătura se vede și în cealaltă notiță, și pe hartă. Dacă redenumești o notiță, legăturile către ea se repară singure.' },
      { q: 'Ce e o planșă?', a: 'O foaie fără margini, pe care desenezi forme, săgeți și bilețele. O poți pune într-o notiță și poți pune pe ea legături către notițe. Se salvează în formatul Excalidraw, pe care îl deschid și alte programe.' },
      { q: 'Trebuie să știu Markdown?', a: 'Nu. Markdown înseamnă să formatezi textul cu semne simple, de exemplu `**` pentru text îngroșat. Dacă nu îl știi, scrii normal și apeși `/`: din meniu pui titluri, liste, căsuțe și tabele.' },
      { q: 'Ce se întâmplă dacă șterg ceva din greșeală?', a: 'Ajunge în Gunoi, de unde pui la loc. Dispare de tot doar dacă ștergi și din Gunoi.' },
      { q: 'Ce se întâmplă dacă o notiță se schimbă în altă parte cât scriu în ea?', a: 'Aplicația observă și te întreabă ce variantă păstrezi. Nu scrie niciodată una peste alta fără să îți spună, nici când schimbarea vine de la un asistent sau din alt program.' },
    ],
  },
  {
    title: 'Date și siguranță',
    items: [
      { q: 'Unde stau notițele mele?', a: 'Pe calculatorul tău, în folderul `~/Thinkfold`. Sunt fișiere obișnuite, Markdown pentru text și Excalidraw pentru desene, pe care le deschid și alte programe. Nu ai cont la noi și nu avem un server pentru notițe, deci la noi nu ajunge nimic.', home: true },
      { q: 'Sunt criptate?', a: 'Thinkfold nu le criptează. Pe disc sunt fișiere obișnuite, așa că pornește FileVault pe Mac sau criptarea dispozitivului pe Windows. Conexiunea cu telefonul e criptată de la un capăt la altul. Mai multe, la [Securitate](/securitate).' },
      { q: 'Cum fac o copie de siguranță?', a: 'Copiezi folderul `~/Thinkfold`, ca pe oricare altul, sau îl pui în copia de siguranță a calculatorului. Din **Setări** poți descărca și o arhivă `.zip` cu tot ce ai.' },
      { q: 'Pot aduce notițele din altă aplicație?', a: 'Da. Poți aduce fișiere `.md` și `.excalidraw`, un folder din Obsidian, exportul „Markdown & CSV” din Notion și conversațiile exportate din ChatGPT și Claude. Tabelele CSV din Notion nu se importă.' },
      { q: 'Pot pleca oricând cu tot ce am scris?', a: 'Da. Fișierele sunt deja la tine. Notițele se deschid cu orice editor de text, iar planșele cu Excalidraw. O notiță o poți salva și ca PDF sau Word.' },
      { q: 'Aveți reclame sau urmăriți ce fac?', a: 'Nu. Aplicația nu ne trimite nimic despre cum o folosești. Site-ul nu numără vizitele și nu încarcă nimic de la alte site-uri. Are un singur cookie, `limba`, pus doar dacă alegi tu limba. Detaliile sunt la [Confidențialitate](/confidentialitate).' },
    ],
  },
  {
    title: 'Telefon',
    items: [
      { q: 'Pot folosi Thinkfold pe telefon?', a: 'Da, în browserul telefonului. Ai nevoie de Tailscale, o aplicație care îți conectează dispozitivele printr-o rețea privată. Scrii `thinkfold phone on` pe calculator și scanezi codul cu telefonul. Calculatorul trebuie să fie pornit. Pașii sunt la [Telefon](/telefon).', home: true },
      { q: 'Poate intra altcineva prin internet?', a: 'Nu. Adresa se deschide doar din contul tău Tailscale și doar după ce scrii un cod luat de pe calculator. De pe internetul public nu se vede nimic.' },
      { q: 'Există o aplicație separată pentru telefon?', a: 'Nu. E aceeași aplicație, deschisă în browserul telefonului și potrivită la ecranul lui.' },
    ],
  },
]
const EN: Group[] = [
  {
    title: 'About Thinkfold',
    items: [
      { q: 'What is Thinkfold?', a: 'Thinkfold is a free notes app that you install on your own computer. You write, draw and link your ideas to each other. If you like, your AI assistant can search your notes and write in them. It’s open source, which means anyone can read its code.', home: true },
      { q: 'What does it cost?', a: 'Nothing. You get every feature for free, with no account. You can use it at work too, because the license allows it. What you may do with it is on the [License](/licenta) page.', home: true },
      { q: 'Who is it for?', a: 'Anyone who wants to stop keeping everything in their head: recipes, trips, courses, projects, ideas. If you can type, you can start.' },
      { q: 'Does it have AI built in?', a: 'No. Thinkfold has no AI of its own. If you like, you connect it to the assistant you already use, such as Claude or Codex. Without an assistant, you write, draw and search just as well.' },
      { q: 'Does it work offline?', a: 'Yes. You only need the internet to install or update the app, and to use an AI assistant that runs on someone else’s servers.', home: true },
      { q: 'How is it different from Obsidian or Notion?', a: 'Thinkfold is open source, keeps your notes in files on your computer and connects to your AI assistant right from the install. Obsidian has plugins and phone apps. Notion is better when several of you work together. They are compared, with sources, on the [Compare](/comparatie) page.' },
      { q: 'Can I work on the same note with someone else?', a: 'No. Thinkfold is for one person, on their own computer. If several of you work on the same pages, Notion is a better fit. See the [comparison](/comparatie).' },
    ],
  },
  {
    title: 'Installing',
    items: [
      { q: 'How do I install it?', a: 'Copy the message on the home page and send it to an AI assistant that can run commands, such as Claude Code, Codex, Cursor or OpenCode. It does the rest. If you’d rather do it yourself, type `npm install -g thinkfold` in a terminal, then `thinkfold setup`. All the steps are on the [Install](/instalare) page.', home: true },
      { q: 'Which computers does it run on?', a: 'macOS, Windows and Linux. You need Node.js 22 or later, a free program, but no administrator rights. Every change is tested on all three. Day to day, we have only used it on macOS so far, so if something doesn’t work on Windows or Linux, [tell us](/contact).' },
      { q: 'Is it safe to let an AI assistant install something?', a: 'That depends on the steps it follows, and here you can read them first, in [install.md](/install.md). The message asks the assistant to tell you what it will do before it installs anything. The `thinkfold setup --dry-run` command shows the plan without changing anything. If you’d still rather not, install it yourself with two commands.' },
      { q: 'How do I uninstall it?', a: 'Type `thinkfold uninstall`, then `npm uninstall -g thinkfold`. Your notes are not deleted. The `~/Thinkfold` folder stays where it is until you delete it.' },
    ],
  },
  {
    title: 'AI assistants',
    items: [
      { q: 'Which AI assistants does it work with?', a: 'Claude Code, Claude Desktop, Codex, Cursor, OpenCode, VS Code, GitHub Copilot, Gemini CLI and Windsurf. The `thinkfold setup` command connects the ones it finds. It also works with any other program that understands [MCP](/blog/mcp-pe-intelesul-tuturor): `thinkfold connect --print` shows you what to copy.', home: true },
      { q: 'Does it work with ChatGPT in the browser or Claude on a phone?', a: 'Not directly. Neither can start a program on your computer, and ChatGPT [only connects to servers on the internet](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt). Codex, also from OpenAI, does work. You can bring your old ChatGPT chats into Thinkfold from their export.' },
      { q: 'What does the assistant see of my notes?', a: 'Only what it searches for and opens. For the wiki, it sees the document you chose and related pages. That text goes to the company behind the assistant, under its rules, like anything you type in a chat. Thinkfold sends nothing else.', home: true },
      { q: 'Can an assistant ruin my notes?', a: 'It can write and make changes, because that’s what you ask it to do. It can’t delete anything for good: what it deletes goes to Trash, where you can restore it. It also can’t write over a version newer than the one it read. The `thinkfold journal` command shows you what each assistant changed.' },
    ],
  },
  {
    title: 'Documents and wiki',
    items: [
      { q: 'Can Thinkfold make a wiki from my documents?', a: 'Yes. You add PDF, Word, PowerPoint, HTML, Markdown, text or CSV files. An AI assistant turns them into short pages, linked to each other, in the `Wiki` folder. Each page says which document it comes from. There is more in the [article about the LLM wiki](/blog/ce-e-un-llm-wiki).' },
      { q: 'Who writes the wiki pages, and where does the text go?', a: 'You choose. With Claude Code or Codex, the text goes to the company behind it, through your account. With a model that runs on your computer, through Ollama, the text stays there. Either way, the assistant only gets the text, with no access to your files.' },
      { q: 'Can I undo it if I don’t like what it wrote?', a: 'Yes. The `thinkfold wiki undo` command undoes the last run, meaning everything the assistant wrote that time. Pages you changed in the meantime stay as you left them.' },
      { q: 'Does it read scanned PDFs?', a: 'Not if they only contain pictures of the pages. Run them through a text recognition program (OCR) first.' },
    ],
  },
  {
    title: 'Notes and boards',
    items: [
      { q: 'How do I link two notes?', a: 'Type `[[` and pick the note from the list. The link also shows in the other note and on the map. If you rename a note, the links to it fix themselves.' },
      { q: 'What is a board?', a: 'A sheet with no edges, where you draw shapes, arrows and sticky notes. You can put it inside a note, and it can hold links to other notes. It’s saved in the Excalidraw format, which other programs can open too.' },
      { q: 'Do I need to know Markdown?', a: 'No. Markdown means formatting text with simple marks, such as `**` for bold. If you don’t know it, just write and press `/`: the menu adds headings, lists, checkboxes and tables.' },
      { q: 'What happens if I delete something by mistake?', a: 'It goes to Trash, where you can restore it. It’s gone for good only if you delete it from Trash too.' },
      { q: 'What if a note changes somewhere else while I’m writing in it?', a: 'The app notices and asks you which version to keep. It never writes one over the other without telling you, even when the change comes from an assistant or another program.' },
    ],
  },
  {
    title: 'Data and safety',
    items: [
      { q: 'Where are my notes?', a: 'On your computer, in the `~/Thinkfold` folder. They are ordinary files, Markdown for text and Excalidraw for drawings, and other programs can open them too. You have no account with us and we have no server for notes, so nothing reaches us.', home: true },
      { q: 'Are they encrypted?', a: 'Thinkfold doesn’t encrypt them. On disk they are ordinary files, so turn on FileVault on a Mac or device encryption on Windows. The connection to your phone is end-to-end encrypted. There is more on the [Security](/securitate) page.' },
      { q: 'How do I back them up?', a: 'Copy the `~/Thinkfold` folder like any other, or include it in your computer’s backup. In **Settings** you can also download a `.zip` archive with everything you have.' },
      { q: 'Can I bring notes from another app?', a: 'Yes. You can import `.md` and `.excalidraw` files, an Obsidian folder, the “Markdown & CSV” export from Notion and chats exported from ChatGPT and Claude. CSV tables from Notion are not imported.' },
      { q: 'Can I leave at any time with everything I wrote?', a: 'Yes. You already have the files. Notes open in any text editor, and boards open in Excalidraw. You can also save a note as PDF or Word.' },
      { q: 'Do you have ads or track what I do?', a: 'No. The app sends us nothing about how you use it. The site doesn’t count visits and loads nothing from other sites. It has a single cookie, `limba`, set only if you pick a language yourself. The details are on the [Privacy](/confidentialitate) page.' },
    ],
  },
  {
    title: 'Phone',
    items: [
      { q: 'Can I use Thinkfold on my phone?', a: 'Yes, in your phone’s browser. You need Tailscale, an app that connects your devices through a private network. Type `thinkfold phone on` on your computer and scan the code with your phone. The computer has to be on. The steps are on the [Phone](/telefon) page.', home: true },
      { q: 'Can someone else get in over the internet?', a: 'No. The address opens only from your own Tailscale account, and only after you type a code from your computer. Nothing is visible on the public internet.' },
      { q: 'Is there a separate phone app?', a: 'No. It’s the same app, opened in your phone’s browser and fitted to its screen.' },
    ],
  },
]
export const QUESTIONS = { ro: RO, en: EN }
export const FAQ = (l: Lang): Group[] => pick(l)(RO, EN)
export const ALL = (l: Lang) => FAQ(l).flatMap((g) => g.items)
