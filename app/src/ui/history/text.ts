import { type Lang as AnyLang, pick } from '../../core/lang'
import type { SourceId } from './sources'

export type Lang = 'en' | 'ro'
/** Un titlu are o parte subliniată cu markerul și restul. */
type Title = [under: string, rest: string]
export type Step = { id: SourceId; when: string; who: string; work: string; short: string; more: string; today: string; link: string; note?: string; also?: SourceId[] }
type Text = {
  meta: { title: string; description: string }
  hero: { a: string; b: string; under: string; sub: string; go: string }
  intro: string
  more: string
  today: string
  chapters: { title: Title; text: string; steps: Step[] }[]
  science: { title: Title; text: string; items: { kind: string; name: string; text: string; from: SourceId[] }[]; limit: string }
  methods: { title: Title; text: string; head: [string, string, string]; rows: { name: string; by: string; what: string; keep: string; from: SourceId }[] }
  questions: { title: Title; items: { q: string; a: string; from: SourceId[] }[] }
  next: { title: Title; view: string; items: { name: string; text: string }[]; place: string }
  sources: { title: Title; text: string }
}

const en: Text = {
  meta: {
    title: 'The history of the second brain: from paper to AI',
    description: 'From notebooks of quotations to the memex, Zettelkasten and the LLM wiki: eleven moments in the history of note-taking, in short, each with its source.',
  },
  hero: { a: 'The history of', b: 'the second', under: 'brain.', sub: 'A second brain is a place outside your head for what you don’t want to forget. It started as a notebook. Today it can be an app, where an AI assistant helps keep things in order.', go: 'See the timeline' },
  intro: 'We picked eleven moments, so this isn’t a complete list. They are grouped by idea, which is why some of the years overlap. Two people side by side doesn’t mean that one inspired the other.',
  more: 'More',
  today: 'Today',
  chapters: [
    {
      title: ['The age', 'of paper'],
      text: 'Notebooks, headings and cards: the first ways to write ideas down and find them again.',
      steps: [
        { id: 'moss', when: 'Renaissance', who: 'Commonplace books', work: 'A habit of readers and schools', short: 'Readers copied the passages worth keeping into a notebook and grouped them by topic.', more: 'Students learned to collect quotations this way and use them later in their own writing. Printed collections were arranged the same way.', today: 'A notebook with clear headings is still the simplest second brain.', link: 'See the book' },
        { id: 'locke', when: '1686 / 1706', who: 'John Locke', work: 'A New Method of Making Common-Place-Books', short: 'Explained how to make an index for your notebook, so you can find anything you wrote in it.', more: 'The method came out in French in 1686 and in English in 1706, after his death. Every entry has a heading, and headings are grouped by their first letter and the vowel that follows. Some pages date the French text to 1685.', today: 'Search and tags now do this job.', link: 'See the 1706 edition', also: ['yeo'] },
        { id: 'luhmann', when: '~1952–1997', who: 'Niklas Luhmann', work: 'Zettelkasten', short: 'Filled his drawers with about 90,000 paper cards that point to one another.', more: 'The German sociologist kept two collections. Each card has its own number, so any other card can point to it, and an idea can be continued from anywhere.', today: 'Linked notes work in a similar way, without the drawers.', link: 'See the archive' },
      ],
    },
    {
      title: ['Computers', 'enter the story'],
      text: 'At first they are only an idea on paper. Then they start to help people think.',
      steps: [
        { id: 'bush', when: '1945', who: 'Vannevar Bush', work: 'As We May Think', short: 'Imagined the memex, a desk that keeps all of a person’s books, records and letters and links them to each other.', more: 'You could have joined two documents and built a whole trail through a subject, to come back to or to give to someone else. The memex stayed an idea on paper.', today: 'A link between two notes does the same thing, on a small scale.', link: 'Read the original' },
        { id: 'licklider', when: '1960', who: 'J. C. R. Licklider', work: 'Man-Computer Symbiosis', short: 'Described people and computers working closely together.', more: 'In his article, people set the goals and judge the results. Computers do the routine work that comes before an idea or a decision.', today: 'It is still a good question about any AI: who sets the goal, and who judges the result?', link: 'Read the original' },
        { id: 'engelbart', when: '1962', who: 'Douglas Engelbart', work: 'Augmenting Human Intellect', short: 'Wrote a report on how technology could help people solve complicated problems.', more: 'The report is from October 1962. The public demo he is known for, mouse included, came six years later, on December 9, 1968.', today: 'The best way to judge a tool is by what people manage to do with it.', link: 'Read the original', note: 'The mouse, in the 1968 demo', also: ['demo'] },
      ],
    },
    {
      title: ['How', 'we think'],
      text: 'Philosophers and psychologists ask what happens to the mind when it leans on a tool.',
      steps: [
        { id: 'clark', when: '1998', who: 'Andy Clark and David Chalmers', work: 'The Extended Mind', short: 'Argued that a tool you rely on can be part of your thinking.', more: 'Their best-known example is Otto, who has a memory disease and uses a notebook the way other people use their memory. It is a philosophical argument, not an experiment.', today: 'You can ask the same of a notes app: can you get to it easily, and do you trust what it says?', link: 'Read the original' },
        { id: 'risko', when: '2016', who: 'Evan Risko and Sam Gilbert', work: 'Cognitive Offloading', short: 'Brought together the research on how we use tools to make thinking easier.', more: 'A reminder on your phone is one example. The authors ask two questions: what makes us lean on a tool, and what does that do to our thinking?', today: 'Writing something down frees your mind. It doesn’t mean you understood it.', link: 'See the article' },
      ],
    },
    {
      title: ['The second brain', 'today'],
      text: 'Everyday methods, and the first one where an AI keeps things in order.',
      steps: [
        { id: 'allen', when: '2001', who: 'David Allen', work: 'Getting Things Done', short: 'Made it popular to keep your tasks in a system you trust, not in your head.', more: 'His method, GTD, has five steps: capture, clarify, organize, reflect and engage. It is more about tasks than about ideas.', today: 'The quick note you find in so many apps answers the same need.', link: 'See the GTD timeline', also: ['gtd'] },
        { id: 'forte', when: '2017 / 2022', who: 'Tiago Forte', work: 'Building a Second Brain', short: 'Gathered these habits into a course, then into a book for everyone.', more: 'The course started in January 2017, and the book came out in 2022. Forte didn’t invent note-taking. He turned it into a method with clear steps.', today: 'For many people, “second brain” now means his method.', link: 'See the book', also: ['course', 'code', 'para'] },
        { id: 'karpathy', when: '2026', who: 'Andrej Karpathy', work: 'LLM Wiki', short: 'Described a small personal encyclopedia that an AI writes and keeps up to date.', more: 'The text is from April 4, 2026. The wiki has three parts: your documents, the pages the AI writes and a file with the rules. You choose the documents and ask the questions. Karpathy himself mentions the memex.', today: 'The AI keeps things in order. Checking is still up to you.', link: 'Read the original' },
      ],
    },
  ],
  science: {
    title: ['What science', 'says'],
    text: 'Three ideas are behind the second brain. They aren’t all backed by the same kind of proof.',
    items: [
      { kind: 'Philosophy', name: 'The extended mind', text: 'A notebook you rely on can count as part of your thinking. This is an argument about what the mind is, not a measurement.', from: ['clark'] },
      { kind: 'Psychology', name: 'Cognitive offloading', text: 'We use tools to make a task easier on the mind. Researchers study when we do it and what happens next.', from: ['risko'] },
      { kind: 'Experiments', name: 'Saving isn’t learning', text: 'After a few days, students who had tested themselves remembered more than those who had reread the text. Leaving time between reviews helps too.', from: ['roediger', 'cepeda'] },
    ],
    limit: 'None of this proves that a whole method, or an app, does what it promises.',
  },
  methods: {
    title: ['Five methods', 'side by side'],
    text: 'Each one solves a different problem, so you can also combine them.',
    head: ['Method', 'How it works', 'Who keeps it in order'],
    rows: [
      { name: 'Zettelkasten', by: 'Niklas Luhmann', what: 'Numbered cards that point to one another.', keep: 'You, card by card', from: 'luhmann' },
      { name: 'GTD', by: 'David Allen', what: 'Capture, clarify, organize, reflect, engage.', keep: 'You, by reviewing it regularly', from: 'gtd' },
      { name: 'PARA', by: 'Tiago Forte', what: 'Four folders: projects, areas of responsibility, resources, archives.', keep: 'You, as projects change', from: 'para' },
      { name: 'CODE', by: 'Tiago Forte', what: 'Capture, organize, distill, express.', keep: 'You, as you make something from your notes', from: 'code' },
      { name: 'LLM Wiki', by: 'Andrej Karpathy', what: 'Add documents, ask questions, check the pages now and then.', keep: 'An AI, from documents you choose', from: 'karpathy' },
    ],
  },
  questions: {
    title: ['Common', 'questions'],
    items: [
      { q: 'Who invented the second brain?', a: 'No single person. Tiago Forte made the name popular with his course and his book, but people have kept notebooks of ideas for centuries. We haven’t found reliable proof of who first used the phrase for notes.', from: ['forte', 'moss'] },
      { q: 'What is an LLM wiki?', a: 'A set of short pages, linked to each other, that an AI writes and updates from documents you choose. Andrej Karpathy published the idea on April 4, 2026.', from: ['karpathy'] },
      { q: 'Isn’t the gut called the second brain too?', a: 'Yes, in biology. Michael Gershon’s book The Second Brain (1998) is about the nervous system of the gut. The name is the same, the subject is different.', from: ['gershon'] },
    ],
  },
  next: {
    title: ['What comes', 'next?'],
    view: 'So far, this was history. From here on, it’s what we at Thinkfold believe.',
    items: [
      { name: 'Your notes stay with you', text: 'They are ordinary files on your own computer: Markdown for text, Excalidraw for drawings. Other programs can open them too, with or without Thinkfold.' },
      { name: 'Ideas need links and drawings', text: 'You write, you draw, and a map shows you what goes with what.' },
      { name: 'AI shouldn’t learn for you', text: 'Thinkfold connects your notes to the assistant you already use. It searches, links and writes. What to keep and what to believe is still up to you.' },
    ],
    place: 'Free, open source, on your own computer.',
  },
  sources: { title: ['Sources', ''], text: 'The original work where it is public. Otherwise the publisher, an archive or a study.' },
}

const ro: Text = {
  meta: {
    title: 'Istoria celui de-al doilea creier: de la hârtie la AI',
    description: 'De la caietele cu citate la memex, Zettelkasten și LLM wiki: unsprezece momente din istoria notițelor, povestite pe scurt, fiecare cu sursa lui.',
  },
  hero: { a: 'Istoria celui', b: 'de-al doilea', under: 'creier.', sub: 'Al doilea creier e un loc din afara capului, pentru ce vrei să nu uiți. La început a fost un caiet. Azi poate fi o aplicație în care un asistent AI te ajută să ții ordine.', go: 'Vezi povestea pe ani' },
  intro: 'Am ales unsprezece momente, deci lista nu e completă. Le-am grupat după idei, de aceea unii ani se suprapun. Doi oameni puși unul lângă altul nu înseamnă că primul l-a inspirat pe al doilea.',
  more: 'Mai multe',
  today: 'Azi',
  chapters: [
    {
      title: ['Epoca', 'hârtiei'],
      text: 'Caiete, titluri și fișe: primele feluri în care oamenii și-au notat ideile și le-au găsit din nou.',
      steps: [
        { id: 'moss', when: 'Renaștere', who: 'Caietele cu citate', work: 'Un obicei al cititorilor și al școlilor, numit în engleză „commonplace books”', short: 'Cititorii copiau într-un caiet pasajele care meritau păstrate și le grupau pe teme.', more: 'Elevii învățau să adune citate în felul acesta, ca să le folosească apoi în textele lor. Culegerile tipărite erau așezate la fel.', today: 'Un caiet cu titluri clare rămâne cel mai simplu al doilea creier.', link: 'Vezi cartea' },
        { id: 'locke', when: '1686 / 1706', who: 'John Locke', work: 'A New Method of Making Common-Place-Books', short: 'A explicat cum îți faci un index la caiet, ca să găsești din nou orice ai scris în el.', more: 'Metoda a apărut în franceză în 1686 și în engleză în 1706, după moartea lui. Fiecare însemnare are un titlu, iar titlurile sunt grupate după prima literă și vocala care urmează. Unele pagini dau anul 1685 pentru textul francez.', today: 'Acum fac treaba asta căutarea și etichetele.', link: 'Vezi ediția din 1706', also: ['yeo'] },
        { id: 'luhmann', when: '~1952–1997', who: 'Niklas Luhmann', work: 'Zettelkasten', short: 'Și-a umplut sertarele cu aproximativ 90.000 de fișe care trimit una la alta.', more: 'Sociologul german a avut două colecții. Fiecare fișă are numărul ei, așa că oricare alta poate trimite la ea, iar o idee poate fi continuată din orice loc.', today: 'Notițele legate între ele merg asemănător, fără sertare.', link: 'Vezi arhiva' },
      ],
    },
    {
      title: ['Apar', 'calculatoarele'],
      text: 'La început sunt doar o idee pe hârtie. Apoi încep să ne ajute să gândim.',
      steps: [
        { id: 'bush', when: '1945', who: 'Vannevar Bush', work: 'As We May Think', short: 'Și-a imaginat memexul: un birou care păstrează toate cărțile, actele și scrisorile unui om și le leagă între ele.', more: 'Ai fi putut lega două documente și ai fi putut face un drum întreg printr-un subiect, la care să revii sau pe care să îl dai altcuiva. Memexul a rămas o idee pe hârtie.', today: 'O legătură între două notițe face același lucru, la scară mică.', link: 'Citește originalul' },
        { id: 'licklider', when: '1960', who: 'J. C. R. Licklider', work: 'Man-Computer Symbiosis', short: 'A descris cum ar putea lucra împreună, îndeaproape, oamenii și calculatoarele.', more: 'În articolul lui, oamenii aleg scopul și judecă rezultatul. Calculatoarele fac munca de rutină dinaintea unei idei sau a unei decizii.', today: 'E și acum o întrebare bună despre orice AI: cine alege scopul și cine judecă rezultatul?', link: 'Citește originalul' },
        { id: 'engelbart', when: '1962', who: 'Douglas Engelbart', work: 'Augmenting Human Intellect', short: 'A scris un raport despre cum ne-ar putea ajuta tehnologia să rezolvăm probleme complicate.', more: 'Raportul e din octombrie 1962. Demonstrația publică pentru care e cunoscut, cu tot cu mouse, a venit șase ani mai târziu, pe 9 decembrie 1968.', today: 'O unealtă se judecă cel mai bine după ce reușesc oamenii să facă cu ea.', link: 'Citește originalul', note: 'Mouse-ul, în demonstrația din 1968', also: ['demo'] },
      ],
    },
    {
      title: ['Cum', 'gândim'],
      text: 'Filosofii și psihologii se întreabă ce se întâmplă cu mintea când se sprijină pe o unealtă.',
      steps: [
        { id: 'clark', when: '1998', who: 'Andy Clark și David Chalmers', work: 'The Extended Mind', short: 'Au susținut că o unealtă pe care te bazezi poate face parte din gândirea ta.', more: 'Exemplul lor cel mai cunoscut e Otto, care are o boală a memoriei și folosește un caiet așa cum alții își folosesc memoria. E un argument filosofic, nu un experiment.', today: 'Poți întreba la fel despre o aplicație de notițe: ajungi ușor la ea și ai încredere în ce scrie acolo?', link: 'Citește originalul' },
        { id: 'risko', when: '2016', who: 'Evan Risko și Sam Gilbert', work: 'Cognitive Offloading', short: 'Au adunat cercetările despre cum ne ajutăm de unelte ca să gândim mai ușor.', more: 'O alarmă pusă pe telefon e un exemplu. Autorii pun două întrebări: ce ne face să ne sprijinim pe o unealtă și ce efect are asta asupra gândirii?', today: 'Când notezi ceva, îți eliberezi mintea. Nu înseamnă că ai și înțeles.', link: 'Vezi articolul' },
      ],
    },
    {
      title: ['Al doilea creier,', 'azi'],
      text: 'Metode de zi cu zi și prima în care ordinea o ține un AI.',
      steps: [
        { id: 'allen', when: '2001', who: 'David Allen', work: 'Getting Things Done', short: 'A făcut cunoscută ideea de a-ți ține treburile într-un sistem în care ai încredere, nu în cap.', more: 'Metoda lui, GTD, are cinci pași: aduni, lămurești, organizezi, revezi și faci. E mai mult despre treburi decât despre idei.', today: 'Notița rapidă, pe care o găsești în multe aplicații, răspunde aceleiași nevoi.', link: 'Vezi istoria GTD', also: ['gtd'] },
        { id: 'forte', when: '2017 / 2022', who: 'Tiago Forte', work: 'Building a Second Brain', short: 'A strâns aceste obiceiuri într-un curs, apoi într-o carte pentru toată lumea.', more: 'Cursul a început în ianuarie 2017, iar cartea a apărut în 2022. Forte nu a inventat notițele. A făcut din ele o metodă cu pași clari.', today: 'Pentru mulți, „second brain” înseamnă acum metoda lui.', link: 'Vezi cartea', also: ['course', 'code', 'para'] },
        { id: 'karpathy', when: '2026', who: 'Andrej Karpathy', work: 'LLM Wiki', short: 'A descris o mică enciclopedie personală, pe care un AI o scrie și o ține la zi.', more: 'Textul e din 4 aprilie 2026. Wiki-ul are trei părți: documentele tale, paginile scrise de AI și un fișier cu reguli. Tu alegi documentele și pui întrebările. Karpathy amintește chiar el de memex.', today: 'De ordine se ocupă AI-ul. De verificat, verifici tot tu.', link: 'Citește originalul' },
      ],
    },
  ],
  science: {
    title: ['Ce spune', 'știința'],
    text: 'Trei idei stau în spatele celui de-al doilea creier. Nu au toate același fel de dovezi.',
    items: [
      { kind: 'Filosofie', name: 'Mintea extinsă', text: 'Un caiet pe care te bazezi poate fi socotit parte din gândirea ta. E un argument despre ce este mintea, nu o măsurătoare.', from: ['clark'] },
      { kind: 'Psihologie', name: 'Descărcarea cognitivă', text: 'Folosim unelte ca o treabă să ne ceară mai puțin efort de gândire. Cercetătorii studiază când o facem și ce urmează.', from: ['risko'] },
      { kind: 'Experimente', name: 'Păstrat nu înseamnă învățat', text: 'După câteva zile, studenții care s-au testat au ținut minte mai mult decât cei care au recitit textul. Ajută și timpul lăsat între repetări.', from: ['roediger', 'cepeda'] },
    ],
    limit: 'Nimic de aici nu dovedește că o metodă întreagă sau o aplicație face tot ce promite.',
  },
  methods: {
    title: ['Cinci metode,', 'una lângă alta'],
    text: 'Fiecare rezolvă altă problemă, deci le poți și combina.',
    head: ['Metoda', 'Cum merge', 'Cine ține ordinea'],
    rows: [
      { name: 'Zettelkasten', by: 'Niklas Luhmann', what: 'Fișe numerotate, care trimit una la alta.', keep: 'Tu, fișă cu fișă', from: 'luhmann' },
      { name: 'GTD', by: 'David Allen', what: 'Aduni, lămurești, organizezi, revezi, faci.', keep: 'Tu, dacă o revezi regulat', from: 'gtd' },
      { name: 'PARA', by: 'Tiago Forte', what: 'Patru foldere: proiecte, responsabilități, resurse, arhivă.', keep: 'Tu, când se schimbă proiectele', from: 'para' },
      { name: 'CODE', by: 'Tiago Forte', what: 'Aduni, organizezi, păstrezi esențialul, faci ceva cu el.', keep: 'Tu, când faci ceva din notițe', from: 'code' },
      { name: 'LLM Wiki', by: 'Andrej Karpathy', what: 'Adaugi documente, pui întrebări, verifici paginile din când în când.', keep: 'Un AI, din documentele alese de tine', from: 'karpathy' },
    ],
  },
  questions: {
    title: ['Întrebări', 'frecvente'],
    items: [
      { q: 'Cine a inventat al doilea creier?', a: 'Nu o singură persoană. Tiago Forte a făcut numele cunoscut prin cursul și cartea lui, dar oamenii își notează ideile în caiete de secole. Nu am găsit o dovadă sigură despre cine a folosit primul expresia pentru notițe.', from: ['forte', 'moss'] },
      { q: 'Ce e un LLM wiki?', a: 'Un set de pagini scurte, legate între ele, pe care un AI le scrie și le ține la zi din documentele alese de tine. Andrej Karpathy a publicat ideea pe 4 aprilie 2026.', from: ['karpathy'] },
      { q: 'Nu i se spune și intestinului „al doilea creier”?', a: 'Ba da, în biologie. Cartea lui Michael Gershon, The Second Brain (1998), e despre sistemul nervos al intestinului. Numele e același, subiectul e altul.', from: ['gershon'] },
    ],
  },
  next: {
    title: ['Ce', 'urmează?'],
    view: 'Până aici a fost istorie. De aici înainte, ce credem noi, cei de la Thinkfold.',
    items: [
      { name: 'Notițele rămân la tine', text: 'Sunt fișiere obișnuite pe calculatorul tău: Markdown pentru text, Excalidraw pentru desene. Le deschid și alte programe, cu sau fără Thinkfold.' },
      { name: 'Ideile au nevoie de legături și desene', text: 'Scrii, desenezi, iar o hartă îți arată ce are treabă cu ce.' },
      { name: 'AI-ul să nu învețe în locul tău', text: 'Thinkfold îți conectează notițele la asistentul pe care îl folosești deja. El caută, leagă și scrie. Ce păstrezi și ce crezi hotărăști tot tu.' },
    ],
    place: 'Gratuit, open source, pe calculatorul tău.',
  },
  sources: { title: ['Surse', ''], text: 'Lucrarea originală, dacă e publică. Altfel, editura, o arhivă sau un studiu.' },
}

export const TEXT: Record<Lang, Text> = { en, ro }
/** Istoria în limba cerută. Celelalte limbi pornesc de la engleză. */
export const history = (l: AnyLang) => pick(l)(ro, en)
export const PATHS: Record<Lang, string> = { en: '/second-brain', ro: '/ro/second-brain' }
