# Spot Checker

Personal web app: rates wind and wave forecasts for my spots on demand
(wingfoil, windsurf, surf). Single user, non-commercial, no own server.
Must stay portable to a native iPhone app later.

Full context and rules: `docs/HANDOVER.md`.

## Commands
- Dev server: `npm run dev`
- Tests: `npm test`
- Lint and format: `npm run lint && npm run format`
- Build: `npm run build`

## Structure
- `src/rules/`: rule engine per profile (wind, waves), pure functions, no network
- `src/data/`: Open-Meteo fetching (Forecast, Marine) and model comparison
- `src/ui/`: answer card, timeline, mode switch
- `config/spots.json`: spots, sports, thresholds
- `tests/fixtures/`: recorded API responses

## Workflow
1. At the start, read `PROGRESS.md`, `feature_list.json` and
   `git log --oneline -20`, then run `npm test`.
2. Exactly one feature from `feature_list.json` per session.
   Plan first, then test, then code.
3. In `feature_list.json`, only change the `passes` field, and only after tests pass.
4. Before finishing, run the `reviewer` subagent.
5. Finally, run the `finish-feature` skill.
6. Work only on feature branches, never directly on `main`.

## Conventions
- TypeScript strict mode; unit in the name (`windKn`, `directionDeg`, `swellM`)
- Always use explicit time zones (Europe/Berlin)
- Thresholds only in `config/spots.json`, never in code
- `src/rules/` and `src/data/` import nothing from `src/ui/` and use no
  browser APIs (no DOM, no `localStorage`), so they can move to a native app
- Code, comments and commit messages in English
- Show the Open-Meteo attribution (CC BY 4.0) in the app

## Stop and ask before
- adding dependencies or third-party GitHub Actions
- changing `.github/workflows/`, hosting or permissions
- any network target other than the Open-Meteo APIs
- relaxing "offshore = red" (wind sports) or "thunderstorm = red"
- deleting files outside `src/` and `tests/`

Record each such decision with date and reasoning in `SECURITY_DECISIONS.md`.

## Never
- read or print `.env`
- put home coordinates or personal data in code, tests or logs
- add tracking or analytics
- `git push --force`
