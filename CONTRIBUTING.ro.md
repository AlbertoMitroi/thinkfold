[English](CONTRIBUTING.md)

# Cum contribui

Issue-urile și pull request-urile pot fi în română sau în engleză. Toți cei care participă respectă [codul de conduită](CODE_OF_CONDUCT.md).

1. Pentru o schimbare mai mare, deschide întâi un issue, ca să vorbim despre ea.
2. Citește [AGENTS.md](AGENTS.md): acolo e unde stă fiecare lucru și ce reguli țin notițele în siguranță.
3. Lucrează pe un folder de probă, niciodată pe notițele tale:

   ```bash
   cd app
   pnpm install
   THINKFOLD_VAULT=/tmp/proba pnpm dev
   ```

4. Înainte de pull request, din `app/`:

   ```bash
   pnpm typecheck
   pnpm test
   pnpm test:mcp
   pnpm build
   pnpm test:app
   pnpm pachet
   pnpm test:pachet
   ```

`pnpm test:pachet` instalează pachetul construit într-un cont inventat și îl folosește de la capăt la coadă. Nu atinge instalarea ta. La paginile publice, rulează și `pnpm build:site && pnpm test:site`.

De ținut minte:

- Orice text pe care îl vede un om există în română și în engleză.
- Comentariile din cod sunt scurte, în română, și spun de ce.
- Nu pune niciodată notițele tale într-un issue, într-un test sau într-o captură.

Contribuțiile intră sub licența proiectului, Apache-2.0.
