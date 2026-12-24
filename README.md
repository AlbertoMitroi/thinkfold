[Română](README.ro.md)

# Thinkfold

**Your notes and your AI’s memory, in one app.** A second brain on your own computer: you write and draw, ideas link to each other, and the AI assistants you work with search and take notes in the same place.

![License: Apache-2.0](.github/badges/license.svg) ![Node 22+](.github/badges/node.svg) ![macOS, Windows, Linux](.github/badges/platforms.svg)

**[Try the demo](https://thinkfold.app/demo)** in your browser · [Website](https://thinkfold.app) · [Install](#install) · [Help](https://thinkfold.app/help)

![A note in Thinkfold, with its links in the side panel](app/site/public/capturi/en/aplicatia-1280.webp)

- **Yours.** Notes are Markdown files in an ordinary folder. No account, no cloud, no telemetry.
- **For assistants.** Claude Code, Codex, Cursor, OpenCode and others search, read and write them over MCP.
- **A real app.** It has its own window, icon and menu on macOS, Windows and Linux. It is not a browser tab.
- **On your phone too.** Through your own Tailscale network, encrypted, with nothing open to the internet.
- **Free and open source.** The interface is in 15 languages: English, Romanian, Spanish, Portuguese, French, German, Italian, Polish, Russian, Turkish, Indonesian, Hindi, Japanese, Korean and Chinese.

## Install

Paste this into an AI assistant that can run commands:

> Install Thinkfold on my computer, as a local app, and connect it to yourself over MCP. Read https://thinkfold.app/install.md and follow the steps there. Tell me what you are about to do before you install anything.

Or do it by hand, with Node 22 or later:

```bash
npm install -g thinkfold
thinkfold setup
```

`thinkfold setup` shows its plan and asks before it starts. `thinkfold setup --dry-run` only shows the plan. No administrator rights are needed.

`setup` starts in English and first asks which language you want. To skip the question: `thinkfold setup --lang es`.

`setup` also adds the native app, made with Electron. For it, it downloads one archive of 121-159 MB from github.com, once, verifies its checksum and starts it as a trial. If it does not run on your computer, Thinkfold opens in a browser window, with the same notes. To skip the download: `thinkfold setup --no-app`.

Every change is tested on macOS, Windows and Linux. Day to day, it has only been used on macOS so far, so [tell us](https://github.com/AlbertoMitroi/thinkfold/issues) if something does not work on the other two.

## What it does

- **Notes** in Markdown, with autosave, a `/` menu and `[[` links.
- **Folders**, nested as deep as you like. Notes and boards about the same thing live together.
- **Boards** (Excalidraw) that show right inside notes.
- **Days, to-dos, tags** and a **map** of the links.
- **A calendar you can tear the page off.** Subscriptions, payments, birthdays and events, one note each. Check off what you have paid, and export everything as `.ics`. It only keeps notes: it pays nothing and connects to no bank.
- **A wiki from your documents.** Add PDF, Word, PowerPoint, HTML, Markdown, text or CSV files, and Claude, Codex or a local Ollama model turns them into short linked pages, each naming its source. A whole run can be undone.
- **Chats** from Claude Code and Codex, plus ChatGPT and Claude exports. They come in only if you ask, with recognized passwords and keys removed.
- **Import** from Obsidian, Notion or any Markdown folder. **Print or save** any note as PDF, Word, HTML, Markdown or text, and take everything with you as a ZIP.

## Connect your assistant

`thinkfold setup` connects the assistants it finds. Later, or one at a time:

```bash
thinkfold connect                # what was found and what is connected
thinkfold connect claude-code    # or codex, cursor, opencode
thinkfold connect --all
thinkfold connect --print        # the configuration, for any other MCP client
```

Restart the assistant afterwards. It can also connect to Claude Desktop, VS Code, GitHub Copilot, Gemini CLI and Windsurf. Run `thinkfold mcp --read-only` if it should only read, and `thinkfold journal` to see what assistants changed.

The text of the notes an assistant opens goes to the company that runs its model, under their terms.

## The `thinkfold` command

| Command | What it does |
|---|---|
| `thinkfold open` | open the app |
| `thinkfold app on` | add the native app; `app off` removes it and goes back to a browser window |
| `thinkfold connect` | which assistants were found and which are connected |
| `thinkfold phone on` | turn on access from your phone |
| `thinkfold search <words>` | search everything |
| `thinkfold add <text>` | add a line to today's page |
| `thinkfold calendar` | what is coming up; `calendar add`, `calendar done`, `calendar export` |
| `thinkfold sources add <files>` | import documents |
| `thinkfold wiki --new` | make pages from new documents, after telling you where the text goes |
| `thinkfold journal` | what assistants changed |
| `thinkfold doctor` | what works and what does not |
| `thinkfold lang es` | the language of the app and the terminal, by its code (`en`, `ro`, `fr`, `ja`…) |
| `thinkfold update` | get the new version; also in Settings, under Version |
| `thinkfold news` | what changed in each version |
| `thinkfold uninstall` | remove everything except your notes |

`thinkfold help` lists the rest. Add `--json` for scripts.

## Where your data is

Everything is in `~/Thinkfold`, as ordinary files:

| Folder | What is in it |
|---|---|
| `Notes/` | notes. `Notes/Wiki/` holds the pages made from documents |
| `Days/` | one note per day |
| `Calendar/` | one note per subscription, payment, birthday or event |
| `Boards/` | boards |
| `Files/` | images and attachments |
| `Chats/` | imported chats |
| `Sources/` | the text of imported documents, with the untouched originals in `Sources/Originals/` |
| `.trash/` | what you deleted |

A folder you make in the app is a real folder. Links follow note names, so moving a note breaks nothing. You can edit the files with other programs: changes show up by themselves, and if the same file changed in two places, the app asks instead of overwriting.

## On your phone

Install [Tailscale](https://tailscale.com/download) on the computer and the phone, with the same account, then run:

```bash
thinkfold phone on
```

Scan the QR code. The computer has to stay on. `thinkfold phone off` turns access off, and `thinkfold lock` signs out every device.

## Development

```bash
cd app
pnpm install
THINKFOLD_VAULT=/tmp/thinkfold-test pnpm dev
```

The public site is built separately, as static files: `pnpm build:site`, then `pnpm test:site`. The same build makes the demo at `/demo`: the real interface, in the browser, with sample notes kept in memory (`app/demo`, checked by `pnpm test:demo`). Its pages and texts are in `app/src/ui/site`.

## Contributing

Bug reports, ideas and pull requests are welcome, in English or Romanian. Start with [CONTRIBUTING.md](CONTRIBUTING.md) and the [code of conduct](CODE_OF_CONDUCT.md). Code comments and internal docs are in Romanian.

What changed in each version: [CHANGELOG.md](CHANGELOG.md).

## Security

The server answers only on your computer, and only to browsers you let in. What is and is not protected is in [SECURITY.md](SECURITY.md). Please report vulnerabilities privately. For companies: [docs/companies.md](docs/companies.md).

## License

[Apache-2.0](LICENSE). The licenses of the libraries used ship in the package, in `THIRD-PARTY.md`.
