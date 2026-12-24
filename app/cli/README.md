# Thinkfold

A second brain on your own computer: notes, daily pages, boards and chats with your AI assistants, kept as Markdown files. Assistants work with them over MCP.

```bash
npm install -g thinkfold
thinkfold setup
```

- `thinkfold setup --dry-run` shows what it would do, without changing anything.
- `thinkfold connect` connects Claude, Codex, Cursor, OpenCode, VS Code and others.
- `thinkfold sources add contract.pdf`, then `thinkfold wiki --new`: an assistant makes linked pages from your documents.
- `thinkfold export "Garden plan" --to docx` turns a note into a Word file.
- `thinkfold phone on` opens your notes on your phone, over your own Tailscale network.
- `thinkfold lang es` sets the language, by its code: `en`, `ro`, `es`, `pt`, `fr`, `de`, `it`, `pl`, `ru`, `tr`, `id`, `hi`, `ja`, `ko` or `zh`. `thinkfold help` lists every command.

You need Node 22 or later. Runs on macOS, Windows and Linux. Sends nothing anywhere unless you ask.

Documentation: https://thinkfold.app

## În română

Al doilea creier, pe calculatorul tău: notițe, zile, planșe și conversațiile cu asistenții, ca fișiere Markdown. Asistenții lucrează cu ele prin MCP.

```bash
npm install -g thinkfold
thinkfold setup
```

- `thinkfold setup --dry-run` arată ce face, fără să schimbe ceva.
- `thinkfold connect` conectează Claude, Codex, Cursor, OpenCode, VS Code și alții.
- `thinkfold sources add contract.pdf`, apoi `thinkfold wiki --new`: un asistent face pagini legate din documentele tale.
- `thinkfold export "Plan de grădină" --to docx` face un fișier Word dintr-o notiță (`--to html`, `md` sau `txt`; dintr-un dosar iese o arhivă). `--out <cale>` alege unde, `--force` scrie peste. Planșele se desenează și PDF-ul se face doar din aplicație.
- `thinkfold phone on` îl deschide pe telefon, prin rețeaua ta Tailscale.
- `thinkfold lang es` alege limba aplicației și a terminalului, după codul ei (și din Setări). Până alegi, o dau browserul sau sistemul, iar `THINKFOLD_LANG` o schimbă pentru o rulare.
- `thinkfold help` arată toate comenzile.

Are nevoie de Node 22 sau mai nou. Merge pe macOS, Windows și Linux. Nu trimite nimic nicăieri fără să ceri tu.

Documentația: https://thinkfold.app
