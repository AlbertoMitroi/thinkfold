export const KEY = 'tf:look'

/** Rulează înainte de prima desenare, ca pagina să nu clipească alb seara. */
export const BOOT = `(()=>{let l={};try{l=JSON.parse(localStorage.getItem('${KEY}')||'{}')}catch{}const d=document.documentElement.dataset;d.theme=l.theme==='dark'||l.theme!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';d.size=l.size||'normal'})()`
