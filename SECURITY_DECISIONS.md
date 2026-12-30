# Security decisions

Every decision from the list "Stop and ask before" in `CLAUDE.md` is recorded here with date and reasoning, newest first. Only the repository owner approves them.

## 2026-12-30: Rating rules for M1

### Strong wind when surfing in the Baltic (not confirmed yet)

The handover rates strong onshore wind as red for surfing. The owner suggested an exception for the Baltic, because waves usually come there only with strong wind. Proposed for Weissenhaus, Timmendorfer Strand, Göhren, Prora and Vitte: wind from every direction that is not offshore, so also side-shore, is green up to 25 kn and yellow up to 30 kn. The owner has to confirm this before `surf-profile` implements it.

The surf profile has no gust limit. In the hours that would have been green there in the last three years, gusts reached up to 42 kn.

No other rule of the handover is relaxed. Offshore wind stays red for wind sports. Thunderstorms and darkness stay red for every sport.

## 2026-12-30: M0 setup

### Four dev dependencies, no runtime dependencies

`vite`, `typescript`, `vitest` and `@biomejs/biome`. The first three are set by the handover. Biome does the linting and formatting instead of ESLint with Prettier, because it adds 2 packages instead of 91 and supports TypeScript 7.

`.npmrc` turns off install scripts, so a compromised package cannot run code during `npm install` or `npm ci`. Only the optional package `fsevents` has such a script, and everything works without it.

### Node 26

Node 25 has had no security updates since June 2026. Node 26 is supported until April 2029. `package.json` sets the version for this project and for CI.

### CI workflow on pull requests

`.github/workflows/ci.yml` runs lint, tests, build, `npm audit` and Gitleaks. It has a read-only token and no secrets. It uses only GitHub's own actions `checkout` and `setup-node`, pinned to commits, because a version tag can be moved to different code later.

### Gitleaks as a pinned download

CI downloads Gitleaks 8.30.1 from its GitHub release and checks the SHA-256 before running it. The official `gitleaks-action` would be a third-party action with access to the workflow's token. The price: new versions have to be entered by hand.

### Permissions and hooks for Claude Code

`.claude/settings.json` allows and denies the commands from handover section 5. A hook blocks tool calls whose command, path or URL names a `.env` file or a variant such as `.env.local`, `.envrc` or `prod.env`. A second hook limits the `reviewer` to commands that only read.

Known limits:

- Deny rules compare the text of a command. They stop `curl ...`, but not `/usr/bin/curl ...` or a script that opens a connection itself. They know the usual spellings of a force push, but not `git push -uf` or `git push --mirror`. No push is on the allow list, though.
- `git diff` is allowed with all its options, and `git diff --output=<file>` writes a file.
- The `.env` hook sees only names. `cat .e*`, quotes inside the name or a recursive search still reach such a file. This project has none and needs none.
- The `reviewer` may run `npm test` and `npm run lint`. Both run what the branch under review defines, and that could write files.
- Nothing on GitHub protects `main` yet. The ban on force pushes applies only to Claude Code on this computer.

If the `.env` hook fails, for example because `jq` is missing, it blocks every tool call. To repair it, fix the script or remove the hook from `.claude/settings.json` by hand.

### Open-Meteo stays the only network target

Both Open-Meteo APIs accept requests directly from the browser (see `PROGRESS.md`). The app needs no forwarding function and contacts no other service.

### `.DS_Store` removed from Git

The file was committed by accident in `afc89e4`. It contains only the folder name `docs`. It stays in the history, because that is harmless and removing it would need a force push. `.gitignore` now excludes it.
