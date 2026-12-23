import { Menu as Icon, X } from 'lucide-react'
import type { ReactNode } from 'react'

/** Meniul de pe telefon. E un `<details>`, deci se deschide și fără JavaScript. `site.js` îl închide cu Escape sau cu un click alături. */
export const Menu = ({ label, children }: { label: string; children: ReactNode }) => (
  <details className="site-menu">
    <summary aria-label={label}><Icon size={24} aria-hidden="true" /><X size={24} aria-hidden="true" /></summary>
    <nav aria-label={label}>{children}</nav>
  </details>
)
