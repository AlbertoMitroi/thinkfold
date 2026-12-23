import { titled } from '../../../server/page-lang'
import { SettingsPage } from '../../../ui/settings'
export const generateMetadata = titled('Setări', 'Settings')
export default function Page() {
  return <SettingsPage />
}
