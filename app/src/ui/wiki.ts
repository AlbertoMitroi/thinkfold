import { editorViewCtx } from '@milkdown/kit/core'
import { t } from '../core/lang'
import type { Ctx } from '@milkdown/kit/ctx'
import { InputRule } from '@milkdown/kit/prose/inputrules'
import { Plugin, PluginKey, TextSelection } from '@milkdown/kit/prose/state'
import type { Node as PMNode } from '@milkdown/kit/prose/model'
import { Decoration, DecorationSet, type EditorView } from '@milkdown/kit/prose/view'
import { $inputRule, $node, $prose, $remark, $view } from '@milkdown/kit/utils'
import { type Item, TAG, isTag, nameOf, nameProblem } from '../core/doc'
import { type Resolve, matchNames } from '../core/graph'
import { wikiRemark, wikiSource } from '../core/wiki-remark'
import { label } from './vault'

/** Ce are nevoie editorul să știe despre restul folderului. Se citește la fiecare folosire, deci e mereu la zi. */
export interface WikiEnv {
  items: Item[]
  resolve: Resolve
  open(target: string): void
  preview(it: Item): Promise<Element | null>
}

const show = (target: string, alias: string | null) => alias || nameOf(target)

function paint(doc: PMNode) {
  const out: Decoration[] = []
  doc.descendants((n, pos, parent) => {
    if (n.type.spec.code) return false
    if (!n.isText || parent?.type.spec.code || n.marks.some((m) => m.type.spec.code || m.type.name === 'inlineCode')) return
    for (const m of n.text!.matchAll(TAG)) if (isTag(m[2])) { const from = pos + m.index + m[1].length; out.push(Decoration.inline(from, from + m[0].length - m[1].length, { class: 'tag' })) }
  })
  return DecorationSet.create(doc, out)
}

export function wikiPlugins(env: { current: WikiEnv }) {
  const remark = $remark('wikiLink', () => wikiRemark as never)

  const node = $node('wiki_link', () => ({
    group: 'inline',
    inline: true,
    atom: true,
    attrs: { target: { default: '' }, alias: { default: null }, embed: { default: false } },
    leafText: (n) => wikiSource(n.attrs as never),
    parseDOM: [{
      tag: 'a[data-wiki]',
      priority: 100,
      getAttrs: (el) => ({ target: (el as HTMLElement).dataset.wiki, alias: (el as HTMLElement).dataset.alias || null, embed: (el as HTMLElement).dataset.embed === '1' }),
    }],
    toDOM: (n) => ['a', { 'data-wiki': n.attrs.target, 'data-alias': n.attrs.alias ?? '', 'data-embed': n.attrs.embed ? '1' : '' }, show(n.attrs.target, n.attrs.alias)],
    parseMarkdown: {
      match: (n) => n.type === 'wikiLink',
      runner: (state, n, type) => { state.addNode(type, { target: n.target, alias: n.alias, embed: n.embed }) },
    },
    toMarkdown: {
      match: (n) => n.type.name === 'wiki_link',
      runner: (state, n) => { state.addNode('wikiLink', undefined, undefined, { ...n.attrs }) },
    },
  }))

  const view = $view(node, () => (n) => {
    const { target, alias, embed } = n.attrs as { target: string; alias: string | null; embed: boolean }
    const dom = document.createElement('a')
    dom.contentEditable = 'false'
    let drawn = ''
    const paint = () => {
      const it = env.current.resolve(target)
      dom.title = it ? '' : t('Nu există încă. Dă click ca să o creezi.', 'It doesn’t exist yet. Click to create it.')
      if (embed && it?.kind === 'board') {
        dom.className = 'embed'
        const stamp = it.path + it.mtime
        if (stamp === drawn) return
        drawn = stamp
        void env.current.preview(it).then((svg) => {
          if (stamp !== drawn) return
          const hint = document.createElement('span')
          hint.className = 'hint'
          hint.textContent = svg ? it.name : t('{name}: planșă goală, dă click ca să desenezi', '{name}: empty board, click to draw', { name: it.name })
          dom.replaceChildren(...(svg ? [svg] : []), hint)
        })
        return
      }
      drawn = ''
      dom.className = it ? 'wiki' : 'wiki missing'
      dom.textContent = show(target, alias)
    }
    const click = (e: MouseEvent) => { if (e.button === 0) { e.preventDefault(); env.current.open(target) } }
    dom.addEventListener('click', click)
    window.addEventListener('tf:items', paint)
    paint()
    return {
      dom,
      ignoreMutation: () => true,
      stopEvent: (e) => e.type === 'click',
      destroy: () => window.removeEventListener('tf:items', paint),
    }
  })

  /** Cine scrie legătura până la capăt, cu ]], o primește tot ca legătură. */
  const typed = $inputRule((ctx) => new InputRule(/(!?)\[\[([^[\]\n|]+)(?:\|([^[\]\n]+))?\]\]$/, (state, m, from, to) =>
    state.tr.replaceWith(from, to, node.type(ctx).create({ target: m[2].trim(), alias: m[3]?.trim() || null, embed: m[1] === '!' }))))

  const suggest = $prose((ctx) => {
    const box = document.createElement('div')
    box.className = 'suggest'
    box.setAttribute('role', 'listbox')
    let rows: { target: string; text: string; tag: string }[] = []
    let at = 0
    let range: { from: number; to: number; embed: boolean } | null = null
    let hidden = ''

    const pick = (v: EditorView, i: number) => {
      const r = rows[i]
      if (!r || !range) return
      const tr = v.state.tr.replaceWith(range.from, range.to, node.type(ctx).create({ target: r.target, embed: range.embed && r.target.endsWith('.excalidraw') }))
      v.dispatch(tr.scrollIntoView())
      v.focus()
    }
    const draw = (v: EditorView) => {
      box.replaceChildren(...rows.map((r, i) => {
        const b = document.createElement('div')
        b.setAttribute('role', 'option')
        b.setAttribute('aria-selected', String(i === at))
        const tag = document.createElement('em')
        tag.textContent = r.tag
        b.append(r.text, tag)
        b.onmousedown = (e) => { e.preventDefault(); pick(v, i) }
        return b
      }))
      const c = v.coordsAtPos(range!.from)
      const h = box.offsetHeight || 200
      box.style.left = `${Math.max(8, Math.min(c.left, innerWidth - 328))}px`
      box.style.top = `${c.bottom + h + 12 > innerHeight ? c.top - h - 6 : c.bottom + 6}px`
    }
    const update = (v: EditorView) => {
      const { selection: s } = v.state
      const before = s.empty && s.$from.parent.isTextblock && !s.$from.parent.type.spec.code ? s.$from.parent.textBetween(0, s.$from.parentOffset, undefined, '\ufffc') : ''
      const m = before.match(/(!?)\[\[([^[\]\n|]{0,60})$/)
      if (!m || !v.hasFocus() || hidden === before) { range = null; box.remove(); if (!m) hidden = ''; return }
      const q = m[2].trim()
      range = { from: s.from - m[0].length, to: s.from, embed: m[1] === '!' }
      rows = matchNames(env.current.items, q, 6).map((it) => ({
        target: it.kind === 'board' ? it.name + '.excalidraw' : it.name, text: label(it), tag: it.kind === 'board' ? t('planșă', 'board') : t('notiță', 'note'),
      }))
      if (q && !nameProblem(q) && !env.current.resolve(q)) rows.push({ target: q, text: q, tag: t('notiță nouă', 'new note') })
      at = Math.min(at, Math.max(0, rows.length - 1))
      if (!rows.length) { box.remove(); range = null; return }
      if (!box.isConnected) { at = 0; document.body.append(box) }
      draw(v)
    }
    return new Plugin({
      key: new PluginKey('tf-suggest'),
      view: (v) => {
        const away = () => { range = null; box.remove() }
        v.dom.addEventListener('blur', away)
        window.addEventListener('scroll', away, true)
        return { update, destroy: () => { v.dom.removeEventListener('blur', away); window.removeEventListener('scroll', away, true); box.remove() } }
      },
      props: {
        handleDOMEvents: {
          // Înaintea celorlalte plugin-uri: Enter și săgețile țin de listă cât e deschisă.
          keydown: (v, e) => {
            if (!range || e.isComposing) return false
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { at = (at + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length; draw(v) }
            else if (e.key === 'Enter' || e.key === 'Tab') pick(v, at)
            else if (e.key === 'Escape') { hidden = v.state.selection.$from.parent.textBetween(0, v.state.selection.$from.parentOffset, undefined, '\ufffc'); range = null; box.remove() }
            else return false
            e.preventDefault()
            return true
          },
        },
      },
    })
  })

  /** Etichetele din text, colorate. Click pe ele rămâne pentru scris; se deschid din rândul de sub titlu. */
  const tags = $prose(() => new Plugin({
    key: new PluginKey('tf-tags'),
    state: {
      init: (_, s) => paint(s.doc),
      apply: (tr, old) => (tr.docChanged ? paint(tr.doc) : old),
    },
    props: { decorations(s) { return this.getState(s) } },
  }))

  return {
    all: [remark, node, view, typed, suggest, tags].flat(),
    /** Pune o legătură în locul textului „/...” din rândul curent. */
    insert(ctx: Ctx, target: string, embed: boolean) {
      const v = ctx.get(editorViewCtx)
      const { $from } = v.state.selection
      const tr = v.state.tr.replaceWith($from.start(), $from.end(), node.type(ctx).create({ target, embed }))
      v.dispatch(tr.scrollIntoView())
    },
    /** Începe o legătură: lasă „[[” și deschide lista. */
    begin(ctx: Ctx) {
      const v = ctx.get(editorViewCtx)
      const { $from } = v.state.selection
      const tr = v.state.tr.insertText('[[', $from.start(), $from.end())
      v.dispatch(tr.setSelection(TextSelection.create(tr.doc, $from.start() + 2)))
      v.focus()
    },
  }
}
