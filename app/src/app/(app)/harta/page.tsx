import { titled } from '../../../server/page-lang'
import { MapPage } from '../../../ui/map'
export const generateMetadata = titled('Harta', 'Map')
export default function Page() {
  return <MapPage />
}
