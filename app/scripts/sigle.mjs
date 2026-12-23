// Face src/ui/calendar/logos.ts, doar cu serviciile pe care le plătește lumea des: desene dintr-o culoare din pachetul
// simple-icons (CC0) și sigle color din src/ui/calendar/sigle/ (de pe svgl.app).
// Pachetul nu e dependență: `npm pack simple-icons`, dezarhivează, apoi `node scripts/sigle.mjs <folderul package>`.
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const from = process.argv[2]
if (!from) throw new Error('node scripts/sigle.mjs <folderul simple-icons>')
const PICK = `netflix youtube disneyplus primevideo hbomax hulu appletv crunchyroll paramountplus twitch mubi plex
spotify applemusic youtubemusic tidal deezer soundcloud audible
icloud googledrive onedrive dropbox apple appstore google googleplay
openai claude googlegemini microsoftcopilot perplexity githubcopilot cursor midjourney mistral grok lovable
github figma notion obsidian evernote todoist linear clickup asana trello slack zoom loom raycast canva adobe microsoft 1password bitwarden nordvpn protonvpn proton
vercel cloudflare aws namecheap godaddy hostinger hetzner digitalocean wordpress squarespace shopify webflow framer
playstation xbox steam epicgames orange vodafone
duolingo strava fitbit peloton garmin headspace coursera udemy skillshare
revolut paypal patreon substack medium x linkedin discord tinder glovo uber ubereats`.split(/\s+/)
/** Unde pătrățica în culoarea mărcii nu arată ca iconița aplicației. */
const LOOK = {
  netflix: ['#111111', '#e50914'], spotify: ['#141414', '#1ed760'], youtube: ['#ffffff', '#ff0000'], youtubemusic: ['#ffffff', '#ff0000'],
  notion: ['#ffffff', '#111111'], tidal: ['#111111', '#ffffff'], paypal: ['#ffffff', '#003087'],
}
/** Cele color, din fișiere: titlul și fundalul pătrățicii, dacă nu e alb. */
const COLOR = {
  disneyplus: ['Disney+'], primevideo: ['Prime Video'], hulu: ['Hulu', '#141414'], appstore: ['App Store'], onedrive: ['OneDrive'], googledrive: ['Google Drive'], google: ['Google'], googleplay: ['Google Play'],
  openai: ['ChatGPT'], googlegemini: ['Gemini'], microsoftcopilot: ['Microsoft Copilot'], midjourney: ['Midjourney'], mistral: ['Mistral'], grok: ['Grok'], lovable: ['Lovable'], figma: ['Figma', '#1e1e1e'], linear: ['Linear'], clickup: ['ClickUp'],
  asana: ['Asana'], trello: ['Trello'], slack: ['Slack'], loom: ['Loom'], raycast: ['Raycast', '#141414'], canva: ['Canva'], adobe: ['Adobe'], microsoft: ['Microsoft'], aws: ['AWS'], webflow: ['Webflow'], framer: ['Framer'], xbox: ['Xbox'], linkedin: ['LinkedIn'],
}
/** Un SVG ținut în repo nu are voie să ruleze sau să ceară ceva. */
const UNSAFE = /<script|<foreignObject|<image|<a[\s>]|<!ENTITY|@import|\son[a-z]+\s*=|href\s*=\s*["'](?!#)|url\(\s*["']?(?!#)/i
const ALIASES = { chatgpt: 'openai', disney: 'disneyplus', prime: 'primevideo', amazonprime: 'primevideo', office: 'microsoft', office365: 'microsoft', microsoft365: 'microsoft',
  photoshop: 'adobe', lightroom: 'adobe', creativecloud: 'adobe', gamepass: 'xbox', hbo: 'hbomax', gemini: 'googlegemini', copilot: 'githubcopilot', drive: 'googledrive', onepassword: '1password', twitter: 'x', ytmusic: 'youtubemusic', googleone: 'google', appleone: 'apple', psplus: 'playstation', epic: 'epicgames' }

const data = JSON.parse(readFileSync(path.join(from, 'data/simple-icons.json'), 'utf8'))
const slug = (i) => i.slug ?? i.title.toLowerCase().replaceAll('+', 'plus').replaceAll('.', 'dot').replaceAll('&', 'and').normalize('NFD').replace(/[^a-z0-9]/g, '')
const by = new Map(data.map((i) => [slug(i), i]))
const light = (hex) => [0, 2, 4].reduce((n, at, i) => n + parseInt(hex.slice(at, at + 2), 16) * [0.299, 0.587, 0.114][i], 0) > 160
const out = PICK.map((id) => {
  if (Object.hasOwn(COLOR, id)) {
    const [title, bg = '#ffffff'] = COLOR[id]
    const svg = readFileSync(new URL(`../src/ui/calendar/sigle/${id}.svg`, import.meta.url), 'utf8').trim()
    if (UNSAFE.test(svg)) throw new Error('Script sau legătură în afară: ' + id)
    return `  ${JSON.stringify(id)}: ${JSON.stringify([title, bg, '', svg])}, // ro` // desenul are cuvinte ca „in”, nu text
  }
  const it = by.get(id)
  if (!it) throw new Error('Nu există: ' + id)
  const d = readFileSync(path.join(from, 'icons', id + '.svg'), 'utf8').match(/ d="([^"]+)"/)[1]
  const [bg, fg] = LOOK[id] ?? ['#' + it.hex.toLowerCase(), light(it.hex) ? '#111111' : '#ffffff']
  // O culoare ca „#de3723” pare text românesc pentru tests/texte.test.ts.
  return `  ${JSON.stringify(id)}: ${JSON.stringify([it.title, bg, fg, d])},${/(de|ce)(\d| |$)/i.test(bg + ' ' + fg) ? ' // ro' : ''}`
})
const file = new URL('../src/ui/calendar/logos.ts', import.meta.url)
writeFileSync(file, `// Generat de scripts/sigle.mjs din simple-icons (CC0 1.0) și din ./sigle (svgl.app). Mărcile aparțin proprietarilor lor.
// fg e culoarea desenului din art; dacă e gol, art e un SVG întreg, color.
export const LOGOS: Record<string, [title: string, bg: string, fg: string, art: string]> = {
${out.join('\n')}
}
/** Alte nume sub care omul scrie același serviciu. */
export const ALIASES: Record<string, string> = ${JSON.stringify(ALIASES)}
`)
console.log(PICK.length, 'sigle')
