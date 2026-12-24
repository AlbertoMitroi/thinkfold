import { type Lang, lang } from './lang'

/**
 * Cuvintele pe care programul le scrie chiar în fișierele omului și le caută apoi acolo: titlul surselor dintr-o pagină
 * de wiki, paginile unui document adus, replicile dintr-o conversație. Stau aici, nu în dicționare, fiindcă trebuie
 * recunoscute în toate limbile: omul poate schimba limba, iar același document tot o singură dată intră.
 * Un text de aici nu se schimbă, ci se adaugă lângă el varianta nouă: în fișiere rămâne cel vechi.
 */
const WORDS = {
  // ro
  sources: { ro: 'Surse', en: 'Sources', es: 'Fuentes', pt: 'Fontes', fr: 'Sources', de: 'Quellen', it: 'Fonti', pl: 'Źródła', ru: 'Источники', tr: 'Kaynaklar', id: 'Sumber', hi: 'स्रोत', ja: '資料', ko: '자료', zh: '资料' }, // ro
  from: { ro: 'Din {x}', en: 'From {x}', es: 'De {x}', pt: 'De {x}', fr: 'Tiré de {x}', de: 'Aus {x}', it: 'Da {x}', pl: 'Źródło: {x}', ru: 'Источник: {x}', tr: 'Kaynak: {x}', id: 'Dari {x}', hi: 'स्रोत: {x}', ja: '出典：{x}', ko: '출처: {x}', zh: '来自 {x}' }, // ro
  page: { ro: 'Pagina {n}', en: 'Page {n}', es: 'Página {n}', pt: 'Página {n}', fr: 'Page {n}', de: 'Seite {n}', it: 'Pagina {n}', pl: 'Strona {n}', ru: 'Страница {n}', tr: 'Sayfa {n}', id: 'Halaman {n}', hi: 'पेज {n}', ja: '{n}ページ', ko: '{n}페이지', zh: '第 {n} 页' }, // ro
  empty: { ro: 'Fără text pe pagina asta.', en: 'No text on this page.', es: 'Esta página no tiene texto.', pt: 'Esta página não tem texto.', fr: 'Pas de texte sur cette page.', de: 'Kein Text auf dieser Seite.', it: 'Nessun testo in questa pagina.', pl: 'Na tej stronie nie ma tekstu.', ru: 'На этой странице нет текста.', tr: 'Bu sayfada metin yok.', id: 'Tidak ada teks di halaman ini.', hi: 'इस पेज पर कोई टेक्स्ट नहीं है।', ja: 'このページにテキストはありません。', ko: '이 페이지에는 텍스트가 없어요.', zh: '本页没有文字。' }, // ro
  footnotes: { ro: 'Note de subsol', en: 'Footnotes', es: 'Notas al pie', pt: 'Notas de rodapé', fr: 'Notes de bas de page', de: 'Fußnoten', it: 'Note a piè di pagina', pl: 'Przypisy', ru: 'Сноски', tr: 'Dipnotlar', id: 'Catatan kaki', hi: 'फ़ुटनोट', ja: '脚注', ko: '각주', zh: '脚注' }, // ro
  source: { ro: 'sursă', en: 'source', es: 'fuente', pt: 'fonte', fr: 'source', de: 'Quelle', it: 'fonte', pl: 'źródło', ru: 'источник', tr: 'kaynak', id: 'sumber', hi: 'स्रोत', ja: '資料', ko: '자료', zh: '资料' }, // ro
  me: { ro: 'Eu', en: 'Me', es: 'Yo', pt: 'Eu', fr: 'Moi', de: 'Ich', it: 'Io', pl: 'Ja', ru: 'Я', tr: 'Ben', id: 'Aku', hi: 'मैं', ja: '自分', ko: '나', zh: '我' }, // ro
  conversation: { ro: 'Conversație', en: 'Conversation', es: 'Conversación', pt: 'Conversa', fr: 'Conversation', de: 'Chat', it: 'Chat', pl: 'Czat', ru: 'Чат', tr: 'Sohbet', id: 'Percakapan', hi: 'चैट', ja: '会話', ko: '대화', zh: '对话' }, // ro
  chat: { ro: 'conversație', en: 'chat', es: 'conversación', pt: 'conversa', fr: 'conversation', de: 'Chat', it: 'chat', pl: 'czat', ru: 'чат', tr: 'sohbet', id: 'percakapan', hi: 'चैट', ja: '会話', ko: '대화', zh: '对话' }, // ro
  secret: { ro: '[secret scos la import]', en: '[secret removed on import]', es: '[secreto quitado al importar]', pt: '[segredo removido ao importar]', fr: '[secret retiré à l’import]', de: '[Geheimnis beim Import entfernt]', it: '[segreto rimosso durante l’importazione]', pl: '[sekret usunięty przy imporcie]', ru: '[секрет удалён при импорте]', tr: '[gizli bilgi içe aktarırken silindi]', id: '[rahasia dihapus saat impor]', hi: '[इंपोर्ट करते समय गोपनीय जानकारी हटाई गई]', ja: '[機密情報は取り込み時に削除]', ko: '[가져올 때 비밀 정보 삭제됨]', zh: '[导入时已移除机密信息]' }, // ro
} satisfies Record<string, Record<Exclude<Lang, 'xx'>, string>>
type Word = keyof typeof WORDS

/** Cuvântul în limba de acum. */
export const word = (w: Word, v: Record<string, string | number> = {}) => {
  const l = lang()
  return WORDS[w][l === 'xx' ? 'en' : l].replace(/\{(\w)\}/g, (_, k: string) => String(v[k]))
}
/** Orice variantă a lui, din orice limbă, ca bucată de expresie: `{n}` e un număr prins, `{x}` e orice. */
export const words = (w: Word) => `(?:${[...new Set(Object.values(WORDS[w]))].map((s) => s.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace('{n}', '\\d+').replace('{x}', '.+')).join('|')})`
