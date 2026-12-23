import { Link, id, lang, t } from '../lang'
import type { ReactNode } from 'react'
import { Torn, Under } from '../../ink'
import { Drawing } from '../art'
import { DocsArt, ExportArt, ZoomLevels } from '../art-produs'
import { Chat } from '../asistent'
import { Closing, Intro, Site, Marked } from '../chrome'
import { FEATURES } from '../knows'
import { Ld, organization, software, trail, webpage } from '../ld'
import { Cards, Jump, Sec } from '../piese'
import { Rich } from '../rich'
import { Shot, type ShotId, has } from '../shot'
import { Code, Start } from '../start'

const Ticks = ({ list, two }: { list: string[]; two?: boolean }) => <ul className={two ? 'ticks p-two' : 'ticks'}>{list.map((p) => <li key={p}><Rich>{p}</Rich></li>)}</ul>
const Seen = ({ of, alt, note }: { of: ShotId; alt: string; note?: string }) => (has(of) ? <Shot of={of} alt={alt} note={note} narrow={of === 'telefon'} zoom={of !== 'telefon'} /> : null)
const Half = ({ id, title, lead, children }: { id: string; title: ReactNode; lead: string; children: ReactNode }) => (
  <article aria-labelledby={id}><header><h2 className="mark" id={id}>{title}</h2><p className="p-lead"><Rich>{lead}</Rich></p></header>{children}</article>
)

export default function Features() {
  // Ancorele de aici: cele la care trimit alte pagini sunt în `IDS`, restul au numele lor englezesc pe loc.
  const at = { write: t('scrii', 'write'), catch: t('prinzi', 'capture'), todo: t('faci', 'to-do'), calendar: 'calendar', link: t('legi', 'link'), draw: t('desenezi', 'draw'), find: t('gasesti', 'find'), docs: id('documente'), ask: t('intrebi', 'ask'), print: t('tiparesti', 'print'), bring: t('aduci', 'import'), look: t('potrivesti', 'appearance'), missing: t('nu-are', 'not-yet') }
  return (
    <Site here="/functii" close={false}>
      <Ld of={[organization(), software(FEATURES(lang())), webpage('/functii'), trail('/functii')]} />
      <Intro title={t('Ce știe _Thinkfold_', 'What _Thinkfold does_')} seed={6} art={<Drawing of="functii" />} text={t('Scrii, desenezi, legi și găsești la loc. Aduci documente și faci din ele un wiki. Mai jos e ce face aplicația, cu capturi din ea.', 'Write, draw, link and find things again. Add documents and turn them into a wiki. Below is what the app does, with pictures taken from it.')}>
        <div className="doors"><Start /><Code /></div>
      </Intro>
      <div className="paper">
        <Jump to={[[at.write, t('Scrii', 'Write')], [at.catch, t('Prinzi și faci', 'Capture and do')], [at.calendar, t('Calendar', 'Calendar')], [at.link, t('Legi', 'Links')], [at.draw, t('Desenezi', 'Draw')], [at.find, t('Găsești', 'Find')], [at.docs, t('Documente', 'Documents')], [at.ask, t('Întrebi', 'Ask')], [at.print, t('Tipărești', 'Print')], [at.bring, t('Aduci și iei', 'Import and export')]]} />

        <Sec id={at.write} wide title={<Marked text={t('_Scrii_ ca pe hârtie', '_Write_ like on paper')} color="var(--sun)" seed={3} />} lead={<Rich>{t('Pagina începe goală și se umple cum vrei: text, titluri, liste, căsuțe de bifat, tabele, cod și imagini. Apeși `/` și alegi din meniu.', 'The page starts empty and fills up your way: text, headings, lists, checkboxes, tables, code and images. Press `/` and pick from the menu.')}</Rich>}>
          <Ticks two list={t(
            ['Se salvează singur, pe măsură ce scrii.', 'Dedesubt e Markdown curat, un format pe care îl citesc multe alte programe.', 'La o notiță lungă, cuprinsul stă în dreapta.', 'O poți [tipări sau scoate în Word și PDF](#tiparesti).', 'Pornești de la un șablon când vrei aceeași formă de fiecare dată. Orice notiță cu eticheta `#șablon` devine șablon.', 'Alegi culori deschise sau întunecate și trei mărimi pentru text.'],
            ['It saves on its own as you type.', 'Underneath it is plain Markdown, a format many other programs can read.', 'On a long note, the table of contents sits on the right.', 'You can [print it or export it to Word and PDF](#print).', 'Start from a template when you want the same shape every time. Any note tagged `#template` becomes a template.', 'Choose light or dark colors and one of three text sizes.'],
          )} />
          <Seen of="notita" alt={t('O notiță deschisă în Thinkfold: titlu, text, o planșă desenată și legăturile în dreapta.', 'A note open in Thinkfold: title, text, a drawn board and the links on the right.')} note={t('Notița, planșa din ea și legăturile, pe același ecran.', 'The note, its board and its links on one screen.')} />
        </Sec>

        <Torn seed={9} />
        <div className="p-duo">
          <Half id={at.catch} title={<Marked text={t('_Prinzi_ ideea din zbor', '_Catch_ an idea before it’s gone')} color="var(--leaf)" seed={4} />} lead={t('Apeși `⌘J` pe Mac sau `Ctrl J` pe Windows și Linux, scrii un rând, dai Enter și te întorci la treabă.', 'Press `⌘J` on a Mac or `Ctrl J` on Windows and Linux, type a line, hit Enter and get back to work.')}>
            <Ticks list={t(['Rândul ajunge în pagina de azi, cu tot restul zilei.', 'În calendar vezi zilele în care ai scris.', 'Nu alegi dosar și nu dai titlu.'], ['The line goes to today’s page, with the rest of your day.', 'The calendar shows the days you wrote on.', 'No folder to choose, no title to give.'])} />
            <Seen of="notare" alt={t('Fereastra de notare rapidă, deschisă peste o notiță.', 'The quick capture window, open over a note.')} note={t('Notarea rapidă, din orice pagină.', 'Quick capture, from any page.')} />
          </Half>
          <Half id={at.todo} title={<Marked text={t('_Bifezi_ ce ai făcut', '_Check off_ what is done')} color="var(--marker)" seed={9} />} lead={t('Căsuțele nebifate din toate notițele se adună singure în „De făcut”.', 'Unticked checkboxes from all your notes gather on their own in “To do”.')}>
            <Ticks list={t(['Bifezi direct din listă, iar notița se schimbă și ea.', 'Lângă fiecare vezi din ce notiță vine.', 'Nu există o listă separată de ținut la zi.'], ['Tick an item in the list and the note changes too.', 'Each one shows the note it comes from.', 'There is no separate list to keep up to date.'])} />
            <Seen of="de-facut" alt={t('Pagina „De făcut”, cu treburi adunate din mai multe notițe.', 'The “To do” page, with tasks gathered from several notes.')} note={t('Totul într-un loc, fără să muți nimic.', 'Everything in one place, without moving anything.')} />
          </Half>
        </div>

        <Sec id={at.calendar} title={<Marked text={t('_Ții minte_ ce și când plătești', '_Remember_ what is due, and when')} color="var(--sun)" seed={13} />} lead={t('Abonamente, plăți, zile de naștere și evenimente, pe o foaie de calendar. Când se termină luna, o tragi de colț și o rupi.', 'Subscriptions, payments, birthdays and events, on a calendar page. When the month is over, pull the corner and tear it off.')} aside={<Ticks list={t(
          ['Alegi ziua și cât de des se repetă. Pentru serviciile cunoscute, sigla apare singură.', 'Bifezi ce ai plătit. Ce a rămas nebifat îți sare în ochi.', 'Fiecare intrare e o notiță, deci o legi, o cauți și scrii în ea.', 'Scoți tot calendarul ca fișier `.ics`, pentru Google Calendar, Apple Calendar sau Outlook.', 'Thinkfold doar notează: nu plătește nimic și nu se conectează la bancă.'],
          ['Pick the day and how often it repeats. For well-known services, the logo shows up on its own.', 'Check off what you have paid. Anything you missed stands out.', 'Each entry is a note, so you can link it, search it and write in it.', 'Export the whole calendar as an `.ics` file for Google Calendar, Apple Calendar or Outlook.', 'Thinkfold only keeps track: it pays nothing and never connects to your bank.'],
        )} />}>
          <Seen of="zile" alt={t('Calendarul din Thinkfold, cu siglele abonamentelor în zilele în care se plătesc.', 'The calendar in Thinkfold, with subscription logos on the days they are due.')} note={t('Luna, cu tot ce urmează.', 'The month, with everything coming up.')} />
        </Sec>

        <Torn seed={14} />
        <Sec id={at.link} wide title={<Marked text={t('_Legi_ notițele, iar harta se desenează', '_Link_ notes, and the map draws itself')} color="var(--marker)" seed={5} />} lead={<Rich>{t('Scrii `[[` și alegi o notiță. Legătura se vede din ambele părți, iar harta se desenează singură. O apropii ca pe o hartă de drumuri: de la dosare până la notițe.', 'Type `[[` and pick a note. The link shows on both sides and the map draws itself. Zoom it like a road map, from folders down to single notes.')}</Rich>}>
          <ZoomLevels />
          <div className="pair-shots"><Seen of="harta" alt={t('Harta văzută de departe: dosarele ca niște ținuturi, cu numele și numărul de notițe.', 'The map from afar: folders drawn as regions, with their names and note counts.')} note={t('De departe: dosarele.', 'From afar: the folders.')} /><Seen of="harta-aproape" alt={t('Harta apropiată: notițele din dosarul Gătit, cu numele lor și legăturile dintre ele.', 'The map up close: the notes in a cooking folder, with their names and the links between them.')} note={t('Te apropii: notițele din dosar.', 'Zoom in: the notes in a folder.')} /></div>
          <Ticks two list={t(['„Apare în” îți arată cine trimite la notița deschisă.', 'Redenumești o notiță, iar legăturile către ea se repară.', 'O legătură către ceva ce nu există încă face notița la primul click.', 'Un click pe un cerc de pe hartă deschide notița.'], ['“Mentioned in” shows what links to the open note.', 'Rename a note and the links to it are fixed.', 'A link to something that does not exist yet creates the note on the first click.', 'Click a circle on the map to open the note.'])} />
        </Sec>

        <Torn seed={17} />
        <Sec id={at.draw} title={<Marked text={t('_Desenezi_ ce nu încape în cuvinte', '_Draw_ what words cannot hold')} color="var(--sun)" seed={7} />} lead={t('O planșă e o foaie fără margini: forme, săgeți, desen liber, bilețele și imagini.', 'A board is a sheet with no edges: shapes, arrows, freehand drawing, sticky notes and images.')} aside={<Ticks list={t(['O pui într-o notiță și o vezi direct în text.', 'Pui o notiță pe planșă, ca pe un bilețel cu legătură.', 'Se păstrează în format Excalidraw, deci o deschizi și în alte programe.'], ['Put it inside a note and see it right in the text.', 'Place a note on a board as a sticky note that links to it.', 'It is saved in the Excalidraw format, so other programs can open it.'])} />}>
          <Seen of="plansa" alt={t('O planșă cu două curbe desenate: cât ții minte cu recapitulare și fără.', 'A board with two hand-drawn curves: how much you remember with and without review.')} note={t('O idee desenată, cu uneltele la îndemână.', 'A drawn idea, with the tools at hand.')} />
        </Sec>

        <Sec id={at.find} title={<Marked text={t('_Găsești_ la loc', '_Find_ it again')} color="var(--leaf)" seed={8} />} lead={<Rich>{t('Apeși `⌘K` sau `Ctrl K` și scrii orice cuvânt îți amintești. Caută în titluri și în text.', 'Press `⌘K` or `Ctrl K` and type any word you remember. It searches titles and text.')}</Rich>} aside={<Ticks list={t(['Dosare adevărate, unul în altul, dacă îți place ordinea. Muți o notiță, iar legăturile rămân bune.', 'Etichete ca `#călătorii`, scrise oriunde în notiță.', 'Notițele de care ai mereu nevoie rămân fixate sus.', 'Ce ai deschis ultima dată e la un click.'], ['Real folders, one inside another, if you like order. Move a note and its links still work.', 'Tags like `#travel`, typed anywhere in a note.', 'Pin the notes you always need to the top.', 'What you opened last is one click away.'])} />}>
          <Seen of="cautare" alt={t('Fereastra de căutare, cu rezultate din titluri și din conținut.', 'The search window, with results from titles and text.')} note={t('Căutarea, cu bucata de text în care apare cuvântul.', 'Search, showing the piece of text where the word appears.')} />
        </Sec>

        <section className="p-band" aria-labelledby={at.docs}>
          <div>
            <h2 className="mark" id={at.docs}>{t(<>Din documente, <Under color="var(--sun)" seed={6}>un wiki</Under></>, <>From documents, <Under color="var(--sun)" seed={6}>a wiki</Under></>)}</h2>
            <p>{t('Aduci PDF, Word, PowerPoint, HTML, Markdown, text sau CSV. Un asistent ales de tine face din ele pagini scurte, legate între ele, iar fiecare rulare se poate anula.', 'Add PDF, Word, PowerPoint, HTML, Markdown, text or CSV files. An assistant you choose turns them into short, linked pages, and you can undo any run.')}</p>
            <p><Link href="/documente" className="p-more">{t('Cum merge, pas cu pas', 'How it works, step by step')}</Link></p>
          </div>
          <DocsArt />
        </section>

        <Torn seed={27} />
        <Sec id={at.ask} title={<Marked text={t('_Întrebi_ și primești', '_Ask_ and get answers')} color="var(--link)" seed={6} />} lead={t('Asistentul tău AI vede notițele prin MCP, direct pe calculator. Îi ceri în cuvintele tale, iar el caută, scrie și leagă.', 'Your AI assistant reaches your notes over MCP, right on your computer. Ask in your own words and it searches, writes and links.')} aside={<><Ticks list={t(['Știe ce ai de făcut și poate bifa.', 'Ține minte ce îi spui despre tine, într-o notiță pe care o vezi și o schimbi.', 'Nu poate șterge definitiv nimic.'], ['It knows what you have to do and can tick things off.', 'It remembers what you tell it about yourself, in a note you can see and edit.', 'It cannot delete anything for good.'])} /><p><Link href="/asistenti" className="p-more">{t('Cu ce asistenți merge și ce poate face', 'Which assistants work and what they can do')}</Link></p></>}>
          <Chat />
        </Sec>

        <Torn seed={29} />
        <Sec id={at.print} title={<Marked text={t('_Tipărești_ sau trimiți mai departe', '_Print_ or pass it on')} color="var(--leaf)" seed={5} />} lead={t('Din meniul unei notițe alegi „Tipărește și exportă”. Scoți notița pe hârtie sau într-un fișier pe care îl deschide și cine nu are Thinkfold.', 'Choose “Print and export” in a note’s menu. Put the note on paper, or in a file that people without Thinkfold can open.')} aside={<Ticks list={t(
            ['`⌘P` sau `Ctrl P` tipărește notița fără meniurile aplicației. Pentru PDF alegi „Salvează ca PDF” în fereastra de tipărire.', 'Word (`.docx`), HTML într-un singur fișier cu imaginile în el, Markdown sau text simplu.', 'O planșă iese ca PDF, PNG, SVG sau fișier Excalidraw.', 'Un dosar întreg îl descarci ca arhivă `.zip`, în Word, HTML, Markdown sau text.', 'Din terminal, `thinkfold export "Plan de grădină" --to docx` face un fișier Word dintr-o notiță (merg și `html`, `md` și `txt`). PDF-ul se face doar din aplicație.'],
            ['`⌘P` or `Ctrl P` prints the note without the app’s menus. For a PDF, choose “Save as PDF” in the print window.', 'Word (`.docx`), a single HTML file with its images inside, Markdown or plain text.', 'A board comes out as PDF, PNG, SVG or an Excalidraw file.', 'Download a whole folder as a `.zip`, in Word, HTML, Markdown or plain text.', 'In a terminal, `thinkfold export "Garden plan" --to docx` turns a note into a Word file (`html`, `md` and `txt` work too). PDFs are made only in the app.'],
          )} />}>
          <ExportArt />
        </Sec>

        <Torn seed={28} />
        <Sec id={at.bring} wide title={<Marked text={t('_Aduci,_ iei, ștergi', '_Import,_ export, delete')} color="var(--sun)" seed={10} />} lead={t(<>Pașii, unul câte unul, sunt în <Link href="/ajutor#import">Ajutor</Link>.</>, <>The steps, one by one, are in <Link href="/ajutor#import">Help</Link>.</>)}>
          <Cards min={240} list={[
            { name: t('Import', 'Import'), tint: 'blue', text: <p>{t(<>Fișiere <code>.md</code> și <code>.excalidraw</code>, imagini, un folder întreg, o arhivă <code>.zip</code>, exportul din Notion, ChatGPT sau Claude. Ce ai deja nu se schimbă.</>, <><code>.md</code> and <code>.excalidraw</code> files, images, a whole folder, a <code>.zip</code> archive, exports from Notion, ChatGPT or Claude. What you already have stays as it is.</>)}</p> },
            { name: t('Export', 'Export'), tint: 'yellow', text: <p>{t(<>Fișierele sunt deja la tine, în <code>~/Thinkfold</code>. Dacă le vrei la un loc, <code>thinkfold export</code> le pune într-o arhivă <code>.zip</code>.</>, <>The files are already yours, in <code>~/Thinkfold</code>. If you want them in one piece, <code>thinkfold export</code> puts them in a <code>.zip</code> archive.</>)}</p> },
            { name: t('Gunoi', 'Trash'), tint: 'green', text: <p>{t('Ce ștergi din greșeală se poate pune la loc.', 'What you delete by mistake can be put back.')}</p> },
            { name: t('Terminal', 'Terminal'), tint: 'violet', text: <p>{t(<>Aceleași lucruri, prin comanda <code>thinkfold</code>: cauți, adaugi, bifezi.</>, <>The same things through the <code>thinkfold</code> command: search, add, tick off.</>)}</p> },
          ]} />
        </Sec>

        {(has('intunecat') || has('telefon')) && (
          <>
            <Torn seed={32} />
            <Sec id={at.look} title={<Marked text={t('_Potrivești_ după tine', '_Set it up_ your way')} color="var(--marker)" seed={11} />} lead={t('Pe calculator și pe telefon, aceleași notițe.', 'The same notes on your computer and your phone.')} aside={<Ticks list={t(['Alegi Deschis, Întunecat sau la fel ca sistemul.', 'Pe telefon, meniul stă jos, la îndemâna degetului mare.', 'Cum îl deschizi de pe telefon scrie la [Telefon](/telefon).'], ['Choose Light, Dark or match your system.', 'On a phone, the menu sits at the bottom, within reach of your thumb.', 'How to open it on your phone is on the [Phone](/telefon) page.'])} />}>
              <div className="p-shots">
                <Seen of="intunecat" alt={t('Thinkfold în modul întunecat.', 'Thinkfold in dark mode.')} note={t('Modul întunecat.', 'Dark mode.')} />
                <Seen of="telefon" alt={t('Thinkfold în browserul unui telefon.', 'Thinkfold in a phone’s browser.')} note={t('Pe telefon.', 'On a phone.')} />
              </div>
            </Sec>
          </>
        )}
        <Torn seed={35} />
        <Sec id={at.missing} title={t(<>Ce <Under color="var(--red)" seed={12}>nu</Under> are încă</>, <>What it does <Under color="var(--red)" seed={12}>not</Under> have yet</>)}>
          <p className="p-note">{t(<>Lucru în echipă, sincronizare între calculatoare, aplicație separată pentru telefon și extensii. Lista întreagă și motivele sunt la <Link href="/despre#ce-nu-exista-azi">Despre</Link>. Dacă ai nevoie de ele acum, vezi <Link href="/comparatie">comparația</Link>.</>, <>Team work, sync between computers, a separate phone app and plugins. The full list and the reasons are on the <Link href="/despre#ce-nu-exista-azi">About</Link> page. If you need them now, see the <Link href="/comparatie">comparison</Link>.</>)}</p>
        </Sec>
      </div>
      <Closing title={t('Încearcă-l _pe notițele tale._', 'Try it _on your own notes._')} />
    </Site>
  )
}
