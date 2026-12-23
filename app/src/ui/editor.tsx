'use client'
import { lang, t } from '../core/lang'
import { Crepe, CrepeFeature } from '@milkdown/crepe'
import '@milkdown/crepe/theme/common/style.css'
import { commandsCtx } from '@milkdown/kit/core'
import type { Ctx } from '@milkdown/kit/ctx'
import { listenerCtx } from '@milkdown/kit/plugin/listener'
import { clearTextInCurrentBlockCommand } from '@milkdown/kit/preset/commonmark'
import { type RefObject, useEffect, useRef } from 'react'
import { type Item, bareTags, nameOf, trimEnd } from '../core/doc'
import { api } from './api'
import { useVault } from './vault'
import { type WikiEnv, wikiPlugins } from './wiki'

/** Un „%” scris de mână în adresa unei imagini nu are voie să oprească editorul. */
const unescaped = (url: string) => { try { return decodeURI(url) } catch { return url } }

/** O imagine de pe alt site nu se încarcă: site-ul ar afla de fiecare dată când deschizi notița. Adresa ei rămâne în text. */
const away = () => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="150" viewBox="0 0 640 150"><rect x="2" y="2" width="636" height="146" rx="14" fill="#eef3fb" stroke="#9db0cc" stroke-width="2"/><text x="320" y="70" text-anchor="middle" font-family="system-ui,sans-serif" font-size="20" font-weight="600" fill="#14233c">${t('Imagine de pe alt site', 'Image from another site')}</text><text x="320" y="101" text-anchor="middle" font-family="system-ui,sans-serif" font-size="16" fill="#4d5f7c">${t('Nu o încărcăm, ca site-ul să nu afle că citești. Adaug-o ca fișier.', 'Not loaded, so the site can’t tell you’re reading. Add it as a file.')}</text></svg>`)

const ICON = {
  board: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 5h18v13H3zM7 14c2-5 4-5 5-2s3 2 5-3"/></svg>',
  link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 4H4v16h4M16 4h4v16h-4M9 12h6"/></svg>',
}

const RO = {
  'common.confirm': 'Gata', 'placeholder.text': 'Scrie sau apasă / pentru meniu', 'format.bold': 'Îngroșat', 'format.italic': 'Înclinat', 'format.strikethrough': 'Tăiat',
  'format.inlineCode': 'Cod', 'format.link': 'Link', 'block.paragraph': 'Text', 'block.heading1': 'Titlu 1', 'block.heading2': 'Titlu 2', 'block.heading3': 'Titlu 3',
  'block.quote': 'Citat', 'block.divider': 'Linie', 'block.bulletList': 'Listă', 'block.orderedList': 'Listă numerotată', 'block.taskList': 'Listă cu căsuțe', 'block.image': 'Imagine',
  'block.table': 'Tabel', 'block.codeBlock': 'Cod', 'slashMenu.textGroup': 'Text', 'slashMenu.listGroup': 'Liste', 'slashMenu.advancedGroup': 'Altele', 'slashMenu.text': 'Text',
  'slashMenu.bulletList': 'Listă', 'slashMenu.orderedList': 'Listă numerotată', 'slashMenu.taskList': 'Listă cu căsuțe', 'slashMenu.codeBlock': 'Cod', 'blockHandle.add': 'Adaugă',
  'link.placeholder': 'Lipește linkul...', 'link.copy': 'Copiază linkul', 'link.edit': 'Schimbă linkul', 'link.remove': 'Scoate linkul', 'image.upload': 'Alege', 'image.uploadFile': 'Alege o imagine',
  'image.pasteLink': 'sau lipește un link', 'image.caption': 'Descriere', 'code.searchLanguage': 'Caută limbajul', 'code.noResult': 'Nimic', 'code.noLanguage': 'Text', 'code.copy': 'Copiază',
  'code.edit': 'Editează', 'code.hide': 'Ascunde', 'code.preview': 'Previzualizare', 'code.previewLoading': 'Se încarcă...', 'table.addRow': 'Adaugă rând', 'table.addColumn': 'Adaugă coloană',
  'table.deleteRow': 'Șterge rândul', 'table.deleteColumn': 'Șterge coloana', 'table.alignLeft': 'Aliniază la stânga', 'table.alignCenter': 'Aliniază la centru', 'table.alignRight': 'Aliniază la dreapta',
}

interface Props {
  text: string
  onText(md: string): void
  pull: RefObject<(() => void) | null>
  /** Numele notiței, pentru planșele create din ea. */
  name: string
  focus?: boolean
}

export default function Editor({ text, onText, pull, name, focus }: Props) {
  const root = useRef<HTMLDivElement>(null)
  const { items, dir, resolve, open, refresh, fail } = useVault()
  const env = useRef<WikiEnv>({ items, resolve, open, preview: async (it: Item) => (await import('./board-preview')).preview(it) })
  env.current.items = items
  env.current.resolve = resolve
  env.current.open = open
  useEffect(() => { window.dispatchEvent(new Event('tf:items')) }, [items])
  const now = useRef({ onText, name, dir, refresh, fail })
  now.current = { onText, name, dir, refresh, fail }

  useEffect(() => {
    const host = document.createElement('div')
    root.current!.append(host)
    const wiki = wikiPlugins(env)
    const upload = async (file: File) => {
      try { return (await api.upload(file)).path } catch (e) { now.current.fail(e); return '' }
    }
    const board = async (add: (target: string) => void) => {
      for (let i = 1; ; i++) {
        try {
          const { path } = await api.create('board', `${now.current.name}, ${t('planșa', 'board')} ${i}`, undefined, now.current.dir)
          await now.current.refresh()
          return add(nameOf(path) + '.excalidraw')
        } catch (e) {
          if ((e as { status?: number }).status !== 409 || i > 99) return now.current.fail(e)
        }
      }
    }
    const crepe = new Crepe({
      root: host,
      defaultValue: text,
      preserveSource: true,
      // Fără `locale`, editorul vorbește deja engleză.
      ...(lang() === 'ro' && { locale: RO }),
      ariaLabel: t('Textul notiței', 'Note text'),
      features: { [CrepeFeature.Latex]: false, [CrepeFeature.TopBar]: false, [CrepeFeature.AI]: false, [CrepeFeature.Mdx]: false },
      featureConfigs: {
        [CrepeFeature.Placeholder]: { mode: 'doc' },
        [CrepeFeature.ImageBlock]: {
          onUpload: upload,
          proxyDomURL: (url) => (!url || /^(data|blob):/i.test(url) ? url : /^([a-z]+:|\/\/)/i.test(url) ? away() : api.image(unescaped(url).replace(/^(\.{0,2}\/)+/, ''))),
        },
        [CrepeFeature.BlockEdit]: {
          textGroup: { h4: null, h5: null, h6: null },
          buildMenu: (b) => {
            b.addGroup('thinkfold', 'Thinkfold')
              .addItem('board', { label: t('Planșă nouă', 'New board'), icon: ICON.board, onRun: (ctx: Ctx) => { ctx.get(commandsCtx).call(clearTextInCurrentBlockCommand.key); void board((t) => wiki.insert(ctx, t, true)) } })
              .addItem('link', { label: t('Leagă o notiță', 'Link a note'), icon: ICON.link, onRun: (ctx: Ctx) => { ctx.get(commandsCtx).call(clearTextInCurrentBlockCommand.key); wiki.begin(ctx) } })
          },
        },
      },
    })
    crepe.editor.use(wiki.all)
    let last = text
    const clean = (md: string) => bareTags(trimEnd(text) === text ? trimEnd(md) : md)
    crepe.on((l) => l.markdownUpdated((_, raw) => { const md = clean(raw); if (md !== last) { last = md; now.current.onText(md) } }))
    let gone = false
    const made = crepe.create().then(() => {
      if (gone) return
      pull.current = () => crepe.editor.ctx.get(listenerCtx).flush()
      host.dataset.ready = 'true'
      if (focus) host.querySelector<HTMLElement>('.ProseMirror')?.focus()
    })
    return () => {
      gone = true
      pull.current = null
      void made.then(() => crepe.destroy()).finally(() => host.remove())
    }
    // Un editor nou se face doar când se schimbă `key`-ul, adică alt fișier sau altă versiune de pe disc.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return <div ref={root} className="editor" />
}
