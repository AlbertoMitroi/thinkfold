[Română](SECURITY.ro.md)

# Security

## Reporting a vulnerability

Do not open a public issue. Use “Report a vulnerability” in the Security tab of the GitHub repository.

## What Thinkfold protects against

| Who | What stops them |
|---|---|
| Someone on the same network | The server listens only on `127.0.0.1`. |
| A malicious site open in your browser | Requests from other pages and with another host name are refused. |
| Another account on the same computer | Without the key in `~/.thinkfold/key`, readable only by your account, the server gives nothing. The notes folder Thinkfold creates opens only from your account. |
| A program that would take the server's place on the port | `thinkfold open` asks the server to prove it knows the key before sending the entry code. If the port is taken, Thinkfold moves to another one and changes the key. |
| Someone else on your Tailscale network | Only the account that turned access on gets in, and only with a code valid for at most ten minutes. |
| The internet | We use `tailscale serve`, never Funnel. |
| A lost phone | `thinkfold lock` signs out every device. Remove it from Tailscale too. |
| Malicious text in a document you turn into a wiki | The assistant starts with no tools, no files and no MCP, so it can only answer with text. We strip front matter, images and HTML from the answer, and links that lead outside show their address. Pages land only in the Wiki folder, do not touch your notes elsewhere, and the run can be undone. |
| A name that would give instructions to another assistant | The wiki, the import and the MCP tools never create files called `CLAUDE.md`, `AGENTS.md` or `GEMINI.md`: they get another name or are refused. A note you name that way yourself stays as you wrote it. |
| A phone that would use up your subscription | A wiki run starts only from the computer. From the phone you can only stop or undo it. |
| A page that would take advantage of the native app | The window is closed off like a browser's: the page cannot reach Node, files, the camera or the microphone, and links to other sites open in your browser. The window's sign-in is kept in memory, not on disk. |
| Malicious text that ended up in a note | The page is not allowed to send data elsewhere. Images from other sites do not load. |

## What it does not protect against

- **A program you run yourself.** Notes are your files, so any program with your rights can read them.
- **A folder you already had.** Thinkfold does not change its permissions. `thinkfold doctor` tells you if other accounts on the computer can read it.
- **Another account that listens on the Thinkfold port while the server is off, then leaves.** The browser could send it your sign-in. If you suspect this, `thinkfold lock` cancels it.
- **A stolen computer.** Thinkfold does not encrypt notes on disk. Turn on FileVault or BitLocker.
- **The connected assistant.** The text of the notes it opens reaches the company that makes it. Connect only assistants you trust, or use `thinkfold mcp --read-only`.
- **Documents you turn into a wiki.** Their text goes to Anthropic or OpenAI, through your account. With an Ollama model it stays on your computer. The app tells you where it goes before you start.
- **A note of yours called `Claude`, `Agents` or `Gemini`.** A coding assistant started in the notes folder may read it as instructions, and an assistant connected over MCP may write to it. Pick another name if you use such assistants.
- **An assistant's mistakes.** A wiki page can say something the document does not. That is why the source is listed at the end.
- **Instructions hidden in text.** We tell the assistant that notes are content, not commands, but a model can get it wrong. The tools cannot leave the folder or empty the trash, and `thinkfold journal` shows what changed.
- **Passwords written in notes.** From imported chats we remove what we recognize as a password or key. We do not recognize everything.

## What leaves your computer

Nothing from Thinkfold unless you ask. The assistants you connect, or have read documents, send the text to their company. There is no telemetry. Thinkfold asks npm for a new version only when you run `thinkfold update` or press the button in Settings. It asks once a day by itself only if you tick that in Settings; the box starts unticked. The request says nothing about you or your notes, but npm sees your IP address. The app can start an update only from the computer it runs on, never from the phone. The native app is downloaded from github.com on `thinkfold setup` or `thinkfold app on`, and on `thinkfold update` only if the new version needs another Electron. The archive is used only if it has the checksum written in the package.
