import { titled } from '../../../server/page-lang'
import { HomePage } from '../../../ui/lists'
export const generateMetadata = titled('Acasă', 'Home')
export default function Page() {
  return <HomePage />
}
