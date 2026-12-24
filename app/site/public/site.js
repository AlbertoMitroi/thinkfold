// Singurul JavaScript al site-ului public: meniul, limba, demo-ul, copierea, căutarea din Întrebări și desenul care se strânge la scroll.
// Paginile merg și fără el: meniul e un <details>, textele se pot selecta, întrebările sunt toate în pagină.
const open = () => document.querySelector('.site-menu[open], .langs[open]')
addEventListener('keydown', (e) => {
  const menu = open()
  if (menu && e.key === 'Escape') { menu.open = false; menu.querySelector('summary').focus() }
})
addEventListener('pointerdown', (e) => { const menu = open(); if (menu && !menu.contains(e.target)) menu.open = false })
addEventListener('click', (e) => { const menu = open(); if (menu && e.target.closest('a')) menu.open = false })

// Limba aleasă se ține minte într-un singur cookie, ca regula după țară din `vercel.json` să n-o schimbe. Fără click, nu punem nimic.
addEventListener('click', (e) => { const l = e.target.closest('[data-lang]')?.dataset.lang; if (l) document.cookie = `limba=${l}; path=/; max-age=31536000; samesite=lax` + (location.protocol === 'https:' ? '; secure' : '') })

// Demo-ul de pe prima pagină: pe ecran mare ia locul pozei, altfel e o pagină.
addEventListener('click', (e) => {
  const live = e.target.closest('[data-live]')
  if (!live || innerWidth < 1000 || e.metaKey || e.ctrlKey || e.shiftKey) return
  e.preventDefault()
  // Poza rămâne până vine demo-ul; același buton renunță sau închide.
  const box = live.closest('.window'), c = box.classList, old = box.querySelector('iframe')
  box.was ??= live.innerHTML
  if (old) { old.remove(); c.remove('live', 'loading'); live.innerHTML = box.was; return }
  const frame = Object.assign(document.createElement('iframe'), { src: live.href, title: live.dataset.live })
  frame.onload = () => { if (!frame.contentDocument?.getElementById('root')) return location.assign(live.href); c.replace('loading', 'live'); live.textContent = live.dataset.close; frame.focus({ preventScroll: true }) }
  c.add('loading'); live.textContent = live.dataset.load
  box.append(frame)
})

// Copierea. Fără acces la clipboard, textul rămâne selectat.
addEventListener('click', async (e) => {
  const button = e.target.closest('.prompt button, .command button, .copy-prompt button')
  if (!button) return
  const box = button.closest('.prompt, .command, .copy-prompt'), from = box.querySelector('.say, code, .held'), status = box.querySelector('[role=status]'), icon = button.querySelector('svg')
  box.was ??= [status.textContent, icon.innerHTML]
  let ok = true
  try { await navigator.clipboard.writeText(from.textContent) } catch { ok = false; from.classList.remove('unseen'); from.removeAttribute('aria-hidden'); getSelection().selectAllChildren(from) }
  status.textContent = status.dataset[ok ? 'done' : 'fail']
  if (ok) icon.innerHTML = '<path d="M20 6 9 17l-5-5"/>'
  clearTimeout(box.timer)
  box.timer = setTimeout(() => { [status.textContent, icon.innerHTML] = box.was; if (from.matches('.held')) from.classList.add('unseen') }, 6000)
})

// Întrebările: caută fără diacritice și deschide întrebarea din adresă.
const search = document.querySelector('.seek input')
if (search) {
  const bare = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  const all = [...document.querySelectorAll('.faq details')].map((el) => ({ el, text: bare(el.textContent) }))
  search.closest('label').hidden = false
  search.addEventListener('input', () => {
    const words = bare(search.value).split(/\s+/).filter(Boolean)
    for (const q of all) {
      q.el.hidden = !words.every((w) => q.text.includes(w))
      q.el.open = words.length > 0 && !q.el.hidden
    }
    for (const s of document.querySelectorAll('.faq section')) s.hidden = !s.querySelector('details:not([hidden])')
    const none = document.querySelector('.faq .none')
    none.textContent = all.some((q) => !q.el.hidden) ? '' : none.dataset.none
  })
}
const aimed = () => { const el = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1))); if (el?.tagName === 'DETAILS') { el.open = true; el.scrollIntoView() } }
addEventListener('hashchange', aimed)
aimed()

// Prima pagină: la scroll, creierul și foaia se apropie și devin logoul. Desenele sunt în `ui/site/meet.tsx`. Cu mișcare redusă rămân despărțite.
const meet = document.querySelector('.meet')
if (meet && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const num = /-?[\d.]+/g, ease = (x) => (x = Math.min(1, Math.max(0, x))) * x * (3 - 2 * x)
  const parts = [...meet.querySelectorAll('[data-to]')].map((el) => [el, el.getAttribute('d'), el.dataset.to.match(num)])
  let was
  const draw = () => {
    // E gata când scena ajunge puțin peste mijlocul ecranului.
    const { top, height } = meet.getBoundingClientRect(), p = Math.min(1, scrollY / Math.max(280, top + scrollY + height / 2 - innerHeight * 0.4))
    if (p === was) return
    const m = ease((was = p) / 0.78)
    meet.style.setProperty('--m', m)
    meet.style.setProperty('--w', ease((p - 0.74) / 0.26))
    for (const [el, from, to] of parts) { let i = 0; el.setAttribute('d', from.replace(num, (n) => (+n + (to[i++] - n) * m).toFixed(2))) }
  }
  addEventListener('scroll', () => requestAnimationFrame(draw), { passive: true })
  addEventListener('resize', draw)
  draw()
}
