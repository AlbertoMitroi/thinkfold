export const KEY = 'tf:look'
/** Cât de îngustă și cât de lată poate fi bara din stânga, în pixeli. */
export const NARROW = 200
export const WIDE = 420

/** Rulează înainte de prima desenare, ca pagina să nu clipească alb seara. `data-shell=mac`: suntem în fereastra nativă de pe Mac, cu butoanele ei peste pagină. */
export const BOOT = `(()=>{let l={};try{l=JSON.parse(localStorage.getItem('${KEY}')||'{}')}catch{}const d=document.documentElement.dataset;d.theme=l.theme==='dark'||l.theme!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';d.size=l.size||'normal';if(l.side==='off')d.side='off';if(l.wide>=${NARROW}&&l.wide<=${WIDE})document.documentElement.style.setProperty('--side-w',l.wide+'px');if(/Macintosh.* Electron\\//.test(navigator.userAgent))d.shell='mac'})()`
