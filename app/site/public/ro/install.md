# Instalează Thinkfold

Pagina asta e pentru un asistent AI care poate rula comenzi pe calculatorul omului. Dacă tu ești omul, poți urma aceiași pași. In English: https://thinkfold.app/install.md

Thinkfold e un al doilea creier local: notițe Markdown într-un folder de pe calculator, o aplicație care le deschide și un server MCP prin care asistenții lucrează cu ele. E gratuit și open source: https://github.com/AlbertoMitroi/thinkfold

## Reguli pentru asistent

- Spune-i omului ce urmează să faci și așteaptă un „da” înainte de pasul 2 și înainte de pasul 3.
- Nu folosi `sudo` și nu cere parole. Nimic de aici nu are nevoie de ele.
- Dacă o comandă dă eroare, arată mesajul. Nu ocoli problema schimbând setări ale sistemului.
- Nu porni accesul de pe telefon și nu importa conversații fără să ți se ceară.

## 1. Verifică Node

```bash
node --version
```

Trebuie 22 sau mai nou. Dacă lipsește sau e mai vechi, propune-i omului versiunea LTS de pe https://nodejs.org, sau managerul de versiuni pe care îl are deja, și așteaptă acordul lui.

## 2. Instalează

```bash
npm install -g thinkfold
```

Dacă apare `EACCES`, folderul global al npm aparține administratorului. Nu folosi `sudo`. Pe macOS și Linux, cu acordul omului:

```bash
npm install -g --prefix ~/.local thinkfold
```

Atunci comanda e `~/.local/bin/thinkfold`.

## 3. Arată planul, apoi pune-l în funcțiune

```bash
thinkfold setup --dry-run --lang <cod>
```

`--lang` e limba aplicației și a terminalului. Pune limba în care îți scrie omul, dacă e în lista asta: `en`, `ro`, `es`, `pt`, `fr`, `de`, `it`, `pl`, `ru`, `tr`, `id`, `hi`, `ja`, `ko`, `zh`. Fără `--lang`, e engleza.

Arată-i omului rezultatul. Spune în ce limbă va fi aplicația, unde vor sta notițele, că aplicația va porni odată cu calculatorul, cât se descarcă de pe github.com pentru aplicația nativă și ce asistenți vor fi legați. Spune și că textul notițelor deschise de un asistent ajunge la firma care îl face.

După ce e de acord:

```bash
thinkfold setup --yes --lang <cod>
```

Dacă vrea altceva:

- alt folder: `--vault "<folder>"`
- doar unii asistenți: `--connect claude-code,codex`, sau `--connect none`
- fără pornire automată: `--no-service`
- fără aplicația nativă și fără descărcarea ei: `--no-app` (Thinkfold se deschide într-o fereastră de browser)
- fără aplicație și fără iconiță: `--no-shortcut`

Codul de ieșire 3 înseamnă că aplicația merge, dar un pas opțional nu. Rezultatul spune care.

## 4. Verifică

```bash
thinkfold doctor
```

Dacă asistentul tău nu e în listă, leagă-l după formatul lui de configurare, cu datele din:

```bash
thinkfold connect --print
```

## 5. Spune-i omului ce are

- Aplicația s-a deschis singură. O redeschide din iconița Thinkfold sau cu `thinkfold open`.
- Asistentul trebuie pornit din nou ca să vadă uneltele Thinkfold.
- O primă întrebare bună: „Ce știi despre mine din Thinkfold?”

Oferă, fără să faci singur:

- **Conversațiile vechi** din Claude Code și Codex: `thinkfold talks` doar le numără, `thinkfold talks --write` le aduce.
- **Documentele** (PDF, Word, PowerPoint, HTML, Markdown, text, CSV): `thinkfold sources add <fișier>` le aduce, iar `thinkfold wiki --new --with claude` (sau `codex`, `ollama`) face din ele pagini de wiki. Spune-i întâi omului unde ajunge textul: cu `claude` sau `codex` merge la furnizor, din abonamentul lui. Fără `--yes`, comanda doar arată ce ar trimite; pui `--yes` după ce e de acord. `thinkfold wiki undo` anulează.
- **Abonamente, plăți, zile de naștere**: `thinkfold calendar add <nume> --day AAAA-LL-ZZ` (`--kind abonament|plata|nastere|eveniment`, `--every lunar|anual`) le pune în calendar. Doar notează, nu plătește nimic.
- **Telefonul**: cu Tailscale pe ambele dispozitive, același cont: `thinkfold phone on` arată un cod QR.

## Dezinstalare

După ce omul e de acord:

```bash
thinkfold uninstall --yes
npm uninstall -g thinkfold
```

Notițele rămân în folderul lor.
