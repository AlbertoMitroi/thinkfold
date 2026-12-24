# Thinkfold in a company

Thinkfold runs in each person's account, on their own computer. There is no central server, no accounts to manage and no data collected by us.

The Romanian version is in [firme.md](firme.md).

## Installing on many computers

- The package is a single file, `thinkfold-<version>.tgz`. It contains every library, so it installs without internet too: `npm install -g ./thinkfold-<version>.tgz`.
- It needs Node 22 or later. It does not need admin rights.
- For each person: `thinkfold setup --yes --no-open`. Exit code 0 means everything worked, 3 means the app works but an optional step did not (for example, starting with the computer is blocked).
- The language is English unless you say otherwise: `thinkfold setup --yes --no-open --lang es`. Each person can change it later in Settings.
- `setup` downloads the native app (Electron) from github.com, once. Without internet, give it the archive from disk: `THINKFOLD_ELECTRON=<path>/electron-v<version>-<system>.zip thinkfold setup --yes --no-open`. The version and the checksums are in `app/cli/electron.json`, and an archive with another checksum is refused. With `--no-app` nothing is downloaded and Thinkfold opens in a browser window.
- `thinkfold status --json` and `thinkfold doctor --json` can be read by a management tool.

## Rules

Put a `policy.json` file where people cannot change it:

| System | Location |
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

| Rule | What it does |
|---|---|
| `vault` | The notes folder, the same for everyone. `~` is the person's home folder. |
| `phone` | `false` turns off access from the phone. |
| `conversations` | `false` turns off importing conversations from Claude Code and Codex. |
| `mcp` | `full`, `read` (assistants can only read) or `off`. |
| `engines` | Who may read documents when a wiki is built from them: `claude`, `codex`, `ollama`. `[]` turns off the button and the command, `["ollama"]` keeps the text on the computer (Ollama's cloud models are refused). Without this rule all are allowed, unless `mcp` is `off`. |
| `updates` | `false` turns off updates: `thinkfold update`, the button in Settings and the daily check. |

- `engines` does not cover MCP: an assistant connected over MCP can read the documents even with `engines: []`. To stop that too, set `"mcp": "off"`.
- The rules win over the person's own choices.
- A mistyped rule stops the app, with a clear message. It is not ignored.
- Try a policy before you roll it out: `THINKFOLD_POLICY=./policy.json thinkfold doctor`.
- On Windows, give write access to `C:\ProgramData\Thinkfold` only to administrators. Otherwise anyone could create the file.

The rules bind the app. Someone who is allowed to run any program can read the files some other way.

## For your review

- **Data:** it stays in the person's folder. Backups are the ones you already make of their files.
- **Assistants:** text opened by an assistant goes to its provider, under your company's contract with that provider.
- **Documents:** the text is read on the computer. When a wiki is built, it goes to the provider of the chosen assistant, through the person's own account, and the app says so first. The assistant starts with no tools, no file access and none of the person's MCP servers. A run starts only from the computer, not from the phone.
- **Traces:** `~/.thinkfold/jurnal.jsonl` keeps what each assistant changed, without the text of the notes.
- **Network:** it listens only on `127.0.0.1`. Phone access goes through Tailscale and follows your network's rules.
- **Licenses:** `THIRD-PARTY.md`, in the package, lists every library and its license text.
- **Threats covered and not covered:** [SECURITY.md](../SECURITY.md).

What does not exist: single sign-on (SSO), central administration, certifications, support with a guaranteed response time.
