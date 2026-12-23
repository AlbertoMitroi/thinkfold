import { titled } from '../../../server/page-lang'
import { NotesPage } from '../../../ui/lists'
export const generateMetadata = titled('Notițe', 'Notes')
export default function Page() {
  return <NotesPage />
}
