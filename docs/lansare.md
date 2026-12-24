# O versiune nouă

Nimic nu se publică fără acordul lui Alberto. Comenzile se rulează din `app/`, într-un checkout curat, cu exact codul care e pe GitHub: aici, worktree-ul `lansare`. Un `.next` rămas de la o versiune veche oprește construirea.

## Numărul

Trei numere, după [Semantic Versioning](https://semver.org): `0.2.0` aduce ceva nou, `0.2.1` doar repară. Un număr publicat nu se mai folosește, nici pe npm, nici ca tag.

## Pașii

1. În `app/package.json` pui versiunea, iar în `app/src/core/news.ts` ce se schimbă pentru om, în română și în engleză. Apoi traducerile (`docs/limbi.md`).
2. `pnpm lansare --scrie` rescrie `CHANGELOG.md` și `CHANGELOG.ro.md`. `pnpm test` pică dacă ai uitat.
3. `pnpm pachet`, apoi verificările din `AGENTS.md`, pe Mac și cu `pnpm test:linux`.
4. Codul se urcă pe GitHub. Un push nu pornește nimic acolo. Testul de Windows se pornește cu mâna: `gh workflow run ci.yml`.
5. Pachetul se publică pe npm. Aici e nevoie de codul 2FA al lui Alberto:

   ```bash
   npm publish ./pachet/thinkfold-<versiune>.tgz
   ```

   `./` contează: fără el, npm crede că e un depozit de pe GitHub.

6. `pnpm lansare` pune tag-ul `v<versiune>` și face release-ul de pe GitHub.

## Ce face `pnpm lansare`

Întâi verifică, apoi arată textul și întreabă. Fără un „da”, nu publică nimic.

- **Pachetul de pe npm e cel construit aici.** `pnpm pachet` scrie în `pachet/sursa.json` suma de control a arhivei și amprenta folderului `app` din git.
- **Tag-ul arată exact codul din pachet.** Caută pe `main`, pe GitHub, commit-ul cu aceeași amprentă, chiar dacă între timp s-au urcat altele.
- **Un tag publicat nu se mută.** Dacă există pe alt commit, se oprește.
- **Nu publică adresa de mail de pe calculator.** Tag-ul poartă numele și adresa din commit-ul public.

După o întrerupere, rulezi din nou aceeași comandă: ce e făcut nu se reface.

Pentru o versiune mai veche, al cărei pachet nu mai e aici, commit-ul îl spui tu:

```bash
pnpm lansare 0.1.0 --din <commit>
```

Pachetul 0.1.0 de pe npm e făcut din `52ed1a6`: reconstruit de acolo, are aceleași fișiere, în afară de cele care poartă numărul ales de Next la întâmplare la fiecare construire.
