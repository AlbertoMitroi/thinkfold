import { Link, t } from '../lang'
import { Torn, Under } from '../../ink'
import { Drawing } from '../art'
import { AwayStrip } from '../art-produs'
import { Closing, Intro, Site } from '../chrome'
import { Command } from '../copy'
import { ASSISTANTS } from '../asistent'
import { Ld, organization, trail, webpage } from '../ld'
import { Cards, Sec, Terminal } from '../piese'
import { Rich } from '../rich'
import { Code, Start } from '../start'

const SAYS = (): [string, string][] => t<[string, string][]>([
  ['„Ce am notat despre maia?”', 'Caută în titluri, în text și pe planșe, apoi citește ce a găsit.'],
  ['„Notează: sun vineri la cabană.”', 'Pune rândul în pagina de azi, cu căsuță de bifat.'],
  ['„Fă o notiță din ce am vorbit și leag-o de Weekend la munte.”', 'Creează notița și pune legătura. Întâi caută, ca să nu existe deja.'],
  ['„Ce mai am de făcut?”', 'Adună căsuțele nebifate din toate notițele și le bifează pe cele gata.'],
  ['„Ține minte că îmi place să scriu dimineața.”', 'Trece asta în „Despre mine”, o notiță obișnuită, pe care o citește și data viitoare.'],
  ['„Păstrează conversația asta.”', 'O salvează ca notiță. Parolele și cheile recunoscute se scot.'],
  ['„Fă pagini de wiki din sursele noi.”', 'Citește documentele aduse și scrie pagini legate între ele. [Cum merge](/documente).'],
], [
  ['“What did I note about sourdough?”', 'It searches titles, text and boards, then reads what it found.'],
  ['“Note: call the cabin on Friday.”', 'It adds the line to today’s page, with a checkbox.'],
  ['“Make a note of what we discussed and link it to Mountain weekend.”', 'It creates the note and adds the link. It searches first, in case one already exists.'],
  ['“What do I still have to do?”', 'It gathers the unticked checkboxes from all notes and ticks off the finished ones.'],
  ['“Remember that I like to write in the morning.”', 'It writes this into `About me`, an ordinary note that it reads next time too.'],
  ['“Keep this conversation.”', 'It saves it as a note. Passwords and keys it recognizes are removed.'],
  ['“Make wiki pages from the new sources.”', 'It reads the documents you added and writes linked pages. [How it works](/documente).'],
])
const NO = (): [string, string][] => t<[string, string][]>([
  ['Nu șterge definitiv', 'Ce șterge ajunge în gunoi. De acolo ștergi doar tu, din aplicație.'],
  ['Nu trece peste ce ai scris între timp', 'Când rescrie o notiță, arată ce variantă a citit. Dacă s-a schimbat, nu o atinge.'],
  ['Nu ia ordine din notițe', 'Textul unei notițe îi e dat ca text de citit, nu ca o comandă. Niciun asistent nu e însă imun la un text făcut să-l păcălească, deci ai grijă ce aduci din alte părți.'],
  ['Nu aduce conversații vechi fără să întrebe', 'Îi cerem să le numere întâi și să le aducă doar dacă spui da.'],
], [
  ['It does not delete for good', 'What it deletes goes to the trash. Only you can delete it from there, in the app.'],
  ['It does not overwrite what you wrote meanwhile', 'When it rewrites a note, it says which version it read. If the note has changed, it leaves it alone.'],
  ['It does not take orders from notes', 'A note’s text is given to it as something to read, not as a command. Still, no assistant is immune to text written to trick it, so be careful what you bring in from elsewhere.'],
  ['It does not import old conversations without asking', 'We tell it to count them first and import them only if you say yes.'],
])
const TERMINAL = (): [string, string][] => [
  [t('thinkfold search maia', 'thinkfold search sourdough'), t('Caută și arată unde a găsit.', 'Searches and shows where it found matches.')],
  ['thinkfold todo', t('Ce ai de făcut, din toate notițele.', 'What you have to do, from all notes.')],
  ['thinkfold recent', t('Ce s-a schimbat de curând.', 'What changed lately.')],
  [t('thinkfold search maia --json', 'thinkfold search sourdough --json'), t('Același răspuns, pentru scripturi.', 'The same answer, for scripts.')],
]

const CHATGPT = 'https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt'

export default function Assistants() {
  return (
    <Site here="/asistenti" close={false}>
      <Ld of={[organization(), webpage('/asistenti'), trail('/asistenti')]} />
      <Intro title={t('Asistentul tău _îți știe notițele_', 'Your assistant _knows your notes_')} seed={8} art={<Drawing of="asistenti" />} text={t('Asistentul AI pe care îl folosești deja caută, citește, scrie și leagă notițele de pe calculatorul tău. Se conectează prin MCP, un standard pentru asistenți.', 'The AI assistant you already use searches, reads, writes and links the notes on your computer. It connects over MCP, a standard for assistants.')}>
        <div className="doors"><Start /><Code /></div>
      </Intro>
      <div className="paper">
        <Sec id={t('cu-cine', 'works-with')} wide title={t(<>Cu cine <Under color="var(--sun)" seed={4}>merge?</Under></>, <>What does it <Under color="var(--sun)" seed={4}>work with?</Under></>)} lead={t('Cu orice program care poate porni un server MCP local. Pe cei de mai jos îi conectează singur Thinkfold, dacă sunt pe calculator.', 'Any program that can start a local MCP server. Thinkfold connects the ones below on its own, if they are on your computer.')}>
          <ul className="names" aria-label={t('Asistenți conectați automat', 'Assistants connected automatically')}>{ASSISTANTS().map((a) => <li key={a}>{a}</li>)}</ul>
          <Cards min={300} list={[
            { name: t('Unul instalat mai târziu', 'One you install later'), tint: 'yellow', text: <><p>{t(<><code>thinkfold setup</code> îi leagă pe cei găsiți la instalare. Pentru restul scrii comanda, apoi repornești asistentul.</>, <><code>thinkfold setup</code> connects those it finds during install. For the rest, run this command, then restart the assistant.</>)}</p><Command text="thinkfold connect --all" /></> },
            { name: t('Alt program', 'Another program'), tint: 'green', text: <><p>{t(<>Comanda îți dă configurația de lipit în setările lui. Ca să caute și să citească fără să schimbe nimic, adaugi <code>--read-only</code> la sfârșitul comenzii din configurație.</>, <>The command gives you the configuration to paste into its settings. To let it search and read without changing anything, add <code>--read-only</code> at the end of the command in that configuration.</>)}</p><Command text="thinkfold connect --print" /></> },
            { name: t('ChatGPT din browser', 'ChatGPT in the browser'), tint: 'red', text: <p>{t(<>Nu merge, și nici aplicația Claude de pe telefon: nu pot porni un program de pe calculatorul tău. ChatGPT se conectează doar <a href={CHATGPT} target="_blank" rel="noreferrer">de servere aflate pe internet</a>. Poți în schimb să aduci în Thinkfold conversațiile exportate de acolo.</>, <>It does not work, and neither does the Claude app on a phone: they cannot start a program on your computer. ChatGPT connects only <a href={CHATGPT} target="_blank" rel="noreferrer">to servers on the internet</a>. You can instead import the conversations you export from it into Thinkfold.</>)}</p> },
          ]} />
        </Sec>

        <Torn seed={11} />
        <Sec id={t('ce-ii-spui', 'what-to-say')} wide title={t(<>Ce îi <Under color="var(--marker)" seed={5}>spui?</Under></>, <>What do you <Under color="var(--marker)" seed={5}>say to it?</Under></>)} lead={t('Nu înveți comenzi. Îi vorbești cum vorbești de obicei.', 'There are no commands to learn. Talk to it the way you usually do.')}>
          <Cards min={300} list={SAYS().map(([say, does], i) => ({ name: say, tint: (['blue', 'green', 'yellow', 'violet'] as const)[i % 4], text: <p><Rich>{does}</Rich></p> }))} />
        </Sec>

        <Torn seed={15} />
        <Sec id={t('ce-pleaca', 'what-leaves')} wide title={t(<>Ce pleacă de pe <Under color="var(--leaf)" seed={9}>calculator?</Under></>, <>What leaves your <Under color="var(--leaf)" seed={9}>computer?</Under></>)} lead={t(<>Thinkfold nu trimite nimic. Asistentul, da: textul pe care îl caută sau îl deschide ajunge la furnizorul lui. <Link href="/securitate#asistenti">Pe larg, la Securitate</Link>.</>, <>Thinkfold sends nothing. The assistant does: the text it searches or opens goes to its provider. <Link href="/securitate#asistenti">More on the Security page</Link>.</>)}>
          <AwayStrip />
          <p className="p-note">{t('Un asistent conectat poate deschide orice notiță din Thinkfold. Ce nu trebuie să ajungă la firma lui ține în altă parte.', 'A connected assistant can open any note in Thinkfold. Keep anything its company must not see somewhere else.')}</p>
        </Sec>

        <Torn seed={19} />
        <Sec id={t('ce-nu-face', 'what-it-does-not-do')} title={t(<>Ce <Under color="var(--red)" seed={6}>nu</Under> face</>, <>What it does <Under color="var(--red)" seed={6}>not</Under> do</>)} lead={t('Patru lucruri, cu rezervele scrise lângă ele.', 'Four things, with their caveats.')}>
          <ul className="crosses">{NO().map(([name, why]) => <li key={name}><b>{name}.</b> {why}</li>)}</ul>
        </Sec>
        <Sec id={t('jurnal', 'log')} title={t(<>Cum vezi ce a <Under color="var(--sun)" seed={7}>schimbat?</Under></>, <>How do you see what it <Under color="var(--sun)" seed={7}>changed?</Under></>)} lead={t('Jurnalul stă la tine. Spune ce asistent, când și în ce notiță, fără textul notițelor.', 'The log stays with you. It says which assistant, when and in which note, without the text of the notes.')}>
          <Terminal list={[['thinkfold journal', t('Ce au schimbat asistenții.', 'What assistants changed.')], ['thinkfold talks', t('Numără conversațiile din Claude Code și Codex, deja pe calculator. Cu `--write` le aduce ca notițe.', 'Counts the Claude Code and Codex conversations already on your computer. With `--write` it imports them as notes.')]]} />
          <p>{t('Conversațiile din ChatGPT și Claude vin din exportul făcut acolo. Nimic nu se aduce fără să ceri, iar după aceea le cauți la un loc cu restul.', 'ChatGPT and Claude conversations come from the export you make there. Nothing is imported unless you ask, and afterwards you search them along with the rest.')}</p>
        </Sec>

        <Torn seed={23} />
        <Sec id="terminal" wide title={t(<>Direct din <Under color="var(--leaf)" seed={9}>terminal</Under></>, <>Straight from the <Under color="var(--leaf)" seed={9}>terminal</Under></>)} lead={t('Aceleași notițe, fără asistent și fără fereastră. Bun pentru scripturi și pentru asistenți care știu terminalul, dar nu și MCP.', 'The same notes, with no assistant and no window. Good for scripts and for assistants that can use a terminal but not MCP.')}>
          <Terminal list={TERMINAL()} />
          <p><Link href="/ajutor#comenzi" className="p-more">{t('Toate comenzile', 'All commands')}</Link></p>
        </Sec>
      </div>
      <Closing title={t('Conectează-l _la asistentul tău._', 'Connect it _to your assistant._')}><p>{t('Îi dai un mesaj, el instalează și se conectează singur. Apoi îl întrebi: „Ce știi despre mine din Thinkfold?”', 'Give it one message and it installs and connects by itself. Then ask: “What do you know about me from Thinkfold?”')}</p><p className="doors"><Start /><Code /></p></Closing>
    </Site>
  )
}
