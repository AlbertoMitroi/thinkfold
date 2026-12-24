# Thinkfold într-o firmă

Thinkfold rulează în contul fiecărui om, pe calculatorul lui. Nu există un server central, conturi de administrat sau date strânse de noi.

Varianta în engleză e în [companies.md](companies.md): schimbă-le împreună.

## Instalare pe mai multe calculatoare

- Pachetul e unul singur, `thinkfold-<versiune>.tgz`. Are în el toate bibliotecile, deci se instalează și fără internet: `npm install -g ./thinkfold-<versiune>.tgz`.
- Cere Node 22 sau mai nou. Nu cere drepturi de administrator.
- Pentru fiecare om: `thinkfold setup --yes --no-open`. Codul de ieșire 0 înseamnă că a mers tot, 3 că aplicația merge, dar un pas opțional nu (de exemplu, pornirea automată e blocată).
- Limba e engleza dacă nu spui alta: `thinkfold setup --yes --no-open --lang ro`. Fiecare om o poate schimba apoi din Setări.
- `setup` descarcă o dată aplicația nativă (Electron) de pe github.com. Fără internet, dă arhiva de pe disc: `THINKFOLD_ELECTRON=<cale>/electron-v<versiune>-<sistem>.zip thinkfold setup --yes --no-open`. Versiunea și sumele de control sunt în `app/cli/electron.json`, iar o arhivă cu altă sumă e refuzată. Cu `--no-app` nu se descarcă nimic și Thinkfold se deschide într-o fereastră de browser.
- `thinkfold status --json` și `thinkfold doctor --json` se pot citi dintr-un program de administrare.

## Reguli

Pune un fișier `policy.json`, pe care oamenii să nu îl poată schimba:

| Sistem | Loc |
|---|---|
| macOS | `/Library/Application Support/Thinkfold/policy.json` |
| Windows | `C:\ProgramData\Thinkfold\policy.json` |
| Linux | `/etc/thinkfold/policy.json` |

```json
{
  "vault": "~/Documents/Thinkfold",
  "phone": false,
  "conversations": false,
  "mcp": "read",
  "engines": ["claude"],
  "updates": false
}
```

| Regulă | Ce face |
|---|---|
| `vault` | Folderul notițelor, același pentru toți. `~` e contul omului. |
| `phone` | `false` oprește accesul de pe telefon. |
| `conversations` | `false` oprește importul conversațiilor din Claude Code și Codex. |
| `mcp` | `full`, `read` (asistenții doar citesc) sau `off`. |
| `engines` | Cine poate citi documentele la „Fă wiki-ul”: `claude`, `codex`, `ollama`. `[]` oprește butonul și comanda, `["ollama"]` ține textul pe calculator (modelele din cloudul Ollama sunt refuzate). Fără regulă, merg toți, în afară de `mcp: "off"`. |
| `updates` | `false` oprește actualizările: `thinkfold update`, butonul din Setări și verificarea zilnică. |

- `engines` nu atinge calea prin MCP: un asistent legat prin MCP poate citi documentele chiar cu `engines: []`. Ca să oprești și asta, pune `"mcp": "off"`.
- Regulile câștigă în fața alegerilor omului.
- O regulă scrisă greșit oprește aplicația, cu un mesaj clar. Nu e ignorată.
- Încerci o politică înainte s-o pui: `THINKFOLD_POLICY=./policy.json thinkfold doctor`.
- Pe Windows, dă drept de scriere în `C:\ProgramData\Thinkfold` doar administratorilor. Altfel, oricine ar putea crea fișierul.

Regulile țin aplicația. Un om care are voie să ruleze orice program poate citi fișierele și altfel.

## De știut pentru evaluare

- **Date:** rămân în folderul omului. Copiile de siguranță sunt cele pe care le faci deja pentru fișierele lui.
- **Asistenți:** textul deschis de un asistent ajunge la furnizorul lui, după contractul firmei cu acel furnizor.
- **Documente:** textul se citește pe calculator. La „Fă wiki-ul”, ajunge la furnizorul asistentului ales, prin contul omului, iar aplicația spune asta înainte. Asistentul pornește fără unelte, fără acces la fișiere și fără serverele MCP ale omului. O trecere se pornește doar de pe calculator, nu de pe telefon.
- **Urme:** `~/.thinkfold/jurnal.jsonl` ține ce a schimbat fiecare asistent, fără textul notițelor.
- **Rețea:** ascultă doar pe `127.0.0.1`. Accesul de pe telefon trece prin Tailscale și respectă regulile rețelei voastre.
- **Licențe:** `THIRD-PARTY.md`, din pachet, are toate bibliotecile și textul licențelor.
- **Amenințări acoperite și neacoperite:** [SECURITY.md](../SECURITY.md).

Ce nu există: autentificare unică (SSO), administrare centrală, certificări, suport cu termen garantat.
