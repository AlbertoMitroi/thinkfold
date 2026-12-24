import { type Lang, pick } from '../../core/lang'

/** Comparația. Fiecare afirmație despre Obsidian și Notion a fost citită pe o pagină oficială, la data `CHECKED`: cea din `OFFICIAL` sau cea legată chiar în text. */
export const CHECKED = '2026-12-23'
export const OFFICIAL = {
  o1: { by: 'Obsidian', title: 'How Obsidian stores data', url: 'https://obsidian.md/help/data-storage' },
  o2: { by: 'Obsidian', title: 'Sync: security and privacy', url: 'https://obsidian.md/help/sync/security' },
  o3: { by: 'Obsidian', title: 'Collaborate on a shared vault', url: 'https://obsidian.md/help/sync/collaborate' },
  o4: { by: 'Obsidian', title: 'Canvas', url: 'https://obsidian.md/help/plugins/canvas' },
  o5: { by: 'Obsidian', title: 'Graph view', url: 'https://obsidian.md/help/plugins/graph' },
  o6: { by: 'Obsidian', title: 'Introduction to Bases', url: 'https://obsidian.md/help/bases' },
  o7: { by: 'Obsidian', title: 'Community plugins', url: 'https://obsidian.md/help/community-plugins' },
  o8: { by: 'Obsidian', title: 'Download and install', url: 'https://obsidian.md/help/install' },
  o9: { by: 'Obsidian', title: 'Obsidian translations', url: 'https://github.com/obsidianmd/obsidian-translations' },
  o10: { by: 'Obsidian', title: 'License', url: 'https://obsidian.md/license' },
  o11: { by: 'Obsidian', title: 'Pricing', url: 'https://obsidian.md/pricing' },
  o12: { by: 'Obsidian', title: 'Obsidian Releases', url: 'https://github.com/obsidianmd/obsidian-releases' },
  o13: { by: 'Obsidian', title: 'Obsidian CLI', url: 'https://obsidian.md/help/cli' },
  n1: { by: 'Notion', title: 'Security', url: 'https://www.notion.com/security' },
  n2: { by: 'Notion', title: 'Use pages offline', url: 'https://www.notion.com/help/use-pages-offline' },
  n3: { by: 'Notion', title: 'Sharing and permissions', url: 'https://www.notion.com/help/sharing-and-permissions' },
  n4: { by: 'Notion', title: 'Embed and connect other apps', url: 'https://www.notion.com/help/embed-and-connect-other-apps' },
  n5: { by: 'Notion', title: 'Links and backlinks', url: 'https://www.notion.com/help/create-links-and-backlinks' },
  n6: { by: 'Notion', title: 'Intro to databases', url: 'https://www.notion.com/help/intro-to-databases' },
  n7: { by: 'Notion', title: 'Export your content', url: 'https://www.notion.com/help/export-your-content' },
  n8: { by: 'Notion', title: 'Notion on mobile', url: 'https://www.notion.com/mobile' },
  n9: { by: 'Notion', title: 'Change your language', url: 'https://www.notion.com/help/change-your-language' },
  n10: { by: 'Notion', title: 'Notion MCP', url: 'https://developers.notion.com/guides/mcp/overview' },
  n11: { by: 'Notion', title: 'Pricing', url: 'https://www.notion.com/pricing' },
  o14: { by: 'Obsidian', title: 'Import notes', url: 'https://obsidian.md/help/import' },
  o15: { by: 'Obsidian', title: 'Obsidian Web Clipper', url: 'https://obsidian.md/clipper' },
  n12: { by: 'Notion', title: 'Import data into Notion', url: 'https://www.notion.com/help/import-data-into-notion' },
  n13: { by: 'Notion', title: 'Everything you can do with Notion AI', url: 'https://www.notion.com/help/guides/everything-you-can-do-with-notion-ai' },
} as const
export type OfficialId = keyof typeof OFFICIAL
type Cell = { text: string; from?: OfficialId; best?: boolean }
type Row = { name: string; cells: [Cell, Cell, Cell] }
export const HEAD = ['Thinkfold', 'Obsidian', 'Notion'] as const

export const ROWS = (l: Lang): Row[] => {
  const t = pick(l)
  return [
    { name: t('Unde stau notițele', 'Where your notes are'), cells: [{ text: t('Pe calculatorul tău, ca fișiere Markdown și Excalidraw.', 'On your computer, as Markdown and Excalidraw files.'), best: true }, { text: t('Pe dispozitivul tău, ca fișiere Markdown.', 'On your device, as Markdown files.'), from: 'o1', best: true }, { text: t('În cloud, pe serverele folosite de Notion.', 'In the cloud, on the servers Notion uses.'), from: 'n1' }] },
    { name: t('Codul', 'The code'), cells: [{ text: t('Open source: îl citești, îl schimbi și îl dai mai departe.', 'Open source: you can read it, change it and pass it on.'), best: true }, { text: t('Aplicația nu e open source. Lista de extensii e publică.', 'The app is not open source. The list of plugins is public.'), from: 'o12' }, { text: t('Nu am găsit codul publicat.', 'We didn’t find the code published.') }] },
    { name: t('Cât costă', 'What it costs'), cells: [{ text: t('Gratuit, cu toate funcțiile.', 'Free, with every feature.'), best: true }, { text: t('Aplicația e gratuită, și la serviciu. Sincronizarea și publicarea pe web se plătesc separat.', 'The app is free, at work too. Syncing and publishing to the web are paid separately.'), from: 'o11', best: true }, { text: t('Are un plan gratuit și mai multe planuri plătite.', 'It has a free plan and several paid plans.'), from: 'n11' }] },
    { name: t('Asistenți AI', 'AI assistants'), cells: [{ text: t('Se conectează la instalare, prin MCP. Asistentul caută, citește, scrie și leagă notițe.', 'They connect during the install, over MCP. The assistant searches, reads, writes and links notes.'), best: true }, { text: t('Are o comandă de terminal, care merge cu aplicația pornită. Pentru altceva cauți o extensie.', 'It has a terminal command, which works while the app is running. For anything else, you look for a plugin.'), from: 'o13' }, { text: t('Are propriul server MCP. Asistentul caută, creează și schimbă pagini.', 'It has its own MCP server. The assistant searches, creates and changes pages.'), from: 'n10', best: true }] },
    { name: t('Wiki din documente', 'A wiki from documents'), cells: [{ text: t('Claude Code, Codex sau un model local prin Ollama scrie pagini legate între ele din PDF, Word, PowerPoint și alte documente, cu sursa la fiecare. Nu citește PDF-uri scanate.', 'Claude Code, Codex or a local model through Ollama writes linked pages from PDF, Word, PowerPoint and other documents, each with its source. It can’t read scanned PDFs.'), best: true }, { text: t('Importă HTML, CSV, Markdown și notițe din multe aplicații. PDF și Word nu sunt în listă.', 'It imports HTML, CSV, Markdown and notes from many apps. PDF and Word are not on the list.'), from: 'o14' }, { text: t('Importă [PDF și Word ca pagini](https://www.notion.com/help/import-data-into-notion). Notion AI citește PDF-uri, dar pe planurile mici ai doar [o încercare limitată](https://www.notion.com/pricing).', 'It imports [PDF and Word as pages](https://www.notion.com/help/import-data-into-notion). Notion AI reads PDFs, but the smaller plans only get [a limited trial](https://www.notion.com/pricing).'), from: 'n13' }] },
    { name: t('Pagini de pe web', 'Web pages'), cells: [{ text: t('Salvezi pagina ca fișier HTML și o aduci ca document.', 'You save the page as an HTML file and add it as a document.') }, { text: t('Web Clipper, extensia lor de browser, salvează pagina direct ca notiță.', 'Web Clipper, their browser extension, saves the page straight into a note.'), from: 'o15', best: true }, { text: t('Importă fișiere HTML.', 'It imports HTML files.'), from: 'n12' }] },
    { name: t('Fără internet', 'Offline'), cells: [{ text: t('Da, după instalare.', 'Yes, once installed.'), best: true }, { text: t('Da, notițele sunt deja la tine.', 'Yes, the notes are already on your device.'), from: 'o1', best: true }, { text: t('Doar paginile descărcate dinainte, în aplicația de calculator sau de telefon.', 'Only pages downloaded ahead of time, in the desktop or phone app.'), from: 'n2' }] },
    { name: t('Pe mai multe dispozitive', 'On several devices'), cells: [{ text: t('Notițele stau pe un singur calculator. Nu avem sincronizare.', 'Your notes stay on one computer. We have no syncing.') }, { text: t('Da, prin Sync, un serviciu separat. E criptat de la un capăt la altul, dacă nu alegi altfel.', 'Yes, through Sync, a separate service. It’s end-to-end encrypted unless you choose otherwise.'), from: 'o2', best: true }, { text: t('Da, pentru că notițele stau în cloud.', 'Yes, because the notes are in the cloud.'), from: 'n1', best: true }] },
    { name: t('Telefon', 'Phone'), cells: [{ text: t('În browserul telefonului, prin Tailscale, cât timp calculatorul e pornit.', 'In your phone’s browser, through Tailscale, while the computer is on.') }, { text: t('Aplicații pentru iPhone, iPad și Android.', 'Apps for iPhone, iPad and Android.'), from: 'o8', best: true }, { text: t('Aplicații pentru iOS și Android.', 'Apps for iOS and Android.'), from: 'n8', best: true }] },
    { name: t('Desen', 'Drawing'), cells: [{ text: t('Planșe cu desen liber, forme și săgeți. Le vezi direct în notiță.', 'Boards with free drawing, shapes and arrows. You see them right in the note.'), best: true }, { text: t('Pe Canvas așezi notițe, imagini și carduri, unite cu linii. Versiunile noi au și [desen cu stiloul](https://obsidian.md/changelog/), salvat ca imagine.', 'On Canvas you lay out notes, images and cards, joined by lines. Newer versions also have [drawing with a pen](https://obsidian.md/changelog/), saved as an image.'), from: 'o4' }, { text: t('Pui în pagină desene făcute în alte aplicații, cum ar fi Miro sau Excalidraw.', 'You embed drawings made in other apps, such as Miro or Excalidraw.'), from: 'n4' }] },
    { name: t('Legături și hartă', 'Links and map'), cells: [{ text: t('Legături cu `[[`, lista „Apare în” și o hartă care se desenează singură.', 'Links with `[[`, a “Mentioned in” list and a map that draws itself.') }, { text: t('Legături și o hartă a tuturor notițelor, pe care o poți filtra.', 'Links and a map of all your notes, which you can filter.'), from: 'o5', best: true }, { text: t('Legături, în ambele sensuri. În ajutorul lor nu am găsit o hartă.', 'Links, in both directions. We didn’t find a map in their help pages.'), from: 'n5' }] },
    { name: t('Lucru cu alții', 'Working with others'), cells: [{ text: t('Nu există.', 'Not available.') }, { text: t('Foldere comune prin Sync, dacă fiecare are Sync. Nu vedeți pe loc ce scrie celălalt.', 'Shared folders through Sync, if everyone has Sync. You don’t see each other typing live.'), from: 'o3' }, { text: t('Da. Scrieți mai mulți pe aceeași pagină, iar tu hotărăști cine o vede.', 'Yes. Several people write on the same page, and you decide who can see it.'), from: 'n3', best: true }] },
    { name: t('Tabele și baze de date', 'Tables and databases'), cells: [{ text: t('Doar tabele simple, în text.', 'Only simple tables, inside the text.') }, { text: t('Bases: tabele, liste, carduri și alte vederi făcute din notițele tale.', 'Bases: tables, lists, cards and other views made from your notes.'), from: 'o6' }, { text: t('Baze de date complete, cu mai multe feluri de a le vedea.', 'Full databases, with several ways to view them.'), from: 'n6', best: true }] },
    { name: t('Extensii', 'Plugins'), cells: [{ text: t('Nu există. Poți schimba codul sau poți scrie scripturi cu comenzile din terminal.', 'None. You can change the code or write scripts with the terminal commands.') }, { text: t('Multe, făcute de comunitate. Le instalezi din aplicație.', 'Many, made by the community. You install them from the app.'), from: 'o7', best: true }, { text: t('Conexiuni cu alte aplicații.', 'Connections to other apps.'), from: 'n4' }] },
    { name: t('La serviciu', 'At work'), cells: [{ text: t('Da, licența o permite. Nu oferim contract de suport.', 'Yes, the license allows it. We don’t offer a support contract.') }, { text: t('Da. Licența comercială e opțională.', 'Yes. The commercial license is optional.'), from: 'o10' }, { text: t('Da, cu planuri pentru echipe și firme.', 'Yes, with plans for teams and companies.'), from: 'n11', best: true }] },
    { name: t('Cum pleci', 'How you leave'), cells: [{ text: t('Iei folderul cu tine. Fișierele sunt deja la tine.', 'You take the folder with you. The files are already yours.'), best: true }, { text: t('Iei folderul cu tine. Fișierele sunt deja la tine.', 'You take the folder with you. The files are already yours.'), from: 'o1', best: true }, { text: t('Exporți paginile ca Markdown și CSV, HTML sau PDF.', 'You export your pages as Markdown and CSV, HTML or PDF.'), from: 'n7' }] },
    // Rândul are sens doar pentru cine citește în română.
    ...(l === 'ro' ? [{ name: 'Interfață în română', cells: [{ text: 'Da. A fost scrisă întâi în română.', best: true }, { text: 'Da, printr-o traducere la care poate contribui oricine.', from: 'o9' }, { text: 'Româna nu e în lista lor de limbi.', from: 'n9' }] } satisfies Row] : []), // ro
  ]
}
export const CHOOSE = (l: Lang): [string, string, string[]][] => pick(l)<[string, string, string[]][]>([
  ['Alege Obsidian', 'var(--leaf)', ['vrei o aplicație făcută pentru telefon și notițele sincronizate', 'îți place să adaugi funcții cu extensii', 'vrei o hartă pe care o poți filtra']],
  ['Alege Notion', 'var(--marker)', ['lucrezi cu alții, pe aceleași pagini', 'ai nevoie de baze de date, nu doar de notițe', 'nu te deranjează că datele stau în cloud']],
  ['Alege Thinkfold', 'var(--sun)', ['vrei ca asistentul tău AI să lucreze cu notițele de pe calculatorul tău', 'vrei să scrii și să desenezi în același loc', 'vrei un program open source, pe care îl poți citi și schimba']],
], [
  ['Choose Obsidian', 'var(--leaf)', ['you want an app made for your phone and synced notes', 'you like to add features with plugins', 'you want a map you can filter']],
  ['Choose Notion', 'var(--marker)', ['you work with others, on the same pages', 'you need databases, not just notes', 'you don’t mind your data being in the cloud']],
  ['Choose Thinkfold', 'var(--sun)', ['you want your AI assistant to work with the notes on your computer', 'you want to write and draw in the same place', 'you want an open source program that you can read and change']],
])
