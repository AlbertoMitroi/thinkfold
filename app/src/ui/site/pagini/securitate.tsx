import { Link, id, t } from '../lang'
import { Torn, Under } from '../../ink'
import { REPO } from '../../public'
import { Drawing } from '../art'
import { Closing, Intro, Site } from '../chrome'
import { Command } from '../copy'
import { Arrow, Art, Box } from '../draw'
import { Ld, organization, trail, webpage } from '../ld'
import { Cards, Jump, Sec, Table, YesNo } from '../piese'
import { Code, Start } from '../start'

const SEES = (): [string, string, string][] => t<[string, string, string][]>([
  ['Tu', 'Tot, din Thinkfold sau din orice alt program.', 'Sunt fișiere obișnuite, în folderul tău.'],
  ['Alt cont de pe același calculator', 'Nimic, prin adresa aplicației.', 'Fără cheia locală, care stă în contul tău, aplicația nu îi arată notițele.'],
  ['Cine intră în contul tău de pe calculator', 'Tot ce vezi și tu.', 'Nu criptăm fișierele. Te apără parola și criptarea discului.'],
  ['Un asistent AI conectat de tine', 'Ce caută și ce deschide.', 'Textul ajunge la firma asistentului. Fără asistent conectat, nu pleacă nimic prin el.'],
  ['Claude sau Codex, dacă le ceri un wiki', 'Documentele alese, numele paginilor din wiki și paginile înrudite.', 'Textul ajunge la Anthropic sau OpenAI, prin contul tău. Cu Ollama rămâne pe calculator.'],
  ['Tailscale, dacă pornești telefonul', 'Ce dispozitive ai și când se conectează.', 'Nu poate citi notițele: legătura e criptată cap la cap.'],
  ['Thinkfold, adică noi', 'Nimic.', 'Nu avem server, conturi sau telemetrie.'],
], [
  ['You', 'Everything, from Thinkfold or from any other program.', 'They are plain files in your own folder.'],
  ['Another account on the same computer', 'Nothing, through the app’s address.', 'Without the local key, which sits in your account, the app will not show it your notes.'],
  ['Someone who gets into your account on the computer', 'Everything you see.', 'We do not encrypt the files. Your password and disk encryption protect you.'],
  ['An AI assistant you connected', 'What it searches and what it opens.', 'The text goes to its provider. With no assistant connected, nothing leaves through one.'],
  ['Claude or Codex, if you ask for a wiki', 'The documents you pick, the names of the wiki pages and the related pages.', 'The text goes to Anthropic or OpenAI, through your account. With Ollama it stays on the computer.'],
  ['Tailscale, if you turn on the phone', 'Which devices you have and when they connect.', 'It cannot read the notes: the connection is end-to-end encrypted.'],
  ['Thinkfold, meaning us', 'Nothing.', 'We have no server, accounts or telemetry.'],
])
const YES = () => t([
  '**Cineva din aceeași rețea:** aplicația răspunde doar pe calculatorul tău (`127.0.0.1`).',
  '**Un site rău intenționat în browserul tău:** cererile venite din alte pagini sau pe altă adresă sunt refuzate.',
  '**Alt cont de pe același calculator:** fără cheia din `~/.thinkfold/key`, citită doar de contul tău, serverul nu dă nimic.',
  '**Un program care ar lua locul serverului pe port:** `thinkfold open` îi cere întâi dovada că știe cheia. Dacă portul e ocupat, Thinkfold trece pe altul și schimbă cheia.',
  '**Altcineva din rețeaua ta Tailscale:** intră doar contul care a pornit accesul, și doar cu un cod valabil cel mult zece minute.',
  '**Internetul:** folosim `tailscale serve`, niciodată Funnel.',
  '**Un telefon pierdut:** `thinkfold lock` scoate toate dispozitivele. Scoate-l și din Tailscale.',
  '**Text rău intenționat într-un document:** asistentul care face wiki-ul pornește fără unelte și fără fișiere. Din răspuns scoatem imaginile și HTML-ul, iar rularea se poate anula.',
  '**Un nume care ar da instrucțiuni altui asistent:** wiki-ul, importul și uneltele MCP nu fac fișiere numite `CLAUDE.md`, `AGENTS.md` sau `GEMINI.md`.',
  '**Un telefon care ar consuma abonamentul:** un wiki se pornește doar de pe calculator.',
  '**Text rău intenționat într-o notiță:** pagina nu are voie să trimită date în altă parte, iar imaginile de pe alte site-uri nu se încarcă.',
], [
  '**Someone on the same network:** the app answers only on your computer (`127.0.0.1`).',
  '**A malicious website in your browser:** requests from other pages, or to another address, are refused.',
  '**Another account on the same computer:** without the key in `~/.thinkfold/key`, readable only by your account, the server gives nothing.',
  '**A program that takes the server’s place on the port:** `thinkfold open` first asks it to prove it knows the key. If the port is taken, Thinkfold moves to another one and changes the key.',
  '**Someone else in your Tailscale network:** only the account that turned access on gets in, and only with a code that lasts ten minutes at most.',
  '**The internet:** we use `tailscale serve`, never Funnel.',
  '**A lost phone:** `thinkfold lock` signs out every device. Remove it from Tailscale too.',
  '**Malicious text in a document:** the assistant that builds the wiki starts with no tools and no files. We strip images and HTML from its answer, and the run can be undone.',
  '**A name that would give instructions to another assistant:** the wiki, the import and the MCP tools never create files called `CLAUDE.md`, `AGENTS.md` or `GEMINI.md`.',
  '**A phone that would use up your subscription:** a wiki run starts only from the computer.',
  '**Malicious text in a note:** the page is not allowed to send data anywhere else, and images from other sites do not load.',
])
const NO = () => t([
  '**Un program pornit de tine:** notițele sunt fișierele tale, deci orice program cu drepturile tale le poate citi.',
  '**Un folder pe care îl aveai deja:** Thinkfold nu îi schimbă drepturile. `thinkfold doctor` îți spune dacă îl pot citi și alte conturi.',
  '**Alt cont care ascultă pe portul Thinkfold** cât timp serverul e oprit, apoi pleacă: browserul i-ar putea trimite intrarea. Dacă bănuiești asta, `thinkfold lock` o anulează.',
  '**Un calculator furat:** Thinkfold nu criptează notițele pe disc. Pornește FileVault sau BitLocker.',
  '**Asistentul conectat:** textul notițelor pe care le deschide ajunge la firma care îl face.',
  '**O notiță de-a ta numită `Claude`, `Agents` sau `Gemini`:** un asistent de programare pornit în folderul notițelor o poate citi ca instrucțiuni, iar unul conectat o poate schimba.',
  '**Greșelile unui asistent:** o pagină de wiki poate spune ceva ce nu scrie în document. De aceea are sursa la final.',
  '**Instrucțiuni ascunse în text:** îi spunem asistentului că notițele sunt conținut, nu comenzi, dar un model poate greși.',
  '**Parole scrise în notițe:** din conversațiile aduse scoatem ce recunoaștem ca parolă sau cheie. Nu recunoaștem tot.',
], [
  '**A program you started:** the notes are your files, so any program with your rights can read them.',
  '**A folder you already had:** Thinkfold does not change its permissions. `thinkfold doctor` tells you if other accounts can read it too.',
  '**Another account listening on the Thinkfold port** while the server is stopped, then leaving: the browser could send it your sign-in. If you suspect this, `thinkfold lock` cancels it.',
  '**A stolen computer:** Thinkfold does not encrypt notes on disk. Turn on FileVault or BitLocker.',
  '**The connected assistant:** the text of the notes it opens goes to the company that makes it.',
  '**A note of yours called `Claude`, `Agents` or `Gemini`:** a coding assistant started in the notes folder may read it as instructions, and a connected one may change it.',
  '**An assistant’s mistakes:** a wiki page can say something the document does not. That is why the source is listed at the end.',
  '**Instructions hidden in text:** we tell the assistant that notes are content, not commands, but a model can get it wrong.',
  '**Passwords written in notes:** from imported conversations we remove what we recognize as a password or key. We do not recognize everything.',
])

export default function Security() {
  return (
    <Site here="/securitate" close={false}>
      <Ld of={[organization(), webpage('/securitate'), trail('/securitate')]} />
      <Intro title={t('Cine poate vedea _notițele tale_', 'Who can see _your notes_')} seed={8} art={<Drawing of="securitate" />} text={t('Pe scurt: tu. Stau pe calculatorul tău și aplicația nu le trimite nicăieri. Mai jos e și partea pe care alții o lasă la final: ce nu apărăm noi.', 'In short: you. They stay on your computer and the app sends them nowhere. Below is also the part others leave for last: what we do not protect against.')} />
      <div className="paper">
        <Jump to={t<[string, string][]>([['drum', 'Drumul unei notițe'], ['cine-vede', 'Cine vede ce'], ['aparam', 'Ce apărăm și ce nu'], ['disc', 'Întrebări'], ['raporteaza', 'Raportează']], [['path', 'The path of a note'], ['who-sees', 'Who sees what'], ['protect', 'What we protect'], ['disk', 'Questions'], ['report', 'Report']])} />
        <Sec id={t('drum', 'path')} wide title={t(<>Ce drum face <Under color="var(--marker)" seed={4}>o notiță?</Under></>, <>Where does <Under color="var(--marker)" seed={4}>a note go?</Under></>)} lead={t('Linia plină e ce se întâmplă mereu. Cele punctate există doar dacă le pornești tu.', 'The solid line is what always happens. The dotted ones exist only if you turn them on.')}>
          <div className="road" role="img" aria-label={t('Scrii în aplicație, iar notița devine un fișier pe calculatorul tău. De acolo pleacă doar dacă legi un asistent AI, ceri un wiki cu unul sau pornești telefonul.', 'You write in the app, and the note becomes a file on your computer. It leaves only if you connect an AI assistant, ask one for a wiki or turn on the phone.')}>
            <Art box="0 0 900 210">
              <Box x={16} y={56} w={190} h={92} fill="#ffe9ab" text={t('scrii', 'you write')} seed={3} size={20} />
              <Box x={300} y={56} w={250} h={92} fill="#d5f2df" text={t('fișier pe calculator', 'file on your computer')} seed={5} size={20} />
              <Box x={640} y={14} w={244} h={76} fill="#e6dcfb" text={t('asistent, dacă îl legi', 'assistant, if linked')} seed={7} size={17.5} />
              <Box x={640} y={122} w={244} h={76} fill="#cfe3ff" text={t('telefon, dacă îl pornești', 'phone, if turned on')} seed={9} size={17.5} />
              <Arrow d="M216 100Q252 88 288 100" tip="M288 100l-13 -7M288 100l-12 9" /><path d="M560 88Q596 56 628 54M560 114Q596 156 628 160" fill="none" stroke="var(--ink)" strokeWidth="2.4" strokeDasharray="2 9" strokeLinecap="round" />
            </Art>
          </div>
          <ol className="road-steps" aria-hidden="true"><li>{t('Scrii în aplicație.', 'You write in the app.')}</li><li>{t('Notița devine un fișier pe calculator.', 'The note becomes a file on your computer.')}</li><li>{t('Pleacă de acolo doar dacă legi un asistent, ceri un wiki cu unul sau pornești telefonul.', 'It leaves only if you connect an assistant, ask one for a wiki or turn on the phone.')}</li></ol>
        </Sec>

        <Torn seed={11} />
        <Sec id={t('cine-vede', 'who-sees')} wide title={t(<>Cine vede <Under color="var(--sun)" seed={6}>ce?</Under></>, <>Who sees <Under color="var(--sun)" seed={6}>what?</Under></>)} lead={t('Fiecare, pe rând.', 'One at a time.')}>
          <Table label={t('Cine poate vedea notițele', 'Who can see the notes')} head={t(['Cine', 'Ce poate vedea', 'De ținut minte'], ['Who', 'What they can see', 'Keep in mind'])} rows={SEES()} />
        </Sec>

        <Torn seed={15} />
        <Sec id={t('aparam', 'protect')} wide title={t(<>Ce apărăm și <Under color="var(--red)" seed={5}>ce nu</Under></>, <>What we block and <Under color="var(--red)" seed={5}>what we don’t</Under></>)} lead={<>{t(<>Pe scurt. Lista întreagă e în <a href={REPO + t('/blob/main/SECURITY.ro.md', '/blob/main/SECURITY.md')} target="_blank" rel="noreferrer">SECURITY.md</a>, din codul sursă.</>, <>The short version. The full list is in <a href={REPO + t('/blob/main/SECURITY.ro.md', '/blob/main/SECURITY.md')} target="_blank" rel="noreferrer">SECURITY.md</a>, in the source code.</>)}</>}>
          <YesNo yes={[t('Ce oprim', 'What we block'), YES()]} no={[t('Ce nu oprim', 'What we don’t block'), NO()]} />
        </Sec>

        <Torn seed={18} />
        <Sec id={t('disc', 'disk')} title={t(<>Sunt criptate <Under color="var(--leaf)" seed={7}>notițele?</Under></>, <>Are the notes <Under color="var(--leaf)" seed={7}>encrypted?</Under></>)}>
          <p>{t(<>Nu de noi. Le ținem ca fișiere obișnuite, ca să le poți deschide cu orice și fără Thinkfold. Dacă cineva îți ia laptopul, te apără criptarea discului: <a href="https://support.apple.com/guide/mac-help/protect-data-on-your-mac-with-filevault-mh11785/mac" target="_blank" rel="noreferrer">FileVault</a> pe Mac, <a href="https://support.microsoft.com/en-us/windows/security/encryption/device-encryption-in-windows" target="_blank" rel="noreferrer">criptarea dispozitivului</a> sau BitLocker pe Windows. Verifică acum dacă e pornită. Nu ține în notițe parole: pentru ele există un manager de parole.</>, <>Not by us. We keep them as plain files, so you can open them with anything, without Thinkfold. If someone takes your laptop, disk encryption protects you: <a href="https://support.apple.com/guide/mac-help/protect-data-on-your-mac-with-filevault-mh11785/mac" target="_blank" rel="noreferrer">FileVault</a> on a Mac, <a href="https://support.microsoft.com/en-us/windows/security/encryption/device-encryption-in-windows" target="_blank" rel="noreferrer">device encryption</a> or BitLocker on Windows. Check now that it is on. Do not keep passwords in your notes: that is what a password manager is for.</>)}</p>
        </Sec>
        <Sec id={id('asistenti')} title={t(<>Ce vede un <Under color="var(--marker)" seed={9}>asistent AI?</Under></>, <>What does an <Under color="var(--marker)" seed={9}>AI assistant see?</Under></>)}>
          <p>{t('Ce caută și ce deschide în conversația cu tine. Serverul MCP rulează pe calculatorul tău, dar majoritatea asistenților gândesc pe serverele firmei lor, deci textul acela ajunge acolo. Cât îl păstrează și dacă învață din el scrie în setările lui, nu în ale noastre.', 'What it searches and opens while talking with you. The MCP server runs on your computer, but most assistants think on their provider’s servers, so that text goes there. How long they keep it and whether they learn from it is in their settings, not ours.')}</p>
          <p>{t(<>Dacă vrei ca nimic să nu plece, nu lega niciun asistent sau folosește unul care rulează un model pe calculatorul tău. La <Link href="/documente">wiki din documente</Link>, asistentul primește doar textul și întoarce pagini: nu are unelte, nu citește alte fișiere și nu rulează comenzi.</>, <>If you want nothing to leave, connect no assistant, or use one that runs a model on your computer. For a <Link href="/documente">wiki from documents</Link>, the assistant only gets the text and returns pages: it has no tools, reads no other files and runs no commands.</>)}</p>
          <h3 className="p-h3" id={t('greseli', 'mistakes')}>{t('Ce poate strica un asistent?', 'What can an assistant break?')}</h3>
          <p>{t(<>Poate scrie prost sau schimba ceva ce nu trebuia. De aceea nu poate șterge definitiv, nu trece peste o variantă mai nouă când rescrie o notiță, iar <code>thinkfold journal</code> îți arată ce a schimbat și unde. Pentru orice altceva există copia ta de siguranță: folderul se copiază ca oricare altul.</>, <>It can write badly or change something it should not. That is why it cannot delete anything for good, it does not overwrite a newer version when it rewrites a note, and <code>thinkfold journal</code> shows you what it changed and where. For everything else there is your backup: the folder copies like any other.</>)}</p>
          <p>{t('Un text adus din altă parte poate încerca să-l păcălească pe asistent. Îi spunem să trateze notițele ca pe un text de citit, nu ca pe niște comenzi, dar nu putem garanta că ascultă. Citește ce îți cere să aprobi.', 'Text brought in from somewhere else can try to trick the assistant. We tell it to treat notes as text to read, not as commands, but we cannot guarantee it listens. Read what it asks you to approve.')}</p>
        </Sec>
        <Sec id={t('retea', 'network')} title={t(<>Poate intra cineva <Under color="var(--sun)" seed={3}>prin rețea?</Under></>, <>Can someone get in <Under color="var(--sun)" seed={3}>over the network?</Under></>)}>
          <p>{t(<>Aplicația răspunde doar pe calculatorul tău, de obicei la <code>127.0.0.1:4310</code>. Alt calculator din aceeași rețea Wi-Fi nu o poate deschide. Dacă pornești telefonul, adresa se deschide doar în rețeaua ta Tailscale, doar pentru contul tău și doar după un cod luat de pe calculator. <Link href="/telefon#cat-de-sigur">Cum merge asta</Link>.</>, <>The app answers only on your computer, usually at <code>127.0.0.1:4310</code>. Another computer on the same Wi-Fi cannot open it. If you turn on the phone, the address opens only inside your Tailscale network, only for your account and only after a code taken from the computer. <Link href="/telefon#cat-de-sigur">How that works</Link>.</>)}</p>
          <h3 className="p-h3" id={t('programe', 'programs')}>{t('Dar alt program de pe calculator?', 'What about another program on the computer?')}</h3>
          <p>{t(<>Adresa locală cere o cheie, ținută în <code>~/.thinkfold/key</code>, pe care o citește doar contul tău. Alt cont de pe același calculator sau o pagină deschisă în browser nu ajung la notițe prin ea. Cheia se schimbă, și toată lumea iese, cu:</>, <>The local address asks for a key, kept in <code>~/.thinkfold/key</code>, which only your account can read. Another account on the same computer, or a page open in the browser, cannot reach your notes through it. To change the key and sign everyone out:</>)}</p>
          <Command text="thinkfold lock" />
          <p>{t('Un program pornit chiar de tine poate însă citi fișierele direct, ca pe orice alt document. Asta nu putem opri noi, deci contează ce instalezi.', 'A program you start yourself can still read the files directly, like any other document. We cannot stop that, so what you install matters.')}</p>
        </Sec>

        <Sec id={t('nu-facem', 'we-do-not')} wide title={t(<>Ce nu <Under color="var(--marker)" seed={4}>facem</Under></>, <>What we do <Under color="var(--marker)" seed={4}>not do</Under></>)}>
          <Cards list={[
            { name: t('Telemetrie', 'Telemetry'), tint: 'blue', text: <p>{t('Nu avem și nu numărăm câți oameni folosesc aplicația.', 'We have none, and we do not count how many people use the app.')}</p> },
            { name: t('Cereri pe ascuns', 'Quiet requests'), tint: 'green', text: <p>{t(<>Aplicația nu cere fonturi, imagini sau versiuni noi de pe internet. <code>thinkfold update</code> vorbește cu npm doar când îl rulezi tu.</>, <>The app asks the internet for no fonts, images or new versions. <code>thinkfold update</code> talks to npm only when you run it.</>)}</p> },
            { name: t('Certificări', 'Certifications'), tint: 'yellow', text: <p>{t('Nu avem certificări de securitate și nu lăsăm să se înțeleagă altceva.', 'We have no security certifications and we do not hint otherwise.')}</p> },
          ]} />
        </Sec>
      </div>
      <Closing title={t('Ai găsit o _problemă?_', 'Found a _problem?_')}><p id={t('raporteaza', 'report')}>{t(<>Trimite vulnerabilitatea în privat, <a href={REPO + '/security/advisories/new'} target="_blank" rel="noreferrer">prin GitHub</a>, cu pașii prin care se vede. Nu o pune într-un raport public până nu e reparată. Mai multe la <Link href="/contact#vulnerabilitate">Contact</Link>.</>, <>Send the vulnerability in private, <a href={REPO + '/security/advisories/new'} target="_blank" rel="noreferrer">through GitHub</a>, with the steps that show it. Do not put it in a public issue until it is fixed. More on the <Link href="/contact#vulnerabilitate">Contact</Link> page.</>)}</p><p className="doors"><Start /><Code /></p></Closing>
    </Site>
  )
}
