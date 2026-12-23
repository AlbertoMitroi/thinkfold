import { api } from './api'
import { today } from './vault'

export function download(data: Blob, name: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(data)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000)
}
/** Tot ce ai în Thinkfold, într-o arhivă. */
export async function saveAll() {
  window.dispatchEvent(new Event('tf:flush'))
  download(await api.save(), `Thinkfold ${today()}.zip`)
}
