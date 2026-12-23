import { Link, id, lang, t } from '../lang'
import { Torn, Under } from '../../ink'
import { COMMANDS } from '../../public'
import { Code } from '../start'
import { Drawing } from '../art'
import { Closing, Intro, Site } from '../chrome'
import { Command, Prompt } from '../copy'
import { FEATURES } from '../knows'
import { Ld, organization, software, source, trail, webpage } from '../ld'
import { Cards, Jump, Screen, Sec, Table } from '../piese'
import { Rich } from '../rich'

// Ce scrie terminalul, ca în `app/cli`.
const PLAN = () => t(`- Notițele stau în ~/Thinkfold (îl creez).
- Serverul pornește pe http://127.0.0.1:4310, doar pentru calculatorul ăsta.
- Pornește singur odată cu calculatorul.
- Pun iconița Thinkfold în ~/Applications/Thinkfold.app.
- Leg prin MCP: Claude Code, Codex.`, `- Notes live in ~/Thinkfold (I will create it).
- The server starts on http://127.0.0.1:4310, for this computer only.
- It starts by itself with the computer.
- I put the Thinkfold icon in ~/Applications/Thinkfold.app.
- I connect over MCP: Claude Code, Codex.`)
const DONE = () => t(`Merge pe http://127.0.0.1:4310.
Pornește odată cu calculatorul.
Iconița e în ~/Applications/Thinkfold.app.
Legat: Claude Code.
Legat: Codex.
Pornește din nou asistentul, ca să vadă Thinkfold. Apoi întreabă-l: „Ce știi despre mine din Thinkfold?”
Pentru telefon: thinkfold phone on`, `Running on http://127.0.0.1:4310.
Starts with the computer.
The icon is in ~/Applications/Thinkfold.app.
Connected: Claude Code.
Connected: Codex.
Restart your assistant so it sees Thinkfold. Then ask it: “What do you know about me from Thinkfold?”
For your phone: thinkfold phone on`)
const DOCTOR = () => t(`✓ Server      merge pe http://127.0.0.1:4310, versiunea 0.1.0
✓ Notițe      ~/Thinkfold
✓ La pornire  da
✓ Asistenți   Claude Code: legat, Codex: legat
· Telefon     oprit
✓ Node        22.12.0
· Folder      doar al tău
✓ Pachet      întreg
✓ Iconiță     ~/Applications/Thinkfold.app
· Reguli      niciuna (/Library/Application Support/Thinkfold/policy.json)`, `✓ Server      running on http://127.0.0.1:4310, version 0.1.0
✓ Notes       ~/Thinkfold
✓ At startup  yes
✓ Assistants  Claude Code: connected, Codex: connected
· Phone       off
✓ Node        22.12.0
· Folder      only yours
✓ Package     complete
✓ Icon        ~/Applications/Thinkfold.app
· Rules       none (/Library/Application Support/Thinkfold/policy.json)`)

/** Ce diferă de la un sistem la altul: cum deschizi terminalul și cum iei Node.js. Comenzile de după sunt aceleași. */
const SYSTEMS = (): { id: string; name: string; open: string; node: string; trouble: string }[] => {
  const eacces = t('Dacă npm spune `EACCES`, nu pune `sudo` în față. Vezi [ce faci]', 'If npm says `EACCES`, do not put `sudo` in front. See [what to do]') + `(#${id('nu-merge')}).`
  return [
    { id: 'mac', name: 'macOS', open: t('Apeși `⌘ Spațiu`, scrii „Terminal” și dai Enter.', 'Press `⌘ Space`, type “Terminal” and hit Enter.'), node: t('Iei Node.js de pe [nodejs.org](https://nodejs.org/en/download) sau prin Homebrew: `brew install node`.', 'Get Node.js from [nodejs.org](https://nodejs.org/en/download) or with Homebrew: `brew install node`.'), trouble: eacces },
    { id: 'win', name: 'Windows', open: t('Deschizi meniul Start, scrii „Terminal” și dai Enter.', 'Open the Start menu, type “Terminal” and hit Enter.'), node: t('Iei Node.js de pe [nodejs.org](https://nodejs.org/en/download), apoi închizi și deschizi din nou terminalul.', 'Get Node.js from [nodejs.org](https://nodejs.org/en/download), then close the terminal and open it again.'), trouble: t('Dacă PowerShell spune că nu poate rula scripturi, deschizi „Command Prompt” și scrii acolo aceeași comandă.', 'If PowerShell says it cannot run scripts, open “Command Prompt” and type the same command there.') },
    { id: 'linux', name: 'Linux', open: t('Deschizi terminalul distribuției tale.', 'Open your distribution’s terminal.'), node: t('Iei Node.js de pe [nodejs.org](https://nodejs.org/en/download). Versiunea din distribuție poate fi prea veche.', 'Get Node.js from [nodejs.org](https://nodejs.org/en/download). The version in your distribution may be too old.'), trouble: eacces },
  ]
}
const SETUP = () => t([
  '**Îți arată planul** și te întreabă dacă pornește.',
  '**Face folderul** `~/Thinkfold`. Dacă există deja, îl lasă cum e.',
  '**Pornește aplicația**, doar pentru calculatorul ăsta, și de acum odată cu el.',
  '**Pune iconița** Thinkfold lângă celelalte aplicații ale tale.',
  '**Leagă prin MCP** asistenții pe care îi găsește pe calculator.',
], [
  '**Shows you the plan** and asks before it starts.',
  '**Makes the folder** `~/Thinkfold`. If it already exists, it leaves it as it is.',
  '**Starts the app**, for this computer only, and from now on together with it.',
  '**Adds the Thinkfold icon** next to your other apps.',
  '**Connects over MCP** the assistants it finds on your computer.',
])
const OPTIONS = (): [string, string][] => [
  ['--dry-run', t('Doar arată planul, fără să schimbe nimic.', 'Only shows the plan, changes nothing.')],
  ['--vault <folder>', t('Ține notițele în alt folder.', 'Keeps the notes in another folder.')],
  ['--connect claude-code,codex', t('Leagă doar asistenții scriși. Cu `none`, niciunul.', 'Connects only the assistants you list. With `none`, none.')],
  ['--no-service', t('Nu pornește odată cu calculatorul.', 'Does not start with the computer.')],
  ['--no-shortcut', t('Nu pune iconița.', 'Does not add the icon.')],
  [t('--port <număr>', '--port <number>'), t('Alt port local decât 4310.', 'A local port other than 4310.')],
]

export default function Install() {
  return (
    <Site here="/instalare" close={false}>
      <Ld of={[organization(), software(FEATURES(lang())), source(), webpage('/instalare'), trail('/instalare')]} />
      <Intro title={t('Instalezi cu _un mesaj_', 'Install with _one message_')} seed={6} art={<Drawing of="instalare" />} text={t('Îl copiezi, îl dai asistentului tău AI, iar el face restul. Sau scrii tu două comenzi. E gratuit și nu cere cont.', 'Copy it, give it to your AI assistant, and it does the rest. Or type two commands yourself. It is free and needs no account.')}>
        <Prompt><Code /></Prompt>
      </Intro>
      <div className="paper">
        <Jump to={[[id('cu-asistentul'), t('Cu asistentul', 'With your assistant')], [id('de-mana'), t('De mână', 'By hand')], ['setup', t('Ce face instalarea', 'What setup does')], [id('nu-merge'), t('Dacă nu merge', 'If it fails')], [id('dezinstalezi'), t('Actualizare și ștergere', 'Update and remove')]]} />

        <Sec id={id('cu-asistentul')} wide title={t(<>Cu <Under color="var(--sun)" seed={4}>asistentul</Under></>, <>With your <Under color="var(--sun)" seed={4}>assistant</Under></>)} lead={t('Nu trebuie să știi ce e un terminal. Ai nevoie de un asistent AI care poate rula comenzi pe calculatorul tău.', 'You do not need to know what a terminal is. You need an AI assistant that can run commands on your computer.')}>
          <ol className="p-steps">
            <li><div><h3>{t('Deschizi asistentul', 'Open your assistant')}</h3><p>{t('Claude Code, Codex, Cursor, OpenCode sau altul care poate rula comenzi.', 'Claude Code, Codex, Cursor, OpenCode or another one that can run commands.')}</p></div>
              <div><Screen plain title={t('Ce ai nevoie', 'What you need')}><p>{t(<>Un program instalat pe calculator. Un chat deschis în browser nu poate rula comenzi: atunci <a href={`#${id('de-mana')}`}>instalezi de mână</a>.</>, <>A program installed on your computer. A chat in a browser cannot run commands: then <a href={`#${id('de-mana')}`}>install by hand</a>.</>)}</p></Screen></div></li>
            <li><div><h3>{t('Lipești mesajul de mai sus', 'Paste the message above')}</h3><p>{t(<>Asistentul citește <a href={t('/ro/install.md', '/install.md')}>install.md</a>, o pagină de text cu aceleași comenzi ca mai jos. O poți citi și tu înainte.</>, <>The assistant reads <a href={t('/ro/install.md', '/install.md')}>install.md</a>, a text page with the same commands as below. You can read it first too.</>)}</p></div>
              <div><Screen plain title={t('Ce îi trimiți', 'What you send it')}><p>{t(<>Butonul „Copiază mesajul” de sus. Apoi <code>⌘V</code> sau <code>Ctrl V</code> și Enter.</>, <>The “Copy the message” button at the top. Then <code>⌘V</code> or <code>Ctrl V</code> and Enter.</>)}</p></Screen></div></li>
            <li><div><h3>{t('Citești planul și spui da', 'Read the plan and say yes')}</h3><p>{t(<>Întâi rulează <code>thinkfold setup --dry-run</code>, care nu schimbă nimic.</>, <>First it runs <code>thinkfold setup --dry-run</code>, which changes nothing.</>)}</p></div>
              <div><Screen title={t('Planul, așa cum arată (exemplu)', 'What the plan looks like (example)')}>{t('Ce ar face:\n', 'What it would do:\n') + PLAN() + t('\n\nNu am schimbat nimic.', '\n\nNothing changed.')}</Screen></div></li>
            <li><div><h3>{t('Repornești asistentul', 'Restart the assistant')}</h3><p>{t('Aplicația s-a deschis singură în browser. Asistentul o vede după repornire.', 'The app has opened by itself in your browser. The assistant sees it after a restart.')}</p></div>
              <div><Screen plain title={t('Prima întrebare', 'First question')}><p>{t('„Ce știi despre mine din Thinkfold?”', '“What do you know about me from Thinkfold?”')}</p></Screen></div></li>
          </ol>
        </Sec>

        <Torn seed={9} />
        <Sec id={id('de-mana')} wide title={t(<><Under color="var(--leaf)" seed={5}>De mână,</Under> în terminal</>, <><Under color="var(--leaf)" seed={5}>By hand,</Under> in a terminal</>)} lead={t('Alege sistemul tău. Apoi comenzile sunt la fel peste tot. Nu îți trebuie drepturi de administrator.', 'Pick your system. After that the commands are the same everywhere. You need no administrator rights.')}>
          <fieldset className="p-tabs">
            <legend className="p-sr">{t('Sistemul de operare', 'Operating system')}</legend>
            {SYSTEMS().map((s, i) => [
              <input key={s.id} type="radio" name="os" id={`os-${s.id}`} defaultChecked={!i} />,
              <label key={s.id + 'l'} htmlFor={`os-${s.id}`}>{s.name}</label>,
            ])}
            {SYSTEMS().map((s) => (
              <div key={s.id} className={`p-panel p-${s.id}`}>
                <ol className="p-steps">
                  <li><div><h3>{t('Deschizi terminalul', 'Open the terminal')}</h3><p><Rich>{s.open}</Rich></p></div>
                    <div><Screen title={t(`Terminalul pe ${s.name} (exemplu)`, `The terminal on ${s.name} (example)`)}>{s.id === 'win' ? <><i>{t('C:\\Users\\tu> ', 'C:\\Users\\you> ')}</i>_</> : <><i>{t('tu@calculator', 'you@computer')} ~ % </i>_</>}</Screen></div></li>
                  <li><div><h3>{t('Verifici Node.js', 'Check Node.js')}</h3><p>{t('Trebuie 22 sau mai nou.', 'You need 22 or later.')} <Rich>{s.node}</Rich></p><Command text="node --version" /></div>
                    <div><Screen title={t('Ce vezi', 'What you see')}><b>v22.x.x</b>{t(' sau un număr mai mare: ești gata.\n\n', ' or a higher number: you are ready.\n\n')}<i>{t('„command not found” sau un număr mai mic: instalezi Node.js.', '“command not found” or a lower number: install Node.js.')}</i></Screen><p><Rich>{s.trouble}</Rich></p></div></li>
                </ol>
              </div>
            ))}
          </fieldset>

          <h3 className="p-h3">{t('Apoi, la fel peste tot:', 'Then, the same everywhere:')}</h3>
          <ol className="p-steps">
            <li><div><h3>{t('Instalezi pachetul', 'Install the package')}</h3><p>{t('Aduce un singur pachet, cu tot ce îi trebuie înăuntru.', 'It downloads one package, with everything it needs inside.')}</p></div>
              <div><div className="commands"><Command text={COMMANDS[0]} /></div><p>{t('La sfârșit npm scrie câte pachete a adăugat.', 'At the end npm says how many packages it added.')}</p></div></li>
            <li><div><h3>{t('Îl pui în funcțiune', 'Set it up')}</h3><p>{t('Îți arată planul și întreabă. Apasă Enter ca să pornești.', 'It shows the plan and asks. Press Enter to start.')}</p></div>
              <div><Command text={COMMANDS[1]} /><Screen title={t('Ce vezi (exemplu)', 'What you see (example)')}>{PLAN() + t('\nPornesc? [D/n]\n\n', '\nStart? [Y/n]\n\n') + DONE()}</Screen></div></li>
            <li><div><h3>{t('Deschizi și scrii prima notiță', 'Open it and write your first note')}</h3><p>{t('Aplicația se deschide singură. Mai târziu, o redeschizi din iconița Thinkfold sau cu comanda.', 'The app opens by itself. Later, reopen it from the Thinkfold icon or with the command.')}</p></div>
              <div><Command text="thinkfold open" /></div></li>
          </ol>
          <p className="p-note">{t(<>Fiecare schimbare e testată pe macOS, Windows și Linux. Zi de zi, Thinkfold a fost folosit până acum doar pe macOS: dacă ceva nu merge pe celelalte două, <Link href="/contact">spune-ne</Link>.</>, <>Every change is tested on macOS, Windows and Linux. Day to day, Thinkfold has only been used on macOS so far: if something does not work on the other two, <Link href="/contact">tell us</Link>.</>)}</p>
        </Sec>

        <Torn seed={14} />
        <Sec id="setup" title={t(<>Ce face <Under color="var(--marker)" seed={7}>instalarea?</Under></>, <>What does <Under color="var(--marker)" seed={7}>setup do?</Under></>)} lead={t('Cinci lucruri, pe care le vezi înainte să se întâmple.', 'Five things, which you see before they happen.')}>
          <ul className="ticks">{SETUP().map((s) => <li key={s}><Rich>{s}</Rich></li>)}</ul>
          <h3 className="p-h3">{t('Dacă vrei altfel', 'If you want it differently')}</h3>
          <Table label={t('Opțiunile comenzii thinkfold setup', 'Options of thinkfold setup')} head={t(['Opțiune', 'Ce face'], ['Option', 'What it does'])} rows={OPTIONS().map(([o, d]) => [<code key="o">{o}</code>, <Rich key="d">{d}</Rich>])} />
          <h3 className="p-h3" id={id('verifici')}>{t('Cum verifici că merge?', 'How do you check it works?')}</h3>
          <Command text="thinkfold doctor" />
          <Screen title={t('Ce vezi (exemplu)', 'What you see (example)')}>{DOCTOR()}</Screen>
        </Sec>

        <Torn seed={17} />
        <Sec id={id('nu-merge')} title={t(<>Dacă <Under color="var(--red)" seed={6}>nu merge</Under></>, <>If it <Under color="var(--red)" seed={6}>fails</Under></>)} lead={<>{t(<>Întâi <code>thinkfold doctor</code>. Apoi caută aici mesajul pe care îl vezi. Mai multe la <Link href="/ajutor#probleme">Ajutor</Link>.</>, <>First run <code>thinkfold doctor</code>. Then look here for the message you see. More under <Link href="/ajutor#probleme">Help</Link>.</>)}</>}>
          <details className="p-faq"><summary><span>{t('„command not found: node” sau versiunea e mai mică de 22', '“command not found: node” or the version is below 22')}</span></summary><div><p>{t(<>Iei versiunea LTS de pe <a href="https://nodejs.org/en/download" target="_blank" rel="noreferrer">nodejs.org</a>, apoi închizi terminalul și îl deschizi din nou.</>, <>Get the LTS version from <a href="https://nodejs.org/en/download" target="_blank" rel="noreferrer">nodejs.org</a>, then close the terminal and open it again.</>)}</p></div></details>
          <details className="p-faq"><summary><span>{t(<>npm spune <code>EACCES</code></>, <>npm says <code>EACCES</code></>)}</span></summary><div><p>{t(<>Nu folosi <code>sudo</code>. Pe macOS și Linux instalezi în folderul tău, iar comanda devine <code>~/.local/bin/thinkfold</code>:</>, <>Do not use <code>sudo</code>. On macOS and Linux, install into your own folder, and the command becomes <code>~/.local/bin/thinkfold</code>:</>)}</p><Command text="npm install -g --prefix ~/.local thinkfold" /></div></details>
          <details className="p-faq"><summary><span>{t(<>Terminalul nu găsește comanda <code>thinkfold</code></>, <>The terminal cannot find the command <code>thinkfold</code></>)}</span></summary><div><p>{t(<>Închide terminalul și deschide-l din nou. Dacă ai instalat cu <code>--prefix ~/.local</code>, scrii calea întreagă: <code>~/.local/bin/thinkfold</code>.</>, <>Close the terminal and open it again. If you installed with <code>--prefix ~/.local</code>, type the full path: <code>~/.local/bin/thinkfold</code>.</>)}</p></div></details>
          <details className="p-faq"><summary><span>{t('PowerShell spune că nu poate rula scripturi', 'PowerShell says it cannot run scripts')}</span></summary><div><p>{t('Deschide „Command Prompt” și scrie acolo aceeași comandă.', 'Open “Command Prompt” and type the same command there.')}</p></div></details>
          <details className="p-faq"><summary><span>{t('Un pas opțional nu a mers (cod de ieșire 3)', 'An optional step failed (exit code 3)')}</span></summary><div><p>{t(<>Aplicația merge. Rezultatul spune care pas nu a mers, de exemplu pornirea automată blocată de firmă. <code>thinkfold doctor</code> arată restul.</>, <>The app works. The output says which step failed, for example autostart blocked by your company. <code>thinkfold doctor</code> shows the rest.</>)}</p></div></details>
          <details className="p-faq"><summary><span>{t('Nu s-a deschis aplicația', 'The app did not open')}</span></summary><div><Command text="thinkfold open" /><p>{t('Dacă serverul e oprit, comanda îl pornește.', 'If the server is stopped, the command starts it.')}</p></div></details>
          <details className="p-faq"><summary><span>{t('Asistentul nu vede notițele', 'The assistant does not see your notes')}</span></summary><div><p>{t('Închide-l de tot și pornește-l din nou. Dacă l-ai instalat după Thinkfold:', 'Quit it completely and start it again. If you installed it after Thinkfold:')}</p><Command text="thinkfold connect --all" /></div></details>
        </Sec>

        <Torn seed={20} />
        <Sec id={id('dezinstalezi')} wide title={t(<>Actualizare și <Under color="var(--sun)" seed={8}>ștergere</Under></>, <>Update and <Under color="var(--sun)" seed={8}>remove</Under></>)} lead={t('Notițele rămân ale tale, orice ai face.', 'Your notes stay yours, whatever you do.')}>
          <Cards min={300} list={[
            { name: t('Cum actualizezi?', 'How do you update?'), tint: 'blue', text: <><p>{t('Aplicația nu se actualizează singură și nu verifică pe ascuns. Rulezi comanda când vrei tu.', 'The app does not update itself and does not check in the background. You run the command when you want.')}</p><Command text="thinkfold update" /></> },
            { name: t('Cum dezinstalezi?', 'How do you uninstall?'), tint: 'yellow', text: <><p>{t('Scoate iconița, pornirea automată și legăturile cu asistenții.', 'Removes the icon, the autostart and the assistant connections.')}</p><Command text="thinkfold uninstall" /></> },
            { name: t('Ultimul pas', 'Last step'), tint: 'green', text: <><p>{t(<>Scoate pachetul. Notițele rămân în <code>~/Thinkfold</code> până ștergi tu folderul.</>, <>Removes the package. Your notes stay in <code>~/Thinkfold</code> until you delete the folder.</>)}</p><Command text="npm uninstall -g thinkfold" /></> },
          ]} />
          <p className="p-note">{t(<>Instalezi la serviciu? Vezi <Link href="/firme">ce trebuie să știe IT-ul</Link>.</>, <>Installing at work? See <Link href="/firme">what IT needs to know</Link>.</>)}</p>
        </Sec>
      </div>
      <Closing title={t('Și acum, _prima notiță._', 'And now, _your first note._')}><p>{t(<>Dacă nu știi cu ce să începi, scrie trei lucruri care te apasă azi. <Link href="/blog/ce-e-al-doilea-creier">De ce ajută</Link>.</>, <>If you do not know where to start, write down three things on your mind today. <Link href="/blog/ce-e-al-doilea-creier">Why it helps</Link>.</>)}</p></Closing>
    </Site>
  )
}
