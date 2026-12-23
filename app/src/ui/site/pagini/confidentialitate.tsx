import { PRIVACY } from '../legal'
import { lang, t } from '../lang'
import { Legal } from '../legal-page'

export default function Privacy() {
  return <Legal path="/confidentialitate" title={t('Ce știm _despre tine_', 'What we know _about you_')} text={t('Thinkfold nu adună date despre tine: aplicația rulează la tine și nu ne trimite nimic, iar site-ul nu te urmărește. Mai jos e și ce văd serviciile altora.', 'Thinkfold collects no data about you: the app runs on your computer and sends us nothing, and this site does not track you. Below is also what other services see.')} body={PRIVACY(lang())} />
}
