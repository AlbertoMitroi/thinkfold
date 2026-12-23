import { titled } from '../../../server/page-lang'
import { TalksPage } from '../../../ui/talk'
export const generateMetadata = titled('Conversații', 'Conversations')
export default function Page() {
  return <TalksPage />
}
