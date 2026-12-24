import { rich } from '../../marks'
import type { ReactNode } from 'react'
import { Link, id, t } from '../lang'
import { Torn, Under } from '../../ink'
import { Drawing } from '../art'
import { FakeQr } from '../art-produs'
import { Closing, Intro, Site } from '../chrome'
import { Command } from '../copy'
import { Arrow, Art, Box } from '../draw'
import { Ld, organization, trail, webpage } from '../ld'
import { Cards, Screen, Sec } from '../piese'
import { Shot } from '../shot'
import { Code, Start } from '../start'

const out = (href: string, text: ReactNode) => <a href={href} target="_blank" rel="noreferrer">{text}</a>

export default function Phone() {
  const how = id('cum-pornesti', 'how-to-start')
  return (
    <Site here="/telefon" close={false}>
      <Ld of={[organization(), webpage('/telefon'), trail('/telefon')]} />
      <Intro title={t('Notițele tale, _și pe telefon_', 'Your notes, _on your phone too_')} seed={5} art={<Drawing of="telefon" />} text={t('Da: deschizi pe telefon aplicația de pe calculatorul tău, de oriunde. Legătura trece prin rețeaua ta privată Tailscale și e criptată cap la cap.', 'Yes: you open the app from your computer on your phone, from anywhere. The connection goes over your private Tailscale network and is end-to-end encrypted.')}>
        <div className="doors"><a href={`#${how}`} className="btn ink">{t('Cum pornești', 'How to start')}</a><Code /></div>
      </Intro>
      <div className="paper">
        <Sec id={id('ai-nevoie', 'you-need')} wide title={rich(t('Ai nevoie de <1>trei lucruri</1>', 'You need <1>three things</1>'), [(c) => <Under color="var(--leaf)" seed={3}>{c}</Under>])} lead={t('Thinkfold rămâne pe calculator. Telefonul doar îl deschide.', 'Thinkfold stays on your computer. The phone only opens it.')}>
          <Cards min={270} list={[
            { name: t('Calculatorul pornit', 'The computer on'), tint: 'yellow', text: <p>{t('Treaz și cu Thinkfold instalat. Dacă doarme, telefonul nu are ce deschide.', 'Awake, with Thinkfold installed. If it is asleep, the phone has nothing to open.')}</p> },
            { name: t('Tailscale pe amândouă', 'Tailscale on both'), tint: 'blue', text: <p>{out('https://tailscale.com/docs/install', 'Tailscale')} {t('instalat pe calculator și pe telefon, cu același cont.', 'installed on the computer and the phone, with the same account.')}</p> },
            { name: t('MagicDNS și HTTPS', 'MagicDNS and HTTPS'), tint: 'green', text: <p>{rich(t('Pornite în setările Tailscale, cu <1>certificatele HTTPS</1>.', 'Turned on in the Tailscale settings, with <1>HTTPS certificates</1>.'), [(c) => out('https://tailscale.com/docs/how-to/set-up-https-certificates', c)])}</p> },
          ]} />
        </Sec>

        <Torn seed={8} />
        <Sec id={how} title={rich(t('Cum <1>pornești?</1>', 'How do you <1>start?</1>'), [(c) => <Under color="var(--sun)" seed={4}>{c}</Under>])} lead={t('Cinci pași, o singură comandă.', 'Five steps, one command.')} aside={<Shot of="telefon" alt={t('Thinkfold în browserul unui telefon.', 'Thinkfold in a phone’s browser.')} note={t('Aceeași aplicație, pe telefon.', 'The same app, on a phone.')} narrow />}>
          <ol className="p-steps p-solo">
            <li><div><h3>{t('Instalezi Tailscale pe amândouă', 'Install Tailscale on both')}</h3><p>{t('Intri pe calculator și pe telefon cu același cont.', 'Sign in on the computer and the phone with the same account.')}</p></div></li>
            <li><div><h3>{t('Pornești MagicDNS și HTTPS', 'Turn on MagicDNS and HTTPS')}</h3><p>{t('Sunt în setările Tailscale, de pe site-ul lor.', 'Both are in the Tailscale settings on their website.')}</p></div></li>
            <li><div><h3>{t('Scrii pe calculator comanda', 'Run the command on your computer')}</h3><Command text="thinkfold phone on" /><p>{t('Dacă lipsește ceva din Tailscale, îți spune ce.', 'If something is missing in Tailscale, it tells you what.')}</p>
              <Screen title={t('Ce apare în terminal (exemplu)', 'What the terminal shows (example)')}>
                <FakeQr />{rich(t('Scanează cu telefonul, sau deschide https://calculatorul-meu.retea.ts.net și scrie codul <1/>.\nMerge cel mult zece minute. Telefonul are nevoie de Tailscale pornit, pe același cont, iar calculatorul trebuie să fie pornit.', 'Scan with your phone, or open https://my-computer.network.ts.net and type the code <1/>.\nIt works for ten minutes at most. Your phone needs Tailscale on, with the same account, and the computer has to be on.'), [() => <b>ABCD-2345</b>])}
              </Screen>
            </div></li>
            <li><div><h3>{t('Scanezi codul cu telefonul', 'Scan the code with your phone')}</h3><p>{t('Sau deschizi adresa și scrii codul scurt. Ambele merg cel mult zece minute.', 'Or open the address and type the short code. Both work for up to ten minutes.')}</p></div></li>
            <li><div><h3>{t('O pui pe ecranul principal', 'Add it to your home screen')}</h3><p>{t('Din meniul browserului, ca pe o aplicație.', 'From the browser menu, like an app.')}</p></div></li>
          </ol>
          <p>{rich(t('Alt cod ceri cu <1/>, iar accesul îl oprești cu <2/>.', 'Get a new code with <1/>, and turn access off with <2/>.'), [() => <code>thinkfold phone code</code>, () => <code>thinkfold phone off</code>])}</p>
        </Sec>

        <Torn seed={10} />
        <Sec id={id('drumul', 'the-path')} wide title={rich(t('Pe unde trece <1>o notiță?</1>', 'Which way does <1>a note travel?</1>'), [(c) => <Under color="var(--marker)" seed={5}>{c}</Under>])} lead={t('Notițele nu se mută nicăieri. Stau pe calculator, iar telefonul doar le deschide. La noi nu ajunge nimic, pentru că nu avem niciun server pe drum.', 'Your notes do not move anywhere. They stay on the computer and the phone only opens them. Nothing reaches us, because we have no server along the way.')}>
          <div className="road" role="img" aria-label={t('Telefonul cere notița prin legătura criptată Tailscale. Calculatorul o citește din folderul tău și o trimite înapoi pe același drum.', 'The phone asks for the note over the encrypted Tailscale connection. The computer reads it from your folder and sends it back the same way.')}>
            <Art box="0 0 900 170">
              <Box x={16} y={40} w={200} h={92} fill="#d5f2df" text={t('telefonul tău', 'your phone')} seed={3} size={20} />
              <Box x={322} y={52} w={256} h={68} fill="#cfe3ff" text={t('legătură criptată', 'encrypted link')} seed={5} size={20} />
              <Box x={684} y={40} w={200} h={92} fill="#ffe9ab" text={t('calculatorul tău', 'your computer')} seed={7} size={20} />
              <Arrow d="M226 78Q268 66 310 78" tip="M310 78l-13 -7M310 78l-12 9M226 78l13 -9M226 78l12 7" /><Arrow d="M588 78Q632 66 674 78" tip="M674 78l-13 -7M674 78l-12 9M588 78l13 -9M588 78l12 7" />
            </Art>
          </div>
          <ol className="road-steps" aria-hidden="true"><li>{t('Telefonul cere notița.', 'The phone asks for the note.')}</li><li>{t('Cererea trece criptată prin Tailscale.', 'The request goes through Tailscale, encrypted.')}</li><li>{t('Calculatorul răspunde din folderul tău.', 'The computer answers from your folder.')}</li></ol>
        </Sec>

        <Torn seed={14} />
        <Sec id={id('cat-de-sigur')} wide title={rich(t('Cât de <1>sigur e?</1>', 'How <1>safe is it?</1>'), [(c) => <Under color="var(--sun)" seed={6}>{c}</Under>])} lead={t('Trei bariere, una după alta.', 'Three barriers, one after another.')}>
          <Cards list={[
            { name: t('Criptat cap la cap', 'End-to-end encrypted'), tint: 'blue', text: <p>{rich(t('Tailscale folosește {out}, iar cheile rămân pe dispozitivele tale. Nici când datele trec printr-un server de-al lor, ei nu le pot citi.', 'Tailscale uses {out}, and the keys stay on your devices. Even when data passes through one of their servers, they cannot read it.'), [], { out: out('https://tailscale.com/docs/concepts/tailscale-encryption', 'WireGuard') })}</p> },
            { name: t('Doar în rețeaua ta', 'Only on your network'), tint: 'green', text: <p>{rich(t('Thinkfold folosește {out}, care arată pagina numai dispozitivelor din rețea. Varianta care publică pe internet, Funnel, nu o pornește.', 'Thinkfold uses {out}, which shows the page only to devices on your network. It does not turn on Funnel, the option that publishes to the internet.'), [], { out: out('https://tailscale.com/docs/features/tailscale-serve', 'Tailscale Serve') })}</p> },
            { name: t('Doar contul tău, cu un cod', 'Only your account, with a code'), tint: 'violet', text: <p>{t('Dacă ai invitat și alți oameni în rețea, Thinkfold îi refuză. Iar fiecare telefon intră întâi cu un cod luat de pe calculator.', 'If you have invited other people to your network, Thinkfold turns them away. And every phone first signs in with a code taken from the computer.')}</p> },
          ]} />
        </Sec>

        <Sec id={id('ce-vede-tailscale', 'what-tailscale-sees')} title={rich(t('Ce vede totuși <1>Tailscale?</1>', 'What does <1>Tailscale see?</1>'), [(c) => <Under color="var(--marker)" seed={7}>{c}</Under>])}>
          <p>{rich(t('Numele dispozitivelor, <1>adresele lor IP și care se conectează între ele</1>. Nu vede ce scrii.', 'Device names, <1>their IP addresses and which ones connect to each other</1>. It does not see what you write.'), [(c) => out('https://tailscale.com/security', c)])}</p>
          <p>{rich(t('Mai e un amănunt. Ca pagina să aibă HTTPS, numele calculatorului ajunge într-un <1>registru public de certificate</1>. Cine îl vede nu poate intra, dar dacă numele spune ceva despre tine, schimbă-l în Tailscale înainte să pornești.', 'One more detail. For the page to have HTTPS, the computer’s name goes into a <1>public certificate log</1>. Seeing it does not let anyone in, but if the name says something about you, change it in Tailscale before you start.'), [(c) => out('https://tailscale.com/docs/how-to/set-up-https-certificates', c)])}</p>
          <h3 className="p-h3" id={id('ce-e-tailscale', 'what-is-tailscale')}>{t('Ce e Tailscale?', 'What is Tailscale?')}</h3>
          <p>{rich(t('Un serviciu separat, făcut de altă firmă, care leagă dispozitivele tale într-o rețea doar a lor. Are cont propriu și reguli proprii, iar pentru uz personal are <1>un plan gratuit</1>. Thinkfold nu îl conține și nu câștigă nimic din el.', 'A separate service, made by another company, that joins your devices into a network of their own. It has its own account and terms, and for personal use it has <1>a free plan</1>. Thinkfold does not include it and earns nothing from it.'), [(c) => out('https://tailscale.com/pricing', c)])}</p>
        </Sec>

        <Sec id={id('ce-trebuie-sa-stii', 'troubleshooting')} title={rich(t('Dacă <1>ceva nu merge</1>', 'If <1>something fails</1>'), [(c) => <Under color="var(--red)" seed={8}>{c}</Under>])} lead={t('Și ce să faci când pierzi telefonul.', 'And what to do if you lose your phone.')}>
          <details className="p-faq"><summary>{t('Telefonul nu deschide pagina', 'The phone does not open the page')}</summary><div><p>{t('Verifică dacă Tailscale e pornit pe ambele, cu același cont, și dacă nu a adormit calculatorul. Pe telefon ai nevoie de internet: nu păstrăm acolo o copie a notițelor.', 'Check that Tailscale is on for both, with the same account, and that the computer is not asleep. The phone needs internet: no copy of your notes is kept there.')}</p></div></details>
          <details className="p-faq"><summary>{t('Codul nu mai merge', 'The code no longer works')}</summary><div><p>{t('Codul ține cel mult zece minute. Ceri altul cu:', 'A code lasts ten minutes at most. Get a new one with:')}</p><Command text="thinkfold phone code" /></div></details>
          <details className="p-faq"><summary>{t('Am pierdut telefonul', 'I lost my phone')}</summary><div><p>{t('Comanda scoate toate telefoanele și browserele. Apoi îl ștergi și din contul Tailscale.', 'This command signs out every phone and browser. Then remove the phone from your Tailscale account too.')}</p><Command text="thinkfold lock" /></div></details>
          <details className="p-faq"><summary>{t('Cineva îmi ia telefonul deblocat', 'Someone takes my unlocked phone')}</summary><div><p>{t('Poate deschide notițele, ca pe orice altă aplicație. Pune-i un cod de blocare.', 'They can open your notes, like any other app. Set a screen lock.')}</p></div></details>
          <p>{rich(t('La serviciu, accesul de pe telefon se poate opri pentru toată lumea: vezi <1>Pentru firme</1>.', 'At work, phone access can be turned off for everyone: see <1>For companies</1>.'), [(c) => <Link href="/firme#politici">{c}</Link>])}</p>
        </Sec>
      </div>
      <Closing title={t('Întâi _pe calculator._', 'First, _on your computer._')}><p>{t('Telefonul se conectează la un Thinkfold instalat. Instalarea ia un mesaj sau două comenzi.', 'The phone connects to an installed Thinkfold. Installing takes one message or two commands.')}</p><p className="doors"><Start /><Code /></p></Closing>
    </Site>
  )
}
