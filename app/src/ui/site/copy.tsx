import { Copy as Icon } from 'lucide-react'
import type { ReactNode } from 'react'
import { PROMPT } from '../public'
import { t } from './lang'

// Copierea propriu-zisă e în `site/public/site.js`. Fără JavaScript, textele se pot selecta.

const prompt = () => t(PROMPT.ro, PROMPT.en)
/** Ce spune `site.js` după un click. Stă în pagină, ca să fie în limba ei. */
const after = (done: string) => ({ 'data-done': done, 'data-fail': t('Textul e selectat. Apasă ⌘C sau Ctrl C.', 'The text is selected. Press ⌘C or Ctrl C.') })
const pasted = () => after(t('Copiat. Lipește-l în asistent.', 'Copied. Paste it into your assistant.'))

/** Mesajul de instalare, ca o foaie pe care o dai asistentului. */
export const Prompt = ({ children }: { children?: ReactNode }) => (
  <div className="prompt">
    <p className="to">{t('Pentru asistentul tău AI', 'For your AI assistant')}</p>
    <p className="say">{prompt()}</p>
    <div className="doors"><button type="button" className="btn ink"><Icon size={19} aria-hidden="true" />{t('Copiază mesajul', 'Copy the message')}</button>{children}</div>
    <p className="hint" role="status" {...pasted()}>{t('Merge în Claude Code, Codex, Cursor, OpenCode și în orice asistent care poate rula comenzi.', 'Works in Claude Code, Codex, Cursor, OpenCode and any assistant that can run commands.')}</p>
  </div>
)

/** Butonul scurt de copiere a promptului, pentru capătul paginilor. */
export const CopyPrompt = () => (
  <span className="copy-prompt">
    <button type="button" className="btn ink"><Icon size={19} aria-hidden="true" />{t('Copiază mesajul', 'Copy the message')}</button>
    <span className="hint" role="status" {...pasted()} />
    <span className="held unseen" aria-hidden="true">{prompt()}</span>
  </span>
)

/** O comandă de terminal, cu buton de copiere. */
export const Command = ({ text }: { text: string }) => (
  <div className="command">
    <code>{text}</code>
    <button type="button" aria-label={t('Copiază comanda {text}', 'Copy the command {text}', { text })}><Icon size={19} aria-hidden="true" /></button>
    <span role="status" {...after(t('Copiat.', 'Copied.'))} />
  </div>
)
