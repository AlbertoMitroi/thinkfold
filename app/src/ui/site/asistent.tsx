import { t } from './lang'
import { rich } from '../marks'

/** Asistenții pe care `thinkfold connect` îi conectează singur. */
export const ASSISTANTS = () => ['Claude Code', 'Claude Desktop', 'Codex', 'Cursor', 'OpenCode', 'VS Code', 'GitHub Copilot', 'Gemini CLI', 'Windsurf']

/** O discuție scurtă cu asistentul. E un exemplu și scrie asta sub ea. */
export const Chat = ({ note = t('Un exemplu. Cuvintele le alege asistentul tău.', 'An example. Your assistant chooses its own words.') }: { note?: string }) => (
  <figure className="chat">
    <p className="you">{t('Ce am notat despre maia?', 'What did I note about sourdough?')}</p>
    <p className="it">{rich(t('Că data viitoare pui mai puțină sare. Scrie în <1>Pâine cu maia</1>.', 'Use less salt next time. It is in <1>Sourdough bread</1>.'), [(c) => <u>{c}</u>])}</p>
    <p className="you">{t('Leag-o de rețetele de weekend.', 'Link it to the weekend recipes.')}</p>
    <p className="it">{t('Am pus legătura. Se vede și pe hartă.', 'Linked. You can see it on the map too.')}</p>
    <figcaption>{note}</figcaption>
  </figure>
)
