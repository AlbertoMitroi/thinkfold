'use client'
import { lang, many, pick, t } from '../core/lang'
import Link from 'next/link'
import { type FormEvent, useState } from 'react'
import type { Item, Todo as Task } from '../core/doc'
import { api, href } from './api'
import { Rays, Under } from './ink'
import { Bar } from './shell'
import { label, today, useVault } from './vault'
import { rich } from './marks'

/** O sarcină care se bifează direct în notița ei. */
export function Todo({ it, todo, from }: { it: Item; todo: Task; from?: boolean }) {
  const { done } = useVault()
  const [going, setGoing] = useState(false)
  return (
    <li className={going ? 'going' : undefined}>
      <label><input type="checkbox" checked={going} disabled={going} onChange={() => { setGoing(true); void done(it, todo).finally(() => setGoing(false)) }} /><span>{todo.text}</span></label>
      {from && <Link href={href(it)}>{label(it)}</Link>}
    </li>
  )
}

export function TodosPage() {
  const { items, ready, say, fail, refresh } = useVault()
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const list = items.filter((i) => i.todos.length)
  const all = list.reduce((n, i) => n + i.todos.length, 0)
  const add = async (e: FormEvent) => {
    e.preventDefault()
    if (!text.trim() || busy) return
    setBusy(true)
    window.dispatchEvent(new Event('tf:flush'))
    try { await api.capture(today(), '[ ] ' + text.trim()); setText(''); await refresh(); say(t('Adăugat în pagina de azi.', 'Added to today’s page.')) } catch (e) { fail(e) }
    setBusy(false)
  }
  return (
    <>
      <Bar><b>{t('De făcut', 'To do')}</b></Bar>
      <div className="page wide">
        <header className="head"><h1 className="mark"><Under color="var(--marker)">{t('De făcut', 'To do')}</Under></h1>{all > 0 && <p className="hint">{many(all, 'Un lucru', 'lucruri', 'One thing', 'things')}</p>}</header>
        <form className="add" onSubmit={add}><input className="field" value={text} placeholder={t('Ce mai e de făcut?', 'What else needs doing?')} aria-label={t('Ce mai e de făcut?', 'What else needs doing?')} onChange={(e) => setText(e.target.value)} /><button className="btn" disabled={!text.trim() || busy}>{t('Adaugă la azi', 'Add to today')}</button></form>
        {list.map((i) => (
          <section key={i.path} className="task-group">
            <h2><Link href={href(i)}>{label(i)}</Link></h2>
            <ul className="todos">{i.todos.map((task) => <Todo key={task.at + task.text} it={i} todo={task} />)}</ul>
          </section>
        ))}
        {ready && !all && <div className="empty"><Rays size={40} /><p>{rich(pick(lang())('Nimic de făcut. Scrie <1/> la începutul unui rând, în orice notiță, și apare aici.', 'Nothing to do. Type <1/> at the start of a line in any note and it shows up here.'), [() => <code>[ ]</code>])}</p></div>}
      </div>
    </>
  )
}
