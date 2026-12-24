import { matchNames, resolver } from '../core/graph'
import { t } from '../core/lang'
import { type Item, key, plain } from '../core/doc'
import { dirLabel, flat, tree } from '../core/tree'
import { type Vault, VaultError } from '../core/vault'

const bare = (s: string) => key(s).replace(/\.[a-z0-9]{1,8}$/, '')
const several = (all: string[]) => t('Sunt mai multe: {all}.', 'There are several: {all}.', { all: all.join('; ') })
/**
 * Sursele după numele documentului adus, cu sau fără terminație: „contract.md” stă ca notița „contract (sursă)”,
 * dar omul îi spune tot „contract”.
 */
export function byDocument(items: Item[], want: string) {
  const all = items.filter((i) => i.source)
  const exact = all.filter((i) => key(i.source!.file) === key(want))
  return exact.length ? exact : all.filter((i) => bare(i.source!.file) === key(want))
}

/** Găsește un fișier după cale sau după nume, cum îl scrie un om sau un asistent. */
export async function findNote(vault: Vault, ref: string) {
  const items = await vault.list()
  const want = ref.normalize('NFC').trim().replace(/^!?\[\[|(\|.*)?\]\]$/g, '')
  let it = items.find((i) => i.path === want) ?? resolver(items)(want)
  if (!it) {
    const papers = byDocument(items, want)
    if (papers.length > 1) throw new VaultError(409, several(papers.map((i) => i.path)))
    it = papers[0]
  }
  if (it) return { it, items }
  const near = matchNames(items, want, 5).map((i) => i.path)
  throw new VaultError(404, t('Nu există „{want}”.', 'There is no “{want}”.', { want }) + (near.length ? ' ' + t('Poate: {near}.', 'Maybe: {near}.', { near: near.join('; ') }) : ' ' + t('Caută cu alt cuvânt.', 'Search with another word.')))
}

/** Un dosar, după drumul lui („Finance / Opțiuni”), după cale sau doar după nume, dacă e unul singur. Gol înseamnă fără dosar. */
export async function findDir(vault: Vault, ref = ''): Promise<string> {
  if (!ref.trim()) return ''
  const want = plain(ref.trim().replace(/\s*\/\s*/g, ' / '))
  const all = flat(tree(await vault.list(), await vault.dirs())).map((x) => x.dir)
  const hits = all.filter((d) => d.path === ref.trim().normalize('NFC') || plain(dirLabel(d.path)) === want)
  const some = hits.length ? hits : all.filter((d) => plain(d.name) === want)
  if (some.length === 1) return some[0].path
  throw new VaultError(404, some.length ? several(some.map((d) => dirLabel(d.path))) : t('Nu există dosarul „{ref}”.', 'There is no folder “{ref}”.', { ref }))
}
