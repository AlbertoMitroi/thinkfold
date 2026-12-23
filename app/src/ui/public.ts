/** Adresa paginilor publice. */
export const SITE = 'https://thinkfold.app'
/** Codul sursă, raportările și vulnerabilitățile. Adresa merge abia după ce depozitul devine public. */
export const REPO = 'https://github.com/AlbertoMitroi/thinkfold'
/** Licența, cu numele din lista SPDX. Trebuie să fie aceeași în `package.json` și în fișierul LICENSE. */
export const LICENSE = 'Apache-2.0'
/** Mesajul prin care un asistent AI instalează Thinkfold. Pașii lui stau în `site/public/install.md` și `site/public/ro/install.md`. */
export const PROMPT = {
  ro: 'Instalează Thinkfold pe calculatorul meu, ca aplicație locală, și conectează-l la tine prin MCP. Citește https://thinkfold.app/ro/install.md și urmează pașii de acolo. Spune-mi ce urmează să faci înainte să instalezi ceva.',
  en: 'Install Thinkfold on my computer, as a local app, and connect it to yourself over MCP. Read https://thinkfold.app/install.md and follow the steps there. Tell me what you are about to do before you install anything.',
}
/** Același lucru, de mână. */
export const COMMANDS = ['npm install -g thinkfold', 'thinkfold setup'] as const
