import { Link, t } from '../lang'
import { Torn, Under } from '../../ink'
import { BringArt, ChooseArt, DocsArt, ReadArt } from '../art-produs'
import { Closing, Intro, Site } from '../chrome'
import { Command } from '../copy'
import { Ld, organization, trail, webpage } from '../ld'
import { Screen, Sec, Table, Terminal, YesNo } from '../piese'
import { Shot, has } from '../shot'
import { Code, Start } from '../start'
import { SOURCES } from '../../history/sources'

const WHO = (): [string, string, string][] => t<[string, string, string][]>([
  ['Claude, prin Claude Code', 'La Anthropic, prin contul tău.', 'Consumă din abonamentul tău.'],
  ['Codex', 'La OpenAI, prin contul tău.', 'Consumă din abonamentul tău.'],
  ['Un model local, prin Ollama', 'Nicăieri. Rămâne pe calculator.', 'Nimic din abonamente.'],
], [
  ['Claude, through Claude Code', 'To Anthropic, through your account.', 'Counts against your subscription.'],
  ['Codex', 'To OpenAI, through your account.', 'Counts against your subscription.'],
  ['A local model, through Ollama', 'Nowhere. It stays on your computer.', 'Nothing from any subscription.'],
])

export default function Documents() {
  const karpathy = SOURCES.karpathy
  const steps = t('pasi', 'steps')
  return (
    <Site here="/documente" close={false}>
      <Ld of={[organization(), webpage('/documente'), trail('/documente')]} />
      <Intro title={t('Din documente, _un wiki_', 'From documents, _a wiki_')} seed={9} art={<DocsArt />} text={t('Pui PDF-urile, fișierele Word și prezentările, iar un asistent ales de tine face din ele pagini scurte, legate între ele. Textul se citește pe calculatorul tău, și vezi înainte unde mai ajunge.', 'Add your PDFs, Word files and slide decks, and an assistant you choose turns them into short, linked pages. The text is read on your computer, and you see beforehand where else it goes.')}>
        <div className="doors"><a href={`#${steps}`} className="btn ink">{t('Vezi cum merge', 'See how it works')}</a><Code /></div>
      </Intro>
      <div className="paper">
        <Sec id={steps} wide title={t(<>Trei <Under color="var(--sun)" seed={4}>pași</Under></>, <>Three <Under color="var(--sun)" seed={4}>steps</Under></>)} lead={t('Totul pornește din aplicație, de la „Surse”.', 'It all starts in the app, under “Sources”.')}>
          <ol className="p-strip">
            <li><BringArt /><b>{t('1. Aduci fișierele', '1. Add the files')}</b><span>{t('Alegi fișiere sau un folder întreg.', 'Pick files or a whole folder.')}</span></li>
            <li><ChooseArt /><b>{t('2. Alegi cine scrie', '2. Choose who writes')}</b><span>{t('Dintre asistenții găsiți pe calculator. Poți adăuga indicații.', 'One of the assistants found on your computer. You can add instructions.')}</span></li>
            <li><ReadArt /><b>{t('3. Citești paginile', '3. Read the pages')}</b><span>{t('Dacă nu îți plac, anulezi toată rularea cu un buton.', 'If you do not like them, one button undoes the whole run.')}</span></li>
          </ol>
          {has('surse') && <Shot zoom of="surse" alt={t('Pagina „Surse” din Thinkfold, cu documentele aduse.', 'The “Sources” page in Thinkfold, with the added documents.')} note={t('Surse, în aplicație.', 'Sources, in the app.')} />}
        </Sec>

        <Torn seed={11} />
        <Sec id={t('ce-fisiere', 'file-types')} title={t(<>Ce fișiere <Under color="var(--leaf)" seed={5}>merg?</Under></>, <>Which files <Under color="var(--leaf)" seed={5}>work?</Under></>)} lead={t('PDF, Word (.docx), PowerPoint (.pptx), HTML, Markdown, text și CSV.', 'PDF, Word (.docx), PowerPoint (.pptx), HTML, Markdown, plain text and CSV.')}>
          <p>{t(<>Textul se citește pe calculator. Originalul se păstrează alături, în <code>Surse/Originale/</code>, iar textul devine o sursă pe care o cauți ca pe orice notiță, în <code>Surse/</code>.</>, <>The text is read on your computer. The original is kept in <code>Surse/Originale/</code>, and the text becomes a source in <code>Surse/</code> (sources) that you search like any note.</>)}</p>
          <p className="p-note">{t('Un PDF scanat, care are doar imagini, nu se poate citi. Treci-l întâi printr-un program de recunoaștere a textului (OCR). Un PDF cu parolă se salvează întâi fără parolă.', 'A scanned PDF with only images cannot be read. Run it through text recognition (OCR) first. A password-protected PDF has to be saved without the password first.')}</p>
          <p>{t(<>Un tabel Excel se salvează ca CSV, iar un <code>.doc</code> vechi ca <code>.docx</code> sau PDF. Un document poate avea cel mult 100 MB.</>, <>Save an Excel sheet as CSV, and an old <code>.doc</code> file as <code>.docx</code> or PDF. A document can be at most 100 MB.</>)}</p>
        </Sec>

        <Torn seed={14} />
        <Sec id={t('cine-face', 'who-writes')} wide title={t(<>Cine face wiki-ul și <Under color="var(--marker)" seed={6}>unde ajunge textul?</Under></>, <>Who builds the wiki and <Under color="var(--marker)" seed={6}>where does the text go?</Under></>)} lead={t('Înainte să pornești, Thinkfold îți arată câte cuvinte și câte cereri sunt și unde ajunge textul. Abia apoi spui da.', 'Before you start, Thinkfold shows how many words and requests there are and where the text goes. Then you say yes.')}>
          <Table label={t('Cine poate face wiki-ul', 'Who can build the wiki')} head={t(['Cine', 'Unde ajunge textul', 'Ce consumă'], ['Who', 'Where the text goes', 'What it uses up'])} rows={WHO()} />
          <p>{t('Alegi doar dintre cei găsiți pe calculatorul tău.', 'You can only choose among those found on your computer.')}</p>
        </Sec>

        <Torn seed={17} />
        <Sec id={t('ce-primesti', 'what-you-get')} title={t(<>Ce <Under color="var(--sun)" seed={8}>primești?</Under></>, <>What do you <Under color="var(--sun)" seed={8}>get?</Under></>)} lead={t('Pagini în dosarul Wiki: scurte, câte una pe subiect, legate între ele, cu sursele la final.', 'Pages in the Wiki folder: short, one per subject, linked to each other, with sources at the end.')} aside={<p>{t('O pagină care există deja e completată. Notițele tale cu același nume nu sunt atinse.', 'A page that already exists gets added to. Your own notes with the same name are left untouched.')}</p>}>
          <Screen plain title={t('Wiki / Somn.md (un exemplu)', 'Wiki / Sleep.md (an example)')}>
            <div className="p-wiki">
              <h3>{t('Somn', 'Sleep')}</h3>
              <p>{t('Somnul e perioada în care creierul așază ce a învățat ziua (p. 3).', 'Sleep is when the brain settles what it learned during the day (p. 3).')}</p>
              <ul><li>{t(<>Ține de <u>[[Memorie]]</u> și de <u>[[Atenție]]</u>.</>, <>Related to <u>[[Memory]]</u> and <u>[[Focus]]</u>.</>)}</li><li>{t('Recapitularea de a doua zi ajută mai mult decât cea de seara.', 'Reviewing the next day helps more than reviewing that evening.')}</li></ul>
              <h4>{t('Surse', 'Sources')}</h4>
              <ul><li><u>{t('[[curs-neurostiinte]]', '[[neuroscience-course]]')}</u></li></ul>
            </div>
          </Screen>
          <h3 className="p-h3" id={t('anulare', 'undo')}>{t('Cum anulezi?', 'How do you undo?')}</h3>
          <p>{t('Un buton pune paginile cum erau înaintea rulării. Ce ai schimbat tu între timp rămâne.', 'One button puts the pages back the way they were before the run. What you changed since then stays.')}</p>
        </Sec>

        <Torn seed={20} />
        <Sec id={t('ce-poate', 'what-it-can-do')} wide title={t(<>Ce poate asistentul <Under color="var(--red)" seed={7}>și ce nu</Under></>, <>What the assistant can <Under color="var(--red)" seed={7}>and cannot do</Under></>)} lead={t('Un document poate ascunde instrucțiuni. De aceea, cel care îl citește nu are cu ce să facă rău.', 'A document can hide instructions. So whoever reads it has nothing to do harm with.')}>
          <YesNo yes={t<[string, string[]]>(['Primește', ['Doar textul documentelor, plus din wiki ce e nevoie ca să nu dubleze pagini.', 'Indicațiile tale, dacă scrii.', 'Trimite înapoi doar pagini, iar Thinkfold le scrie.']], ['It gets', ['Only the text of the documents, plus what it needs from the wiki to avoid duplicate pages.', 'Your instructions, if you write any.', 'It only sends pages back, and Thinkfold writes them.']])} no={t<[string, string[]]>(['Nu primește', ['Unelte.', 'Alte fișiere de pe calculator.', 'Posibilitatea să ruleze comenzi.']], ['It does not get', ['Tools.', 'Other files on your computer.', 'The ability to run commands.']])} />
          <p>{t('Paginile pot totuși conține greșeli. Citește-le, mai ales cifrele și numele, și compară cu sursa.', 'The pages can still contain mistakes. Read them, especially numbers and names, and check them against the source.')}</p>
        </Sec>

        <Torn seed={23} />
        <Sec id="terminal" wide title={t(<>Din terminal sau <Under color="var(--leaf)" seed={9}>din conversație</Under></>, <>From the terminal or <Under color="var(--leaf)" seed={9}>from a chat</Under></>)} lead={t('Aceleași lucruri, fără fereastră.', 'The same things, without a window.')}>
          <Terminal list={[['thinkfold sources add contract.pdf', t('Aduce un document printre surse.', 'Adds a document to your sources.')], ['thinkfold wiki --new --with claude', t('Face pagini din toate sursele noi, cu Claude.', 'Makes pages from all new sources, with Claude.')], ['thinkfold wiki undo', t('Anulează ultima rulare.', 'Undoes the last run.')]]} />
          <h3 className="p-h3" id={t('din-conversatie', 'from-a-chat')}>{t('Orice asistent conectat poate face la fel', 'Any connected assistant can do the same')}</h3>
          <p>{t(<>Cursor, OpenCode, Gemini CLI și ceilalți <Link href="/asistenti">conectați prin MCP</Link> pot face pagini de wiki dintr-o conversație. Îi spui:</>, <>Cursor, OpenCode, Gemini CLI and others <Link href="/asistenti">connected over MCP</Link> can make wiki pages from a chat. Tell it:</>)}</p>
          <Command text={t('Fă pagini de wiki din sursele noi', 'Make wiki pages from the new sources')} />
          <p className="p-note">{t(<>Paginile scrise așa nu formează o rulare, deci nu au „Anulează”. Ce a schimbat asistentul vezi cu <code>thinkfold journal</code>.</>, <>Pages written this way are not a run, so they have no “Undo”. See what the assistant changed with <code>thinkfold journal</code>.</>)}</p>
        </Sec>

        <Torn seed={26} />
        <Sec id={t('ideea', 'the-idea')} title={t(<>De unde <Under color="var(--marker)" seed={4}>vine ideea?</Under></>, <>Where does the <Under color="var(--marker)" seed={4}>idea come from?</Under></>)}>
          <p>{t('Ideea de „LLM wiki”, un wiki personal pe care un asistent îl scrie și îl ține la zi, a fost publicată de Andrej Karpathy:', 'The “LLM wiki” idea, a personal wiki that an assistant writes and keeps up to date, was published by Andrej Karpathy:')} <a href={karpathy.url} target="_blank" rel="noreferrer">{karpathy.title}</a>, {karpathy.where}.</p>
          <p><Link href="/second-brain" className="p-more">{t('Istoria celui de-al doilea creier', 'The history of the second brain')}</Link></p>
        </Sec>
      </div>
      <Closing title={t('Începe cu _un document._', 'Start with _one document._')}><p>{t('Instalezi Thinkfold, deschizi „Surse” și alegi un fișier pe care îl cunoști, ca să poți judeca paginile.', 'Install Thinkfold, open “Sources” and pick a file you know well, so you can judge the pages.')}</p><p className="doors"><Start /><Code /></p></Closing>
    </Site>
  )
}
