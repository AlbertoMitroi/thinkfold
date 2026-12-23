import { Link, id, t } from '../lang'
import { Torn, Under } from '../../ink'
import { LICENSE, REPO } from '../../public'
import { Drawing } from '../art'
import { Closing, Intro, Site } from '../chrome'
import { Command } from '../copy'
import { Ld, organization, trail, webpage } from '../ld'
import { Cards, Path, Screen, Sec, Table } from '../piese'
import { Rich } from '../rich'
import { Code, Start } from '../start'

const ASKED = (): [string, string][] => t<[string, string][]>([
  ['Avem voie să-l folosim?', `Da. Licența ${LICENSE} permite folosirea comercială, modificarea și distribuirea în firmă, fără plată și fără să ne anunțați. [Pe înțeles](/licenta).`],
  ['Cere drepturi de administrator?', 'Nu. Se instalează în contul utilizatorului. Node.js 22 sau mai nou trebuie să fie deja pe calculator.'],
  ['Unde stau datele?', 'Într-un folder de pe calculatorul angajatului, ca fișiere Markdown și Excalidraw. Le prind copiile de siguranță și uneltele pe care le aveți deja.'],
  ['Ce trimite în afară?', 'Singur, nimic: nu numără ce faceți și nu trimite rapoarte de erori. Instalarea și `thinkfold update` descarcă pachetul prin npm. Asistenții, wiki-ul și telefonul trimit date doar dacă le porniți.'],
  ['Merge fără internet?', 'Da. Se și instalează fără: pachetul e un singur fișier, cu toate bibliotecile în el, pe care îl puteți împărți voi.'],
  ['Trebuie un server?', 'Nu. Fiecare calculator e de sine stătător. Aplicația răspunde doar pe acel calculator, la `127.0.0.1:4310`, și doar cui are cheia ei locală.'],
  ['Cine a schimbat o notiță?', '`thinkfold journal` arată ce a schimbat fiecare asistent AI și când, fără textul notițelor.'],
  ['Documentele ajung la un furnizor?', 'Da, în două cazuri: când omul cere un wiki cu Claude sau Codex și când un asistent conectat le citește. Textul ajunge atunci la firma asistentului, prin contul omului. Un wiki făcut cu Ollama rămâne pe calculator. [Din documente, un wiki](/documente).'],
], [
  ['Are we allowed to use it?', `Yes. The ${LICENSE} license allows commercial use, changes and distribution inside the company, free of charge and without telling us. [In plain words](/licenta).`],
  ['Does it need admin rights?', 'No. It installs into the user’s account. Node.js 22 or later has to be on the computer already.'],
  ['Where is the data?', 'In a folder on the employee’s computer, as Markdown and Excalidraw files. The backups and tools you already have pick them up.'],
  ['What does it send out?', 'Nothing on its own: no usage tracking and no error reports. Installing and `thinkfold update` download the package through npm. Assistants, the wiki and the phone send data only if you turn them on.'],
  ['Does it work offline?', 'Yes. It installs offline too: the package is a single file with every library inside, which you can hand out yourselves.'],
  ['Does it need a server?', 'No. Each computer stands on its own. The app answers only on that computer, at `127.0.0.1:4310`, and only to whoever has its local key.'],
  ['Who changed a note?', '`thinkfold journal` shows what each AI assistant changed and when, without the text of the notes.'],
  ['Do documents reach a provider?', 'Only if the person asks Claude or Codex to build a wiki from them: the text goes to Anthropic or OpenAI, through the person’s own account. With Ollama it stays on the computer. [Documents into a wiki](/documente).'],
])
const POLICY = (): [string, string, string][] => t<[string, string, string][]>([
  ['vault', 'Folderul notițelor, același pentru toți. `~` e contul omului.', 'o cale'],
  ['phone', '`false` oprește accesul de pe telefon.', '`true`, `false`'],
  ['conversations', '`false` oprește importul conversațiilor din Claude Code și Codex.', '`true`, `false`'],
  ['mcp', '`full` lasă asistenții să scrie, `read` doar să citească, `off` îi oprește.', '`full`, `read`, `off`'],
  ['engines', 'Cui i se pot da documente pentru wiki. Lista goală: nimănui.', '`claude`, `codex`, `ollama`'],
  ['updates', '`false` oprește `thinkfold update`, ca versiunea să o alegeți voi.', '`true`, `false`'],
], [
  ['vault', 'The notes folder, the same for everyone. `~` is the person’s home folder.', 'a path'],
  ['phone', '`false` turns off access from the phone.', '`true`, `false`'],
  ['conversations', '`false` turns off importing conversations from Claude Code and Codex.', '`true`, `false`'],
  ['mcp', '`full` lets assistants write, `read` lets them only read, `off` stops them.', '`full`, `read`, `off`'],
  ['engines', 'Who may be given documents for the wiki. An empty list: nobody.', '`claude`, `codex`, `ollama`'],
  ['updates', '`false` turns off `thinkfold update`, so you choose the version.', '`true`, `false`'],
])
const PLACES: [string, string][] = [
  ['macOS', '/Library/Application Support/Thinkfold/policy.json'],
  ['Windows', 'C:\\ProgramData\\Thinkfold\\policy.json'],
  ['Linux', '/etc/thinkfold/policy.json'],
]
const EXAMPLE = `{
  "vault": "~/Documents/Thinkfold",
  "phone": false,
  "conversations": false,
  "mcp": "read",
  "engines": ["ollama"],
  "updates": false
}`
const NOT = (): [string, string][] => t<[string, string][]>([
  ['Certificări', 'Nu avem SOC 2, ISO 27001 sau alt audit făcut de cineva din afară. Aveți codul.'],
  ['Contract de suport', 'Întrebările se pun pe GitHub, fără un timp de răspuns promis.'],
  ['Criptarea fișierelor', 'Pe disc sunt fișiere obișnuite. Porniți FileVault, BitLocker sau ce folosiți pentru discuri.'],
  ['Administrare centrală', 'Nu există o consolă, conturi de firmă sau login unic. Fișierul de politici îl împărțiți cu uneltele voastre.'],
  ['Lucru în echipă', 'Notițele sunt ale unui singur om, pe calculatorul lui.'],
], [
  ['Certifications', 'We have no SOC 2, ISO 27001 or any other outside audit. You have the code.'],
  ['A support contract', 'Questions go to GitHub, with no promised response time.'],
  ['File encryption', 'On disk they are plain files. Turn on FileVault, BitLocker or whatever you use for disks.'],
  ['Central administration', 'There is no console, no company accounts and no single sign-on. You hand out the policy file with your own tools.'],
  ['Teamwork', 'The notes belong to one person, on that person’s computer.'],
])

export default function Companies() {
  return (
    <Site here="/firme" close={false}>
      <Ld of={[organization(), webpage('/firme'), trail('/firme')]} />
      <Intro title={t('Merge și _la serviciu_', 'Ready _for work, too_')} seed={7} art={<Drawing of="firme" />} text={t('Da. Open source, fără telemetrie și fără server de administrat. Ce e voie și ce nu stabiliți voi, printr-un singur fișier.', 'Yes. Open source, no telemetry and no server to run. You decide what is allowed, with a single file.')}>
        <div className="doors"><a href={`#${id('politici')}`} className="btn ink">{t('Regulile pentru IT', 'The rules for IT')}</a><Code /></div>
      </Intro>
      <div className="paper">
        <Sec id={t('ce-intreaba-it-ul', 'what-it-asks')} wide title={t(<>Ce întreabă <Under color="var(--sun)" seed={4}>IT-ul</Under></>, <>What <Under color="var(--sun)" seed={4}>IT</Under> asks</>)} lead={t('Răspunsurile scurte, în ordinea în care vin de obicei.', 'Short answers, in the order the questions usually come.')}>
          <dl className="p-qa">{ASKED().map(([q, a]) => <div key={q}><dt>{q}</dt><dd><Rich>{a}</Rich></dd></div>)}</dl>
        </Sec>

        <Torn seed={12} />
        <Sec id={id('politici')} wide title={t(<>Un fișier cu <Under color="var(--marker)" seed={5}>reguli</Under></>, <>One file of <Under color="var(--marker)" seed={5}>rules</Under></>)} lead={t(<>Puneți pe calculator un fișier <code>policy.json</code>. Regulile din el câștigă în fața alegerilor omului: în aplicație, în terminal și când scrie un asistent.</>, <>Put a <code>policy.json</code> file on the computer. Its rules win over the person’s own choices: in the app, in the terminal and when an assistant writes.</>)}>
          <Table label={t('Regulile din policy.json', 'The rules in policy.json')} head={t(['Regula', 'Ce face', 'Valori'], ['Rule', 'What it does', 'Values'])} rows={POLICY().map(([key, does, values]) => [<code key="k">{key}</code>, <Rich key="d">{does}</Rich>, <Rich key="v">{values}</Rich>])} />
        </Sec>
        <Sec id={t('exemplu', 'example')} title={t(<>Un exemplu <Under color="var(--leaf)" seed={6}>strict</Under></>, <>A strict <Under color="var(--leaf)" seed={6}>example</Under></>)} lead={t('Telefon oprit, asistenții doar citesc, documentele merg numai la un model local.', 'Phone off, assistants can only read, documents go only to a local model.')}>
          <Screen title="policy.json">{EXAMPLE}</Screen>
          <h3 className="p-h3">{t('Unde îl puneți?', 'Where does it go?')}</h3>
          <Table label={t('Locul fișierului pe fiecare sistem', 'Where the file goes on each system')} head={t(['Sistem', 'Loc'], ['System', 'Location'])} rows={PLACES.map(([os, at]) => [os, <Path key="p" of={at} />])} />
          <ul className="ticks">
            <li>{t('O regulă scrisă greșit oprește aplicația, cu un mesaj clar. Nu e trecută cu vederea.', 'A mistyped rule stops the app, with a clear message. It is not ignored.')}</li>
            <li>{t('Pe Windows, lăsați doar administratorii să scrie în acel folder. Altfel, oricine ar putea crea fișierul.', 'On Windows, let only administrators write to that folder. Otherwise anyone could create the file.')}</li>
            <li><Rich>{t('`engines` privește doar wiki-ul. Un asistent conectat poate citi documentele chiar cu lista goală. Ca să opriți și asta, puneți `"mcp": "off"`.', '`engines` covers only the wiki. A connected assistant can read documents even with an empty list. To stop that too, set `"mcp": "off"`.')}</Rich></li>
            <li>{t('Regulile țin Thinkfold. Un om care poate rula orice program poate citi fișierele și altfel.', 'The rules bind Thinkfold. Someone who can run any program can read the files some other way.')}</li>
          </ul>
        </Sec>

        <Torn seed={17} />
        <Sec id={t('instalare-in-firma', 'rollout')} title={t(<>Pe mai multe <Under color="var(--sun)" seed={3}>calculatoare</Under></>, <>On many <Under color="var(--sun)" seed={3}>computers</Under></>)} lead={t('Un singur pachet, instalat în contul fiecărui om.', 'One package, installed into each person’s account.')} aside={<p><a className="p-more" href={REPO + t('/blob/main/docs/firme.md', '/blob/main/docs/companies.md')} target="_blank" rel="noreferrer">{t('Documentația pentru IT, pe GitHub', 'IT documentation, on GitHub')}</a></p>}>
          <ol className="p-steps p-solo">
            <li><div><h3>{t('Împărțiți pachetul', 'Hand out the package')}</h3><p>{t('Un singur fișier, cu toate bibliotecile în el. Merge și fără internet.', 'A single file with every library inside. It works offline too.')}</p><Command text={t('npm install -g ./thinkfold-<versiune>.tgz', 'npm install -g ./thinkfold-<version>.tgz')} /></div></li>
            <li><div><h3>{t('Încercați regulile înainte', 'Try the rules first')}</h3><p>{t('Cu fișierul din folderul curent, pe un calculator de probă.', 'With the file in the current folder, on a test computer.')}</p><Command text="THINKFOLD_POLICY=./policy.json thinkfold doctor" /></div></li>
            <li><div><h3>{t('Puneți-l în funcțiune pentru fiecare om', 'Set it up for each person')}</h3><p>{t('Fără întrebări. Codul de ieșire 0 înseamnă că a mers tot, iar 3 că aplicația merge, dar un pas opțional nu.', 'No questions asked. Exit code 0 means everything worked, and 3 means the app works but an optional step did not.')}</p><Command text="thinkfold setup --yes --no-open" /></div></li>
            <li><div><h3>{t('Verificați din programul vostru de administrare', 'Check from your management tool')}</h3><p>{t('Răspunsurile vin ca JSON.', 'The answers come back as JSON.')}</p><Command text="thinkfold status --json" /><Command text="thinkfold doctor --json" /></div></li>
          </ol>
        </Sec>

        <Torn seed={20} />
        <Sec id={t('ce-nu-oferim', 'not-offered')} wide title={t(<>Ce <Under color="var(--red)" seed={6}>nu</Under> oferim</>, <>What we do <Under color="var(--red)" seed={6}>not</Under> offer</>)} lead={t('Mai bine aflați acum decât după instalare.', 'Better to find out now than after installing.')}>
          <Cards min={320} list={NOT().map(([name, why]) => ({ name, tint: 'red' as const, text: <p>{why}</p> }))} />
        </Sec>

        <Sec id={id('asistenti')} title={t(<>Asistenți, telefon <Under color="var(--marker)" seed={8}>și verificare</Under></>, <>Assistants, phone <Under color="var(--marker)" seed={8}>and checking</Under></>)}>
          <h3 className="p-h3">{t('Ce faceți cu asistenții AI?', 'What about AI assistants?')}</h3>
          <p>{t(<>Thinkfold nu alege un furnizor. Îl conectează pe cel aprobat de voi. Textul notițelor citite de el ajunge la acel furnizor, deci contează contractul pe care îl aveți cu el, nu cu noi. <Link href="/securitate#asistenti">Pe larg, la Securitate</Link>.</>, <>Thinkfold does not pick a provider. It connects the one you approve. The text of the notes it reads goes to that provider, so what counts is your contract with them, not with us. <Link href="/securitate#asistenti">More on the Security page</Link>.</>)}</p>
          <h3 className="p-h3" id="tailscale">{t('Și cu Tailscale?', 'And Tailscale?')}</h3>
          <p>{t(<>E un serviciu separat. Planul lui gratuit e <a href="https://tailscale.com/pricing" target="_blank" rel="noreferrer">pentru uz personal</a>, deci la serviciu aveți nevoie de un plan al firmei sau opriți telefonul din reguli.</>, <>It is a separate service. Its free plan is <a href="https://tailscale.com/pricing" target="_blank" rel="noreferrer">for personal use</a>, so at work you need a company plan, or you turn the phone off in the rules.</>)}</p>
          <h3 className="p-h3" id={t('verificati', 'check')}>{t('Cum verificați singuri?', 'How do you check for yourselves?')}</h3>
          <p>{t(<>Citiți <a href={REPO} target="_blank" rel="noreferrer">codul</a>, îl construiți din sursă și urmăriți ce cereri pleacă din rețea. O vulnerabilitate se trimite <Link href="/contact#vulnerabilitate">în privat, prin GitHub</Link>.</>, <>Read <a href={REPO} target="_blank" rel="noreferrer">the code</a>, build it from source and watch which requests leave on the network. A vulnerability is reported <Link href="/contact#vulnerabilitate">in private, through GitHub</Link>.</>)}</p>
        </Sec>
      </div>
      <Closing title={t('Începeți cu _unul._', 'Start with _one._')}><p>{t('Instalarea arată planul înainte să schimbe ceva, iar dezinstalarea lasă notițele.', 'The installer shows its plan before it changes anything, and uninstalling leaves the notes.')}</p><p className="doors"><Start /><Code /></p></Closing>
    </Site>
  )
}
