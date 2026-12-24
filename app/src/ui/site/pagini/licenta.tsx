import { LICENSE } from '../../public'
import { LICENCE } from '../legal'
import { lang, t } from '../lang'
import { Legal } from '../legal-page'

export default function License() {
  return <Legal path="/licenta" title={t('Ce ai voie _să faci_', 'What you _may do_')} text={t('Aproape orice. Thinkfold e open source, sub licența {LICENSE}: îl folosești gratuit, îl schimbi și îl dai mai departe.', 'Almost anything. Thinkfold is open source, under the {LICENSE} license: you use it for free, change it and pass it on.', { LICENSE })} body={LICENCE(lang())} />
}
