import { t } from '../src/core/lang'

/** Ce scrie pagina demo-ului până îi pornește scriptul. Stă aici ca să treacă prin dicționar. */
export const opening = () => [t('Se deschide demo-ul…', 'Opening the demo…'), t('Demo-ul are nevoie de JavaScript.', 'The demo needs JavaScript.')] as const
