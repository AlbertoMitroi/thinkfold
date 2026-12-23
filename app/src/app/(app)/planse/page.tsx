import { titled } from '../../../server/page-lang'
import { BoardsPage } from '../../../ui/lists'
export const generateMetadata = titled('Planșe', 'Boards')
export default function Page() {
  return <BoardsPage />
}
