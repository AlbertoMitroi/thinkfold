// Singurul JavaScript al site-ului public: meniul, limba, demo-ul, copierea și căutarea din Întrebări.
// Paginile merg și fără el: meniul e un <details>, textele se pot selecta, întrebările sunt toate în pagină.
const open = () => document.querySelector('.site-menu[open]')
addEventListener('keydown', (e) => {
  const menu = open()
  if (menu && e.key === 'Escape') { menu.open = false; menu.querySelector('summary').focus() }
})
addEventListener('pointerdown', (e) => { const menu = open(); if (menu && !menu.contains(e.target)) menu.open = false })
addEventListener('click', (e) => { const menu = open(); if (menu && e.target.closest('a')) menu.open = false })

const say = (ro, en) => (document.documentElement.lang === 'en' ? en : ro)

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
  frame.onload = () => { if (!frame.contentDocument?.getElementById('root')) return location.assign(live.href); c.replace('loading', 'live'); live.textContent = say('Închide demo-ul', 'Close the demo'); frame.focus({ preventScroll: true }) }
  c.add('loading'); live.textContent = say('Se încarcă…', 'Loading…')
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
  status.textContent = !ok ? say('Textul e selectat. Apasă ⌘C sau Ctrl C.', 'The text is selected. Press ⌘C or Ctrl C.') : box.matches('.command') ? say('Copiat.', 'Copied.') : say('Copiat. Lipește-l în asistent.', 'Copied. Paste it into your assistant.')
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
    document.querySelector('.faq .none').textContent = all.some((q) => !q.el.hidden) ? '' : say('Nicio întrebare cu aceste cuvinte.', 'No question with these words.')
  })
}
const aimed = () => { const el = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1))); if (el?.tagName === 'DETAILS') { el.open = true; el.scrollIntoView() } }
addEventListener('hashchange', aimed)
aimed()
