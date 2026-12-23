import { titled } from '../../../server/page-lang'
import { TodosPage } from '../../../ui/todos'
export const generateMetadata = titled('De făcut', 'To do')
export default function Page() {
  return <TodosPage />
}
