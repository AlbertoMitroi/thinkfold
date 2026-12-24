import { type Lang, pick } from '../../core/lang'
import { LICENSE, REPO } from '../public'
import type { Block } from './rich'

/** Confidențialitatea și licența. Se schimbă odată cu aplicația: dacă pleacă ceva în afară, scrie aici întâi. */
const PRIVACY_RO: Block[] = [
  { h: 'Pe scurt' },
  { list: ['Aplicația nu ne trimite nimic. Nu ai cont la noi, iar noi nu aflăm cum o folosești.', 'Site-ul nu numără vizitele și nu te urmărește. Are un singur cookie, `limba`, pus doar dacă alegi tu limba din buton.', 'Câteva servicii ale altora văd totuși ceva, dacă le folosești: găzduirea site-ului, npm, GitHub, Tailscale și asistentul tău AI.'] },
  { h: 'Ce date adună aplicația?' },
  'Niciuna. Thinkfold rulează pe calculatorul tău, iar notițele, documentele, setările și jurnalul rămân pe discul lui. Noi nu știm că ai instalat-o, câte notițe ai sau ce scrie în ele.',
  'Pleacă ceva de pe calculator doar când ceri tu:',
  { list: ['când cauți o versiune nouă sau actualizezi aplicația, prin npm', 'când faci un wiki cu Claude sau Codex', 'când un asistent AI conectat la Thinkfold îți citește notițele'] },
  { h: 'Ce date adună site-ul?' },
  'Noi nu adunăm niciuna. Paginile nu au statistici de vizitare și nu încarcă fonturi, scripturi sau imagini de la alte site-uri.',
  'Cookie-ul `limba` apare doar când apeși butonul de limbă. Ține minte limba aleasă (codul ei, de exemplu `ro`) timp de un an și nu conține nimic despre tine. Datorită lui, prima pagină se deschide direct în limba ta.',
  'Dacă nu ai ales o limbă, găzduirea o alege pentru prima pagină. Se uită la țara dedusă din adresa IP și la limba browserului. Noi nu păstrăm nimic din ele.',
  'Site-ul e găzduit de Vercel. Ca orice găzduire, Vercel primește adresa IP a celui care deschide o pagină, locul aproximativ dedus din ea și date despre dispozitivul lui. Le folosește ca să trimită pagina și să oprească atacurile, după cum scrie în [nota lor de confidențialitate](https://vercel.com/legal/privacy-notice). Noi nu le folosim ca să aflăm cine ești.',
  { h: 'Ce văd alții, dacă îi folosești?' },
  { list: [
    '**Asistentul tău AI:** textul notițelor pe care le caută sau le deschide ajunge la firma lui, ca orice mesaj din conversație. În setările și în regulile lui scrie cât îl păstrează și dacă învață din el. Citește-le înainte să îl conectezi.',
    '**Wiki din documente:** textul documentelor se citește pe calculatorul tău. Dacă alegi Claude sau Codex să scrie paginile, la Anthropic sau la OpenAI ajung textul lor, paginile de wiki înrudite și numele paginilor, prin contul tău. Cu un model care rulează la tine, prin Ollama, rămân pe calculator.',
    '**npm:** când instalezi, cauți o versiune nouă sau actualizezi, calculatorul tău vorbește cu npm, care îți vede adresa IP. O dată pe zi, singur, doar dacă bifezi asta în Setări.',
    '**GitHub:** dacă citești codul sau raportezi acolo o problemă. Ce scrii într-un raport e public, cu numele tău de acolo.',
    '**Tailscale:** dacă folosești Thinkfold pe telefon, vede numele dispozitivelor tale, adresele lor IP și care se conectează între ele. [Nu poate citi ce trece prin conexiune](https://tailscale.com/security).',
  ] },
  { h: 'Cum verifici asta?' },
  'Codul e public, deci oricine poate citi exact ce face aplicația. Poți și să oprești internetul: aplicația merge la fel. Sau poți urmări cu un program de rețea ce pleacă de pe calculator.',
  { h: 'Ce drepturi ai?' },
  'Nu ținem date despre tine, așa că nu avem ce să îți arătăm, să corectăm sau să ștergem. Notițele le ștergi tu, din aplicație sau direct din folder. Pentru datele ținute de serviciile de mai sus, le scrii lor.',
  'Dacă vezi ceva pe site sau în aplicație care contrazice pagina asta, [spune-ne](/contact). Poți face și o plângere la [Autoritatea Națională de Supraveghere a Prelucrării Datelor cu Caracter Personal](https://www.dataprotection.ro/), autoritatea din România pentru protecția datelor.',
  { h: 'Ce se întâmplă când pagina se schimbă?' },
  'Punem aici textul nou, cu data lui. Toate schimbările de până atunci rămân publice, în istoria codului.',
]

const LICENCE_RO: Block[] = [
  { h: 'Pe scurt' },
  { list: ['Folosești Thinkfold gratuit, acasă și la serviciu.', 'Îi poți citi codul, îl poți schimba și îl poți da mai departe.', 'Când îl dai mai departe, păstrezi licența și numele autorilor.', 'Îl primești așa cum e, fără garanție.'] },
  `Thinkfold e publicat sub licența ${LICENSE}. Contează textul din [fișierul LICENSE](${REPO}/blob/main/LICENSE), același cu cel de pe [site-ul fundației Apache](https://www.apache.org/licenses/LICENSE-2.0). Aici îl explicăm pe înțeles. Pagina asta nu îl înlocuiește și nu e un sfat juridic.`,
  { h: 'Ce ai voie să faci?' },
  { list: ['Să îl instalezi pe câte calculatoare vrei, ale tale sau ale firmei.', 'Să îi schimbi codul pentru tine, fără să anunți pe nimeni.', 'Să îl dai mai departe, așa cum e sau schimbat, gratuit sau pe bani.', 'Să îl pui într-un produs al tău, chiar dacă produsul nu e open source.', 'Să folosești și ce e acoperit de brevetele celor care au contribuit, pentru partea lor de cod.'] },
  { h: 'Ce păstrezi când îl dai mai departe?' },
  { list: ['O copie a licenței, pentru cine îl primește.', 'Notele despre autori, brevete și mărci care sunt deja în cod.', 'O mențiune vizibilă în fișierele pe care le-ai schimbat.', 'Conținutul fișierului NOTICE, dacă proiectul are unul.'] },
  { h: 'Ce nu promite licența?' },
  { list: ['Nu e o garanție. Primești programul așa cum e și hotărăști tu dacă ți se potrivește.', 'Cei care l-au scris nu răspund pentru pagube, în limitele legii.', 'Nu poți folosi numele și sigla Thinkfold ca și cum proiectul ar fi al tău.'] },
  { h: 'Al cui e ce scrii în Thinkfold?' },
  'Al tău. Licența e despre cod, nu despre notițe. Nu ne dai niciun drept asupra lor, iar ele nici nu ajung la noi.',
  { h: 'Ce se întâmplă cu o contribuție?' },
  'Codul sau textul pe care îl trimiți pentru Thinkfold intră sub aceeași licență, dacă nu spui altceva. Autorul lui rămâi tu.',
  { h: 'Ce alte proiecte folosim?' },
  'Thinkfold e construit cu alte proiecte open source, fiecare cu licența lui: Next.js, React, Excalidraw și Milkdown (MIT), D3 și Lucide (ISC), fonturile Onest, Shantell Sans și Caveat Brush (OFL 1.1). Lista întreagă e în cod.',
]

const PRIVACY_EN: Block[] = [
  { h: 'In short' },
  { list: ['The app sends us nothing. You have no account with us, and we don’t learn how you use it.', 'The site doesn’t count visits or track you. It has a single cookie, `limba`, set only if you choose the language yourself with the button.', 'A few services run by others still see something, if you use them: the site’s hosting, npm, GitHub, Tailscale and your AI assistant.'] },
  { h: 'What data does the app collect?' },
  'None. Thinkfold runs on your computer, and your notes, documents, settings and log stay on its disk. We don’t know that you installed it, how many notes you have or what they say.',
  'Something leaves your computer only when you ask for it:',
  { list: ['when you check for a new version or update the app, through npm', 'when you make a wiki with Claude or Codex', 'when an AI assistant connected to Thinkfold reads your notes'] },
  { h: 'What data does the site collect?' },
  'We collect none. The pages have no visitor statistics and load no fonts, scripts or images from other sites.',
  'The `limba` cookie (the name is Romanian for “language”) appears only when you press the language button. It remembers the language you chose (its code, such as `en`) for one year and holds nothing about you. Because of it, the home page opens right in your language.',
  'If you haven’t chosen a language, the hosting picks one for the home page. It looks at the country guessed from your IP address and at your browser’s language. We keep nothing from either.',
  'The site is hosted by Vercel. Like any host, Vercel gets the IP address of whoever opens a page, the approximate location guessed from it and details about their device. It uses them to send the page and stop attacks, as described in [its privacy notice](https://vercel.com/legal/privacy-notice). We don’t use them to find out who you are.',
  { h: 'What do others see, if you use them?' },
  { list: [
    '**Your AI assistant:** the text of the notes it searches or opens goes to the company behind it, like any message in the conversation. Its settings and terms say how long the text is kept and whether the AI learns from it. Read them before you connect it.',
    '**A wiki from documents:** the text of your documents is read on your computer. If you choose Claude or Codex to write the pages, that text, the related wiki pages and the page names go to Anthropic or OpenAI, through your account. With a model that runs on your computer, through Ollama, they stay there.',
    '**npm:** when you install, check for a new version or update, your computer talks to npm, which sees your IP address. It does so once a day by itself only if you tick that in Settings.',
    '**GitHub:** if you read the code or report a problem there. What you write in a report is public, under your GitHub name.',
    '**Tailscale:** if you use Thinkfold on your phone, it sees the names of your devices, their IP addresses and which ones connect to each other. [It can’t read what goes through the connection](https://tailscale.com/security).',
  ] },
  { h: 'How can you check this?' },
  'The code is public, so anyone can read exactly what the app does. You can also turn off the internet: the app works the same. Or you can use a network tool to watch what leaves your computer.',
  { h: 'What rights do you have?' },
  'We hold no data about you, so there is nothing for us to show you, correct or delete. You delete your notes yourself, in the app or straight from the folder. For data held by the services above, contact them.',
  'If you see something on the site or in the app that contradicts this page, [tell us](/contact). You can also file a complaint with the [Romanian data protection authority](https://www.dataprotection.ro/).',
  { h: 'What happens when this page changes?' },
  'We put the new text here, with its date. All earlier changes stay public, in the history of the code.',
]
const LICENCE_EN: Block[] = [
  { h: 'In short' },
  { list: ['You can use Thinkfold for free, at home and at work.', 'You can read its code, change it and pass it on.', 'When you pass it on, you keep the license and the names of the authors.', 'You get it as it is, with no warranty.'] },
  `Thinkfold is published under the ${LICENSE} license. The text that counts is the one in the [LICENSE file](${REPO}/blob/main/LICENSE), the same as on the [Apache Software Foundation website](https://www.apache.org/licenses/LICENSE-2.0). Here we explain it in plain words. This page doesn’t replace it and isn’t legal advice.`,
  { h: 'What may you do?' },
  { list: ['Install it on as many computers as you like, yours or your company’s.', 'Change its code for yourself, without telling anyone.', 'Pass it on, as it is or changed, for free or for money.', 'Put it in a product of your own, even if that product isn’t open source.', 'Use what the contributors’ patents cover, for their part of the code.'] },
  { h: 'What do you keep when you pass it on?' },
  { list: ['A copy of the license, for whoever receives it.', 'The notices about authors, patents and trademarks that are already in the code.', 'A visible notice in the files you changed.', 'The contents of the NOTICE file, if the project has one.'] },
  { h: 'What does the license not promise?' },
  { list: ['It isn’t a warranty. You get the program as it is, and you decide whether it suits you.', 'The people who wrote it are not liable for damages, within the limits of the law.', 'You can’t use the Thinkfold name and logo as if the project were yours.'] },
  { h: 'Who owns what you write in Thinkfold?' },
  'You do. The license is about the code, not about your notes. You give us no rights to them, and they never reach us anyway.',
  { h: 'What happens to a contribution?' },
  'Code or text that you send in for Thinkfold comes under the same license, unless you say otherwise. You are still its author.',
  { h: 'Which other projects do we use?' },
  'Thinkfold is built with other open source projects, each under its own license: Next.js, React, Excalidraw and Milkdown (MIT), D3 and Lucide (ISC), and the fonts Onest, Shantell Sans and Caveat Brush (OFL 1.1). The full list is in the code.',
]
export const PRIVACY = (l: Lang) => pick(l)(PRIVACY_RO, PRIVACY_EN)
export const LICENCE = (l: Lang) => pick(l)(LICENCE_RO, LICENCE_EN)
