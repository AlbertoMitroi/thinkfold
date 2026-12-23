import { t as tr } from './lang'
import { clip, isTag, maskCode, nameProblem } from './doc'

/** O conversație cu un asistent, din orice sursă, gata de pus într-o notiță. */
export interface Turn { who: 'eu' | 'ai'; text: string; at?: string }
export interface Conversation { id: string; source: Source; title: string; project: string; turns: Turn[] }
export type Source = 'claude-code' | 'codex' | 'chatgpt' | 'claude'
export const SOURCES: Record<Source, string> = { 'claude-code': 'Claude Code', codex: 'Codex', chatgpt: 'ChatGPT', claude: 'Claude' }

type Any = Record<string, any>
const parse = (line: string): Any | null => { try { return JSON.parse(line) } catch { return null } }

/** Textul pus de programe în jurul mesajului, nu de om. */
const NOISE = /<(system-reminder|task-notification|command-(?:name|message|args)|local-command-(?:stdout|caveat)|bash-(?:stdout|stderr)|artifact-[a-z-]+|environment_context|user_instructions|heartbeat|guardian_[a-z_]+|hook_prompt|turn_aborted|recommended_plugins|skill|preview-annotation-context|launch-selected-element|ci-monitor-event|side-sessions-event|image)\b[^>]*>[\s\S]*?<\/\1>|<artifact-content-authored-by-others\/>/g
const human = (t: string) => t.replace(NOISE, '').replace(/<\/?(?:pasted_content|bash-input)[^>]*>/g, '').trim()

/** Parole, chei și jetoane care au ajuns într-o conversație nu au ce căuta într-o notiță. */
const KEYS: RegExp[] = [
  /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?(?:-----END [A-Z ]*PRIVATE KEY-----|$)/g,
  /\b(?:sk|pk|rk)[-_](?:ant-|proj-|live[-_]|test[-_])?[A-Za-z0-9_-]{16,}/g,
  /\b(?:gh[pousr]_[A-Za-z0-9]{20,}|github_pat_\w{20,}|glpat-[\w-]{16,}|xox[abeprs]-[\w-]{10,}|AKIA[0-9A-Z]{16}|AIza[\w-]{30,}|ya29\.[\w-]{20,}|GOCSPX-[\w-]{20,}|npm_[A-Za-z0-9]{30,}|vc[pk]_[A-Za-z0-9]{20,}|phx_\w{20,}|whsec_\w{20,}|SG\.[\w-]{16,}\.[\w-]{16,}|pit-[0-9a-f-]{30,})/g,
  /\beyJ[\w-]{10,}\.[\w-]{10,}\.[\w-]{5,}/g,
  /(?<=\bBearer )[\w.~+/-]{16,}=*/g,
  /(?<=:\/\/[^\s:@/]{1,80}:)[^\s@/]{3,}(?=@)/g,
  /(?<=\b[\w-]{0,40}(?:password|passwd|parola|secret|token|api[_-]?key|private[_-]?key)["']?\s{0,3}[:=]\s{0,3}["']?)(?=[^\s"',;]*[\d!@#$%^&*])[^\s"',;<>(){}[\]]{8,}/gi,
]
export function hush(text: string) {
  let found = 0
  let out = text
  for (const k of KEYS) out = out.replace(k, () => { found++; return tr('[secret scos la import]', '[secret removed on import]') })
  return { text: out, found }
}

/** Adună rândurile unui fișier JSONL. Fișierele pot avea sute de MB, deci se citesc pe rând. */
export interface Reader { push(line: string): void; done(): Conversation | null }

const last = (path: string) => path.replace(/[\\/]+$/, '').split(/[\\/]/).pop() ?? ''
/** Numele proiectului, nu al worktree-ului temporar din el. */
const projectOf = (cwd: string) => (/[\\/](?:private[\\/])?tmp[\\/]/.test(cwd) ? '' : last(cwd.replace(/[\\/]\.claude[\\/]worktrees[\\/].*$/, '')))

function gather(id: string, source: Source) {
  const talk: Conversation = { id, source, title: '', project: '', turns: [] }
  return {
    talk,
    add(who: Turn['who'], text: string, at?: string) {
      const t = text.trim()
      if (!t) return
      const was = talk.turns.at(-1)
      if (was?.who === who) { if (was.text !== t) was.text += '\n\n' + t } else talk.turns.push({ who, text: t, at })
    },
    /** O conversație fără niciun cuvânt al omului nu e a lui. */
    done: () => (talk.id && talk.turns.some((t) => t.who === 'eu') ? talk : null),
  }
}

export function claudeCode(file: string): Reader {
  const g = gather(last(file).replace(/\.jsonl$/, ''), 'claude-code')
  return {
    push(line) {
      if (!/"type":"(?:user|assistant|custom-title|ai-title|summary)"/.test(line)) return
      const o = parse(line)
      if (!o) return
      if (o.type === 'custom-title' || o.type === 'ai-title' || o.type === 'summary') { g.talk.title = String(o.customTitle ?? o.aiTitle ?? o.summary ?? g.talk.title); return }
      if (o.isSidechain || o.isMeta || o.isCompactSummary || (o.type !== 'user' && o.type !== 'assistant')) return
      if (o.type === 'user' && o.turnOrigin && o.turnOrigin !== 'human') return
      if (o.cwd && !g.talk.project) g.talk.project = projectOf(o.cwd)
      const c = o.message?.content
      const text = typeof c === 'string' ? c : Array.isArray(c) ? c.filter((b) => b.type === 'text').map((b) => b.text).join('\n\n') : ''
      g.add(o.type === 'user' ? 'eu' : 'ai', o.type === 'user' ? human(text) : text, o.timestamp)
    },
    done: g.done,
  }
}

/** `exec` înseamnă pornit de un script sau de alt asistent, nu de om. */
export function codex(titles: Map<string, string> = new Map(), exec = false): Reader {
  const g = gather('', 'codex')
  let skip = false
  return {
    push(line) {
      if (skip || !/"type":"(?:session_meta|message)"/.test(line.slice(0, 400))) return
      const o = parse(line)
      const p = o?.payload
      if (!p) return
      if (o.type === 'session_meta') {
        if (g.talk.id) return
        g.talk.id = String(p.id ?? '')
        g.talk.title = titles.get(g.talk.id) ?? ''
        g.talk.project = projectOf(String(p.cwd ?? ''))
        skip = typeof p.source === 'object' || (p.source === 'exec' && !exec)
        return
      }
      if (p.type !== 'message' || (p.role !== 'user' && p.role !== 'assistant')) return
      const text = (p.content ?? []).map((b: Any) => b.text ?? '').filter((t: string) => !/^\s*# AGENTS\.md instructions/.test(t)).join('\n\n')
      g.add(p.role === 'user' ? 'eu' : 'ai', p.role === 'user' ? human(text) : text, o.timestamp)
    },
    done: () => (skip ? null : g.done()),
  }
}

/** `conversations.json` din exportul ChatGPT: un arbore, din care contează ramura afișată la final. */
function chatgpt(c: Any): Conversation | null {
  const g = gather(String(c.conversation_id ?? c.id ?? ''), 'chatgpt')
  g.talk.title = String(c.title ?? '')
  const path: Any[] = []
  const seen = new Set<string>()
  for (let at = c.current_node; at && c.mapping?.[at] && !seen.has(at); at = c.mapping[at].parent) { seen.add(at); path.unshift(c.mapping[at]) }
  for (const { message: m } of path) {
    if (!m || m.metadata?.is_visually_hidden_from_conversation || m.recipient && m.recipient !== 'all') continue
    const role = m.author?.role
    const text = (m.content?.content_type === 'text' || m.content?.content_type === 'multimodal_text' ? m.content.parts ?? [] : []).filter((x: unknown) => typeof x === 'string').join('\n\n')
    if (role === 'user' || role === 'assistant') g.add(role === 'user' ? 'eu' : 'ai', text, stamp(m.create_time ?? c.create_time))
  }
  return g.done()
}
const stamp = (s: unknown) => (typeof s === 'number' && s > 0 ? new Date(s * 1000).toISOString() : undefined)

/** `conversations.json` din exportul Claude. */
function claude(c: Any): Conversation | null {
  const g = gather(String(c.uuid ?? ''), 'claude')
  g.talk.title = String(c.name ?? '')
  for (const m of c.chat_messages ?? []) {
    const text = (m.content ?? []).filter((b: Any) => b.type === 'text').map((b: Any) => b.text).join('\n\n') || m.text || ''
    g.add(m.sender === 'human' ? 'eu' : 'ai', m.sender === 'human' ? human(text) : text, m.created_at)
  }
  return g.done()
}

/** Un export descărcat. Recunoaște singur din ce aplicație vine. */
export function exported(json: unknown): Conversation[] {
  if (!Array.isArray(json)) return []
  return json.flatMap((c) => (c?.mapping ? chatgpt(c) : c?.chat_messages ? claude(c) : null) ?? [])
}

const clean = (s: string, max: number) => {
  const flat = s.replace(/[\\/:*?"<>|#^[\]\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/^\.+/, '')
  // Windows nu ține un nume care se termină cu punct.
  return (flat.length > max ? clip(flat, max).replace(/\s+\S*$/, '').trim() || clip(flat, max) : flat).replace(/[. ]+$/, '')
}
/** Titlurile și legăturile din conversație nu au voie să devină ale notiței, iar un bloc de cod rămas deschis ar înghiți restul. Codul rămâne literal. */
function quiet(t: string) {
  let fence = ''
  const rows = t.split('\n').map((row) => {
    const m = row.match(/^\s*(`{3,}|~{3,})(.*)$/)
    if (fence) { if (m && m[1].startsWith(fence) && !m[2].trim()) fence = ''; return row }
    if (m && !(m[1][0] === '`' && m[2].includes('`'))) { fence = m[1]; return row }
    return row.replace(/^#{1,6}(?= )/, (h) => '#'.repeat(Math.min(6, h.length + 2))).split(/(`+[^`]*`+)/).map((p, i) => (i % 2 ? p : p.replace(/\[\[/g, '\\[\\['))).join('')
  })
  return (fence ? [...rows, fence] : rows).join('\n')
}
/** Titlul replicilor omului, în limba de la aducere. Se recunosc amândouă. */
const MINE = /^(Eu|Me)$/
/** Rândurile unei conversații păstrate, ca să fie arătată ca un dialog. */
export function turnsOf(body: string): Turn[] {
  const out: Turn[] = []
  const heads = [...maskCode(body).matchAll(/^## (.+)$/gm)].filter((m) => MINE.test(m[1]) || Object.values(SOURCES).includes(m[1]))
  heads.forEach((m, i) => out.push({ who: MINE.test(m[1]) ? 'eu' : 'ai', text: body.slice(m.index + m[0].length, heads[i + 1]?.index).trim() }))
  return out
}
const slug = (s: string) => s.replace(/[^\p{L}\p{N}_-]+/gu, '-').replace(/^-+|-+$/g, '')

/** Notița unei conversații. Numele are data, ca să se așeze singure în ordine. */
export function talkNote(c: Conversation): { name: string; text: string; secrets: number; at: number } {
  const first = c.turns.find((t) => t.at)?.at
  const end = c.turns.findLast((t) => t.at)?.at ?? first
  const day = (first ?? new Date(0).toISOString()).slice(0, 10)
  const said = c.turns.find((t) => t.who === 'eu')!.text
  const title = hush(clean(c.title, 80) || clean(said, 60) || tr('Conversație', 'Conversation')).text
  const name = clean(`${day} ${title}`, 110)
  const body = hush(c.turns.map((t) => `## ${t.who === 'eu' ? tr('Eu', 'Me') : SOURCES[c.source]}\n\n${quiet(t.text)}`).join('\n\n') + '\n')
  const tags = [tr('conversație', 'chat'), c.source, slug(c.project)].filter((t) => t && isTag(t))
  const front = [`id: ${JSON.stringify(c.id)}`, `sursa: ${c.source}`, `proiect: ${JSON.stringify(c.project)}`, `de_la: ${first ?? ''}`, `pana_la: ${end ?? ''}`, `tags: ${JSON.stringify(tags)}`]
  return { name: nameProblem(name) ? `${day} ${tr('Conversație', 'Conversation')}` : name, text: `---\n${front.join('\n')}\n---\n\n${body.text}`, secrets: body.found, at: Date.parse(end ?? '') || Date.now() }
}
