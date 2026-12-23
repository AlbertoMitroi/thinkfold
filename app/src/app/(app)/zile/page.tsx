import { titled } from '../../../server/page-lang'
import { DaysPage } from '../../../ui/days'
export const generateMetadata = titled('Zile', 'Days')
export default function Page() {
  return <DaysPage />
}
