// Ține locul lui `ui/computer.tsx`: în browser nu există calculator de legat, deci spunem ce face aplicația instalată.
import type { ReactNode } from 'react'
import { t } from '../src/core/lang'
export { Journal } from '../src/ui/computer'

const Installed = ({ title, children }: { title: string; children: ReactNode }) => (
  <section>
    <div>
      <h2>{title}</h2>
      <p className="hint"><b>{t('În aplicația instalată.', 'In the installed app.')}</b> {children}</p>
    </div>
  </section>
)

export const Assistants = () => (
  <>
    <Installed title={t('Asistenți AI', 'AI assistants')}>{t('Claude, Codex, Cursor și alții caută, citesc și scriu în notițele tale prin MCP, iar conversațiile din Claude Code și Codex le aduci direct aici. În demo nu e conectat niciun asistent.', 'Claude, Codex, Cursor and others search, read and write your notes through MCP, and you can bring in your Claude Code and Codex conversations. No assistant is connected in the demo.')}</Installed>
    <Installed title={t('Folder pe disc', 'Folder on disk')}>{t('Notițele sunt fișiere Markdown și Excalidraw într-un folder al tău, pe care îl deschizi și cu alte programe. Aici stau doar în pagină.', 'Your notes are Markdown and Excalidraw files in a folder of yours, which other programs can open too. Here they only live in this page.')}</Installed>
  </>
)
export const Phone = () => <Installed title={t('Pe telefon', 'On your phone')}>{t('Deschizi aceleași notițe de pe telefon, prin rețeaua ta Tailscale, criptat și fără nimic deschis spre internet.', 'You open the same notes on your phone through your own Tailscale network, encrypted, with nothing exposed to the internet.')}</Installed>
