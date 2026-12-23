[Română](CONTRIBUTING.ro.md)

# Contributing

Issues and pull requests can be written in English or Romanian. Everyone taking part follows the [code of conduct](CODE_OF_CONDUCT.md).

1. For a larger change, open an issue first, so we can talk about it.
2. Read [AGENTS.md](AGENTS.md) (in Romanian): where each thing lives and which rules keep notes safe.
3. Work on a throwaway folder, never on your own notes:

   ```bash
   cd app
   pnpm install
   THINKFOLD_VAULT=/tmp/thinkfold-test pnpm dev
   ```

4. Before the pull request, from `app/`:

   ```bash
   pnpm typecheck
   pnpm test
   pnpm test:mcp
   pnpm build
   pnpm test:app
   pnpm pachet
   pnpm test:pachet
   ```

   `pnpm pachet` builds the package. `pnpm test:pachet` installs it into a made-up account and uses it from start to finish, without touching your own installation. For changes to the public pages, also run `pnpm build:site && pnpm test:site`.

A few things to keep in mind:

- Every text a user sees exists in Romanian and English.
- Code comments are short, in Romanian, and say why.
- Never paste your own notes into an issue, a test or a screenshot.

Contributions are under the project license, Apache-2.0.
