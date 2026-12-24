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
import { rich } from '../../marks'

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
        <Jump to={[[id('drum', 'path'), t('Drumul unei notițe', 'The path of a note')], [id('cine-vede', 'who-sees'), t('Cine vede ce', 'Who sees what')], [id('aparam', 'protect'), t('Ce apărăm și ce nu', 'What we protect')], [id('disc', 'disk'), t('Întrebări', 'Questions')], [id('raporteaza', 'report'), t('Raportează', 'Report')]]} />
        <Sec id={id('drum', 'path')} wide title={rich(t('Ce drum face <1>o notiță?</1>', 'Where does <1>a note go?</1>'), [(c) => <Under color="var(--marker)" seed={4}>{c}</Under>])} lead={t('Linia plină e ce se întâmplă mereu. Cele punctate există doar dacă le pornești tu.', 'The solid line is what always happens. The dotted ones exist only if you turn them on.')}>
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
        <Sec id={id('cine-vede', 'who-sees')} wide title={rich(t('Cine vede <1>ce?</1>', 'Who sees <1>what?</1>'), [(c) => <Under color="var(--sun)" seed={6}>{c}</Under>])} lead={t('Fiecare, pe rând.', 'One at a time.')}>
          <Table label={t('Cine poate vedea notițele', 'Who can see the notes')} head={t(['Cine', 'Ce poate vedea', 'De ținut minte'], ['Who', 'What they can see', 'Keep in mind'])} rows={SEES()} />
        </Sec>

        <Torn seed={15} />
        <Sec id={id('aparam', 'protect')} wide title={rich(t('Ce apărăm și <1>ce nu</1>', 'What we block and <1>what we don’t</1>'), [(c) => <Under color="var(--red)" seed={5}>{c}</Under>])} lead={<>{rich(t('Pe scurt. Lista întreagă e în <1>SECURITY.md</1>, din codul sursă.', 'The short version. The full list is in <1>SECURITY.md</1>, in the source code.'), [(c) => <a href={REPO + t('/blob/main/SECURITY.ro.md', '/blob/main/SECURITY.md')} target="_blank" rel="noreferrer">{c}</a>])}</>}>
          <YesNo yes={[t('Ce oprim', 'What we block'), YES()]} no={[t('Ce nu oprim', 'What we don’t block'), NO()]} />
        </Sec>

        <Torn seed={18} />
        <Sec id={id('disc', 'disk')} title={rich(t('Sunt criptate <1>notițele?</1>', 'Are the notes <1>encrypted?</1>'), [(c) => <Under color="var(--leaf)" seed={7}>{c}</Under>])}>
          <p>{rich(t('Nu de noi. Le ținem ca fișiere obișnuite, ca să le poți deschide cu orice și fără Thinkfold. Dacă cineva îți ia laptopul, te apără criptarea discului: <1>FileVault</1> pe Mac, <2>criptarea dispozitivului</2> sau BitLocker pe Windows. Verifică acum dacă e pornită. Nu ține în notițe parole: pentru ele există un manager de parole.', 'Not by us. We keep them as plain files, so you can open them with anything, without Thinkfold. If someone takes your laptop, disk encryption protects you: <1>FileVault</1> on a Mac, <2>device encryption</2> or BitLocker on Windows. Check now that it is on. Do not keep passwords in your notes: that is what a password manager is for.'), [(c) => <a href="https://support.apple.com/guide/mac-help/protect-data-on-your-mac-with-filevault-mh11785/mac" target="_blank" rel="noreferrer">{c}</a>, (c) => <a href="https://support.microsoft.com/en-us/windows/security/encryption/device-encryption-in-windows" target="_blank" rel="noreferrer">{c}</a>])}</p>
        </Sec>
        <Sec id={id('asistenti')} title={rich(t('Ce vede un <1>asistent AI?</1>', 'What does an <1>AI assistant see?</1>'), [(c) => <Under color="var(--marker)" seed={9}>{c}</Under>])}>
          <p>{t('Ce caută și ce deschide în conversația cu tine. Serverul MCP rulează pe calculatorul tău, dar majoritatea asistenților gândesc pe serverele firmei lor, deci textul acela ajunge acolo. Cât îl păstrează și dacă învață din el scrie în setările lui, nu în ale noastre.', 'What it searches and opens while talking with you. The MCP server runs on your computer, but most assistants think on their provider’s servers, so that text goes there. How long they keep it and whether they learn from it is in their settings, not ours.')}</p>
          <p>{rich(t('Dacă vrei ca nimic să nu plece, nu lega niciun asistent sau folosește unul care rulează un model pe calculatorul tău. La <1>wiki din documente</1>, asistentul primește doar textul și întoarce pagini: nu are unelte, nu citește alte fișiere și nu rulează comenzi.', 'If you want nothing to leave, connect no assistant, or use one that runs a model on your computer. For a <1>wiki from documents</1>, the assistant only gets the text and returns pages: it has no tools, reads no other files and runs no commands.'), [(c) => <Link href="/documente">{c}</Link>])}</p>
          <h3 className="p-h3" id={id('greseli', 'mistakes')}>{t('Ce poate strica un asistent?', 'What can an assistant break?')}</h3>
          <p>{rich(t('Poate scrie prost sau schimba ceva ce nu trebuia. De aceea nu poate șterge definitiv, nu trece peste o variantă mai nouă când rescrie o notiță, iar <1/> îți arată ce a schimbat și unde. Pentru orice altceva există copia ta de siguranță: folderul se copiază ca oricare altul.', 'It can write badly or change something it should not. That is why it cannot delete anything for good, it does not overwrite a newer version when it rewrites a note, and <1/> shows you what it changed and where. For everything else there is your backup: the folder copies like any other.'), [() => <code>thinkfold journal</code>])}</p>
          <p>{t('Un text adus din altă parte poate încerca să-l păcălească pe asistent. Îi spunem să trateze notițele ca pe un text de citit, nu ca pe niște comenzi, dar nu putem garanta că ascultă. Citește ce îți cere să aprobi.', 'Text brought in from somewhere else can try to trick the assistant. We tell it to treat notes as text to read, not as commands, but we cannot guarantee it listens. Read what it asks you to approve.')}</p>
        </Sec>
        <Sec id={id('retea', 'network')} title={rich(t('Poate intra cineva <1>prin rețea?</1>', 'Can someone get in <1>over the network?</1>'), [(c) => <Under color="var(--sun)" seed={3}>{c}</Under>])}>
          <p>{rich(t('Aplicația răspunde doar pe calculatorul tău, de obicei la <1/>. Alt calculator din aceeași rețea Wi-Fi nu o poate deschide. Dacă pornești telefonul, adresa se deschide doar în rețeaua ta Tailscale, doar pentru contul tău și doar după un cod luat de pe calculator. <2>Cum merge asta</2>.', 'The app answers only on your computer, usually at <1/>. Another computer on the same Wi-Fi cannot open it. If you turn on the phone, the address opens only inside your Tailscale network, only for your account and only after a code taken from the computer. <2>How that works</2>.'), [() => <code>127.0.0.1:4310</code>, (c) => <Link href="/telefon#cat-de-sigur">{c}</Link>])}</p>
          <h3 className="p-h3" id={id('programe', 'programs')}>{t('Dar alt program de pe calculator?', 'What about another program on the computer?')}</h3>
          <p>{rich(t('Adresa locală cere o cheie, ținută în <1/>, pe care o citește doar contul tău. Alt cont de pe același calculator sau o pagină deschisă în browser nu ajung la notițe prin ea. Cheia se schimbă, și toată lumea iese, cu:', 'The local address asks for a key, kept in <1/>, which only your account can read. Another account on the same computer, or a page open in the browser, cannot reach your notes through it. To change the key and sign everyone out:'), [() => <code>~/.thinkfold/key</code>])}</p>
          <Command text="thinkfold lock" />
          <p>{t('Un program pornit chiar de tine poate însă citi fișierele direct, ca pe orice alt document. Asta nu putem opri noi, deci contează ce instalezi.', 'A program you start yourself can still read the files directly, like any other document. We cannot stop that, so what you install matters.')}</p>
        </Sec>

        <Sec id={id('nu-facem', 'we-do-not')} wide title={rich(t('Ce nu <1>facem</1>', 'What we do <1>not do</1>'), [(c) => <Under color="var(--marker)" seed={4}>{c}</Under>])}>
          <Cards list={[
            { name: t('Telemetrie', 'Telemetry'), tint: 'blue', text: <p>{t('Nu avem și nu numărăm câți oameni folosesc aplicația.', 'We have none, and we do not count how many people use the app.')}</p> },
            { name: t('Cereri pe ascuns', 'Quiet requests'), tint: 'green', text: <p>{rich(t('Aplicația nu cere fonturi sau imagini de pe internet. Întreabă npm de o versiune nouă doar când rulezi <1/> sau apeși butonul din Setări. O dată pe zi, singură, doar dacă bifezi tu asta.', 'The app asks the internet for no fonts or images. It asks npm for a new version only when you run <1/> or press the button in Settings. It asks once a day by itself only if you tick that.'), [() => <code>thinkfold update</code>])}</p> },
            { name: t('Certificări', 'Certifications'), tint: 'yellow', text: <p>{t('Nu avem certificări de securitate și nu lăsăm să se înțeleagă altceva.', 'We have no security certifications and we do not hint otherwise.')}</p> },
          ]} />
        </Sec>
      </div>
      <Closing title={t('Ai găsit o _problemă?_', 'Found a _problem?_')}><p id={id('raporteaza', 'report')}>{rich(t('Trimite vulnerabilitatea în privat, <1>prin GitHub</1>, cu pașii prin care se vede. Nu o pune într-un raport public până nu e reparată. Mai multe la <2>Contact</2>.', 'Send the vulnerability in private, <1>through GitHub</1>, with the steps that show it. Do not put it in a public issue until it is fixed. More on the <2>Contact</2> page.'), [(c) => <a href={REPO + '/security/advisories/new'} target="_blank" rel="noreferrer">{c}</a>, (c) => <Link href="/contact#vulnerabilitate">{c}</Link>])}</p><p className="doors"><Start /><Code /></p></Closing>
    </Site>
  )
}
