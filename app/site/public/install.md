# Install Thinkfold

This page is for an AI assistant that can run commands on the person's computer. If you are the person, you can follow the same steps. În română: https://thinkfold.app/ro/install.md

Thinkfold is a local second brain: Markdown notes in a folder on the computer, an app that opens them, and an MCP server through which assistants work with them. It is free and open source: https://github.com/AlbertoMitroi/thinkfold

## Rules for the assistant

- Tell the person what you are about to do and wait for a “yes” before step 2 and before step 3.
- Do not use `sudo` and do not ask for passwords. Nothing here needs them.
- If a command fails, show the message. Do not work around it by changing system settings.
- Do not turn on phone access or import chats unless you are asked to.

## 1. Check Node

```bash
node --version
```

It has to be 22 or later. If it is missing or older, suggest the LTS version from https://nodejs.org, or the version manager the person already has, and wait for their approval.

## 2. Install

```bash
npm install -g thinkfold
```

If you get `EACCES`, npm's global folder belongs to the administrator. Do not use `sudo`. On macOS and Linux, with the person's approval:

```bash
npm install -g --prefix ~/.local thinkfold
```

The command is then `~/.local/bin/thinkfold`.

## 3. Show the plan, then set it up

```bash
thinkfold setup --dry-run --lang <code>
```

`--lang` is the language of the app and the terminal. Use the one the person writes to you in, if it is on this list: `en`, `ro`, `es`, `pt`, `fr`, `de`, `it`, `pl`, `ru`, `tr`, `id`, `hi`, `ja`, `ko`, `zh`. Without `--lang`, it is English.

Show the person the output. Say which language the app will be in, where the notes will live, that the app will start with the computer, how much is downloaded from github.com for the native app, and which assistants will be connected. Also say that the text of the notes an assistant opens reaches the company that makes it.

Once they agree:

```bash
thinkfold setup --yes --lang <code>
```

If they want something else:

- another folder: `--vault "<folder>"`
- only some assistants: `--connect claude-code,codex`, or `--connect none`
- no autostart: `--no-service`
- no native app and no download for it: `--no-app` (Thinkfold opens in a browser window)
- no app and no icon: `--no-shortcut`

Exit code 3 means the app works but an optional step failed. The output says which one.

## 4. Check

```bash
thinkfold doctor
```

If your assistant is not on the list, connect it using its own configuration format, with the data from:

```bash
thinkfold connect --print
```

## 5. Tell the person what they have

- The app has opened by itself. They can reopen it from the Thinkfold icon or with `thinkfold open`.
- The assistant has to be restarted to see the Thinkfold tools.
- A good first question: “What do you know about me from Thinkfold?”

Offer these, without doing them on your own:

- **Old chats** from Claude Code and Codex: `thinkfold talks` only counts them, `thinkfold talks --write` imports them.
- **Documents** (PDF, Word, PowerPoint, HTML, Markdown, text, CSV): `thinkfold sources add <file>` imports them, and `thinkfold wiki --new --with claude` (or `codex`, `ollama`) turns them into wiki pages. First tell the person where the text goes: with `claude` or `codex` it goes to the provider, out of their subscription. Without `--yes` the command only shows what it would send; add `--yes` once they agree. `thinkfold wiki undo` undoes it.
- **Subscriptions, bills, birthdays**: `thinkfold calendar add <name> --day YYYY-MM-DD` (`--kind subscription|payment|birthday|event`, `--every monthly|yearly`) puts them on the calendar. It only keeps notes and pays nothing.
- **Phone**: with Tailscale on both devices, on the same account, `thinkfold phone on` shows a QR code.

## Uninstall

Once the person agrees:

```bash
thinkfold uninstall --yes
npm uninstall -g thinkfold
```

The notes stay in their folder.
