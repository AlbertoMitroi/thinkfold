'use client'
import { lang, many, pick, t } from '../core/lang'
import { rich } from './marks'
import { FileText, Spline, Undo2 } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import type { Binned } from '../core/vault'
import { api, href } from './api'
import { Rays, Under } from './ink'
import { Bar, Dialog } from './shell'
import { ago, label, useVault } from './vault'
import { useRouter } from 'next/navigation'

export function BinPage() {
  const { say, fail, refresh, tick } = useVault()
  const router = useRouter()
  const [list, setList] = useState<Binned[] | null>(null)
  /** Ce se șterge definitiv, după confirmare: un fișier sau tot. */
  const [gone, setGone] = useState<Binned | 'all' | null>(null)
  const load = useCallback(() => api.bin().then(setList, fail), [fail])
  useEffect(() => { void load() }, [load, tick])

  const back = async (b: Binned) => {
    try {
      const { path } = await api.restore(b.path)
      await Promise.all([refresh(), load()])
      say(t('Pus la loc.', 'Restored.'), false, { label: t('Deschide', 'Open'), run: () => router.push(href({ kind: b.kind, path })) })
    } catch (e) { fail(e) }
  }
  const purge = async () => {
    const what = gone
    setGone(null)
    try { await api.purge(what === 'all' ? undefined : what!.path); await load(); say(what === 'all' ? t('Gunoiul e gol.', 'The trash is empty.') : t('Șters definitiv.', 'Permanently deleted.')) } catch (e) { fail(e) }
  }
  return (
    <>
      <Bar><b>{t('Gunoi', 'Trash')}</b></Bar>
      <div className="page wide">
        <header className="head"><h1 className="mark"><Under color="var(--red)">{t('Gunoi', 'Trash')}</Under></h1>{!!list?.length && <button className="btn soft" onClick={() => setGone('all')}>{t('Golește gunoiul', 'Empty trash')}</button>}</header>
        <ul className="rows binned">
          {list?.map((b) => {
            const Icon = b.kind === 'note' ? FileText : Spline
            return (
              <li key={b.path}>
                <div><Icon size={20} strokeWidth={1.7} aria-hidden="true" /><span><b>{label(b)}</b><small>{b.excerpt || (b.kind === 'note' ? t('Goală', 'Empty') : t('Planșă', 'Board'))}</small></span><time title={t('Ultima schimbare', 'Last change')}>{ago(b.mtime)}</time></div>
                <button className="btn soft" onClick={() => void back(b)}><Undo2 size={17} aria-hidden="true" />{t('Pune la loc', 'Restore')}</button>
                <button className="link danger" aria-label={t('Șterge definitiv {b}', 'Permanently delete {b}', { b: label(b) })} onClick={() => setGone(b)}>{t('Șterge', 'Delete')}</button>
              </li>
            )
          })}
        </ul>
        {list && !list.length && <div className="empty"><Rays size={40} /><p>{t('Gunoiul e gol. Ce muți aici rămâne până îl ștergi tu.', 'The trash is empty. Whatever you move here stays until you delete it.')}</p></div>}
      </div>
      {gone && (
        <Dialog close={() => setGone(null)} label={t('Șterge definitiv', 'Delete permanently')}>
          <div className="leaving"><h2>{gone === 'all' ? t('Golești gunoiul?', 'Empty the trash?') : t('Ștergi „{gone}”?', 'Delete “{gone}”?', { gone: label(gone) })}</h2><p>{gone === 'all' ? many(list!.length, 'Un fișier dispare definitiv. Nu poți anula.', 'fișiere dispar definitiv. Nu poți anula.', 'One file is permanently deleted. You can’t undo this.', 'files are permanently deleted. You can’t undo this.') : rich(t('Dispare <1>definitiv</1>. Nu poți anula.', 'It’s deleted <1>permanently</1>. You can’t undo this.'), [(text) => <b>{text}</b>])}</p></div>
          <footer><span className="hint" /><button className="btn soft" autoFocus onClick={() => setGone(null)}>{t('Renunță', 'Cancel')}</button><button className="btn red" onClick={() => void purge()}>{t('Șterge definitiv', 'Delete permanently')}</button></footer>
        </Dialog>
      )}
    </>
  )
}
