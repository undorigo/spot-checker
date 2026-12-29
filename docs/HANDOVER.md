# Handover: Spot Checker

As of 2026-12-29 · Repository: `undorigo/spot-checker`

## 1. Goal and context

Spot Checker shows me on demand when conditions at my spots are good for wingfoiling, windsurfing or surfing, and which gear fits. It replaces checking several wind apps every day.

- **User:** only me. A private hobby project with no customers and no third-party data.
- **Second purpose:** a test run for highly autonomous development with Claude Code (CLAUDE.md, tests, subagents, hooks).
- **Separate from battery-storage-backtest:** own repository, own environment, no shared credentials.

**Non-goals for now:**

- no native iPhone app and no App Store
- no automatic messages: the app only responds when I ask
- no user accounts, no multi-user operation, no commercial use
- no own weather forecast: the app only evaluates existing forecasts
- no safety guarantee: the app never replaces my own judgement on site

## 2. Scope

Spot Checker is a web app on the iPhone home screen. Only when I tap "Check" does it fetch the current forecast and show the best option. There are no automatic notifications.

**Stage 1: MVP, web app on demand**

1. At the top I choose the mode **Wind** (wingfoil, windsurf) or **Waves** (surf). The last-used mode is preselected.
2. The app fetches the forecast for the next 48 hours for all matching spots: wind, gusts, direction, thunderstorms, and in Waves mode also swell.
3. It compares several weather models and rates each spot and hour against the profile of the sport.
4. It shows the result on three levels (see user interface).
5. If the fetch fails, the app says so clearly instead of showing stale data.

**User interface:**

- **Answer card at the top:** one sentence with the best option, e.g. "Today 16:00 to 19:00, Spot X, wingfoil with 5 m² wing, 17 to 21 kn", plus how much the models agree.
- **Timeline below:** one row per spot, one coloured cell per hour with wind speed or wave height and a direction arrow.
- **Spot detail:** the reasoning, e.g. "gusty" or "direction borderline", and the wind relative to the shore (onshore, side-shore, offshore).

**Stage 2: ideas for later**

- conversion into a native iPhone app, e.g. with Capacitor or React Native with Expo
- Siri shortcut "How's the wind?" that reads out the answer card
- notifications only for days I explicitly mark in advance
- session log with a "was good / was bad" rating to fine-tune the rules
- gear tracker and link to the maintenance log

## 3. Rules and configuration

Each sport has its own rule profile. For each spot and hour, the worst individual rating within its profile wins. The minimum winds come from me, the yellow ranges are proposals, and "open" values are still missing.

**Terms:**

- **Mean wind:** the average wind speed over about 10 minutes at 10 m height. It tells whether there is enough wind to ride.
- **Gusts:** short peaks lasting a few seconds. The gap to the mean wind shows how unsteady the wind is.
- **Swell:** waves generated far out at sea. What matters is height, period (seconds between two waves) and direction.

**Profile wind sports (wingfoil, windsurf):**

| Criterion | Green | Yellow | Red |
| --- | --- | --- | --- |
| Mean wind wingfoil (kn) | 15 or more | 13 to 15 | below 13 |
| Mean wind windsurf (kn) | 20 or more | 18 to 20 | below 18 |
| Upper limit mean wind (kn) | open | open | open |
| Gustiness (gust minus mean wind, kn) | up to 8 | 8 to 12 | above 12 |
| Wind direction | within the spot's allowed sector | up to 15° outside | offshore or blocked |

**Profile surf:**

| Criterion | Green | Yellow | Red |
| --- | --- | --- | --- |
| Swell height (m) | open | open | open |
| Swell period (s) | open | open | open |
| Swell direction | within the spot's sector | up to 20° outside | further outside |
| Wind (kn) | offshore or light | onshore, moderate | onshore, strong |

**All profiles:**

- Thunderstorms (weather code 95 to 99) are always red, and so is darkness (before sunrise +30 min, after sunset −30 min).
- **Offshore wind is always red for wind sports.** For surfing it is desirable. Only I may relax these rules.
- **Model comparison:** the rating uses the mean of several weather models. If they diverge strongly, green becomes yellow and the answer card shows "models disagree".
- Wind and swell directions state where they come *from*. Sectors crossing 0° (e.g. 340° to 20°) must work.

Example `config/spots.json` with placeholders instead of real values:

```json
{
  "default_mode": "wind",
  "spots": [
    {
      "name": "Example spot wind",
      "lat": null,
      "lon": null,
      "sports": ["wingfoil", "windsurf"],
      "good_wind_directions": [[200, 340]],
      "offshore": [[30, 150]]
    },
    {
      "name": "Example spot surf",
      "lat": null,
      "lon": null,
      "sports": ["surf"],
      "wave_model": null,
      "good_swell_directions": [[270, 330]],
      "offshore": [[60, 150]]
    }
  ],
  "profiles": {
    "wingfoil": { "mean_wind_min_kn": 15 },
    "windsurf": { "mean_wind_min_kn": 20 },
    "surf": { "swell_min_m": null, "period_min_s": null }
  }
}
```

## 4. Technical architecture

Spot Checker is a static web app without its own server. On demand it queries Open-Meteo directly from the browser, evaluates the data on the iPhone and shows the result. There are no secrets and no running costs.

```mermaid
flowchart LR
  A["Start query<br/>tap Check"] --> B["Fetch forecast<br/>Open-Meteo: wind and waves"]
  B --> C["Compare models<br/>mean and spread"]
  C --> D["Apply rules<br/>wind or waves profile"]
  D --> E["Show result<br/>answer card and timeline"]
  E --> F["iPhone<br/>web app on home screen"]
  B -. "fetch failed" .-> E
```

If the fetch fails, the app shows a clear error message instead of stale data.

| Component | Choice | Note |
| --- | --- | --- |
| Language | TypeScript | The rule engine runs in the browser; tests with Vitest |
| User interface | Web app (PWA), built with Vite | on iPhone via "Add to Home Screen" |
| Wind | [Open-Meteo Forecast API](https://open-meteo.com/) | [several models in one call](https://openmeteo.substack.com/p/best-weather-models-in-one-open-source), e.g. [ICON-D2](https://open-meteo.com/en/docs/dwd-api) (2.1 km, 48 h) and ECMWF |
| Waves | [Open-Meteo Marine API](https://open-meteo.com/en/docs/marine-weather-api) | swell height, period and direction; for Europe DWD EWAM (about 5 km, 78 h) |
| Configuration | `config/spots.json` | spots, sports, thresholds |
| Hosting | GitHub Pages | requires a public repository on the free plan, see constraints |

**Portability:** the rules (`src/rules/`) and data fetching (`src/data/`) are standalone TypeScript modules with no dependency on the user interface and no browser APIs. This lets them move unchanged into a native iPhone app later, e.g. with Capacitor or React Native with Expo. Home or lock screen widgets would additionally need a small piece of Swift.

**Constraints:**

- The free Open-Meteo API is for non-commercial use only, with fewer than 10,000 calls per day and data under CC BY 4.0 ([terms](https://open-meteo.com/en/terms)). Private home automation explicitly counts as non-commercial. The app must show the attribution.
- In one reported case, the Marine API's automatic model selection returned only empty values for a coastal point near Rotterdam; an explicitly chosen model returned data ([GitHub issue](https://github.com/open-meteo/open-meteo/issues/1364)). Therefore each surf spot sets its wave model, and empty values count as an error.
- M0 first checks whether Open-Meteo allows requests directly from the browser. If not, a small forwarding function is needed.
- On the free plan, GitHub Pages is only available for public repositories; private ones need GitHub Pro. The website itself is publicly reachable in both cases ([GitHub plans](https://docs.github.com/en/get-started/learning-about-github/githubs-plans)). Since the app contains no secrets, a public repository is acceptable.

## 5. Working with Claude Code

One Claude Code session works through the feature list, one feature per session. A separate, read-only reviewer checks every change. We do not use agent teams: for small, sequential tasks the [Claude Code documentation](https://code.claude.com/docs/en/agent-teams) recommends a single session or subagents.

| Component | Use in this project |
| --- | --- |
| `CLAUDE.md` | Short: goal, commands, conventions, escalation rules. |
| `feature_list.json` | All features with `"passes": false`. Claude changes only this field, and only after tests pass ([Anthropic, Nov 2025](https://anthropic.com/engineering/effective-harnesses-for-long-running-agents)). |
| `PROGRESS.md` | Status, next step, open questions. Updated at the end of every session. |
| Plan mode | Before every new feature: plan first, then implement. |
| Subagent `reviewer` | Read-only access, cheaper model. Checks the diff, tests and a security checklist. A separate reviewer, because agents rate their own work too favourably ([Anthropic, Mar 2026](https://anthropic.com/engineering/harness-design-long-running-apps)). |
| Skill `finish-feature` | Tests, linter, `feature_list.json`, `PROGRESS.md`, commit, in a fixed order. |
| Hooks | Before every tool call: block access to `.env`. After every code change: format automatically. |
| `.claude/settings.json` | Allowed: `npm test`, `npm run lint`, `npm run build`, `git status/diff/add/commit`. Denied: reading `.env`, `git push --force`, `curl`, `wget`. |
| Git | Work only on feature branches, pull request, merge only by me. |

**Every session:**

1. Read `PROGRESS.md`, `feature_list.json` and `git log`.
2. Run all tests. If something is red, fix it first.
3. Pick the next open feature and present a plan.
4. Write the test first, then the code.
5. Let the `reviewer` check the change and address its findings.
6. Run the `finish-feature` skill and end the session.

## 6. Security, secrets and escalation rules

The web app needs no secrets: Open-Meteo works without an API key, and there is no messenger bot. For the points below, Claude stops and asks me instead of deciding itself.

**Data:**

- No home coordinates or personal data in the repository; the spots are public beaches.
- The app sends only spot coordinates to Open-Meteo and nothing else to third parties. No analytics or tracking services.
- Gitleaks still runs on every pull request, in case a key slips in.

**Escalation rules: Claude stops and asks before**

- adding dependencies (npm packages, third-party GitHub Actions)
- changing `.github/workflows/`, hosting or permissions
- any network target other than the Open-Meteo APIs
- relaxing any safety rule in the rule set, especially "offshore = red" for wind sports and "thunderstorm = red"
- deleting files outside `src/` and `tests/`
- anything that changes the repository's visibility or sends data to third parties

Claude records each of these decisions with date and reasoning in `SECURITY_DECISIONS.md`. Hooks and deny rules in `.claude/settings.json` enforce the most important points technically, because an instruction alone is no guarantee.

**CI checks on every pull request:** tests, linter, Gitleaks, `npm audit` for known vulnerabilities in dependencies.

## 7. Acceptance criteria and test strategy

The rule engine is pure logic without network access and is fully tested automatically. I tick off the acceptance criteria myself after the test period; Claude only marks the technical features in `feature_list.json`.

**Test strategy:**

- Unit tests for every rule of both profiles with fixed sample data, at least 90 % coverage of the rule engine
- Recorded Open-Meteo responses (Forecast and Marine) in `tests/fixtures/`, no network in the test suite
- Mandatory edge cases: sectors crossing 0°, daylight saving time changes, time zone Europe/Berlin, missing values, empty wave data at coastal points, timeouts, disagreeing models
- Browser UI test for answer card, timeline and mode switch

**MVP acceptance criteria, signed off by me:**

- [ ] Tapping "Check" shows the answer card with the best option within about 5 seconds.
- [ ] Wind mode and Waves mode each rate against their own profile.
- [ ] Offshore wind in wind sports and thunderstorms always result in red.
- [ ] The answer card names spot, time window, mean wind and gusts or swell, and the matching gear.
- [ ] Disagreeing models show a visible notice.
- [ ] A failed fetch shows a clear error message instead of stale data.
- [ ] Over two weeks of everyday use, the recommendations match my own judgement on site.
- [ ] All tests and CI checks are green, and `feature_list.json` shows all MVP features with `"passes": true`.

## 8. Milestones and token budget

Seven milestones lead from the empty repository to a two-week test period. Day-to-day use consumes no tokens, because the app runs without Claude.

1. **M0 Scaffold:** `CLAUDE.md`, `.claude/settings.json`, hooks, subagent, skill, CI, `feature_list.json`, `PROGRESS.md`. Plus a quick check whether Open-Meteo is reachable directly from the browser.
2. **M1 Rule engine:** both profiles with all rules and tests, no network.
3. **M2 Data fetching:** Forecast and Marine API, several models, mean and spread, recorded test responses.
4. **M3 User interface:** answer card, timeline, mode switch, error message.
5. **M4 On the iPhone:** hosting, installation on the home screen, first use at the spot.
6. **M5 Test period:** two weeks of everyday use, then fine-tune the thresholds.
7. **M6 Decision:** which stage 2 ideas come next.

**Token budget:**

- One feature per session, then `/clear`; tighten long sessions with `/compact`.
- Planning with the strongest model; the `reviewer` runs on a cheaper model (set in its definition).
- No agent teams: each teammate is a separate Claude instance, so usage grows with every additional one ([documentation](https://code.claude.com/docs/en/agent-teams)).
- Tests without network, short outputs, small test files.
- Always limit unattended runs with `claude -p` using `--max-turns`.
- Check usage after M1 and derive a budget per milestone.

## 9. Open items

Only the hosting confirmation is needed for M0. I will provide spots and gear before M1.

- [x] Create repository: `undorigo/spot-checker`
- [x] Confirm stack: TypeScript web app without a server
- [x] Language for code, comments and project files: English
- [ ] Confirm the repository is public (required for GitHub Pages on the free plan)
- [ ] Spots: name, coordinates, sports per spot, good wind and swell directions, offshore sectors
- [ ] Gear: wing and sail sizes with wind range in knots, upper limit per sport
- [ ] Surf: minimum swell height and period, wind limits in knots
- [ ] Times: from when on weekdays, weekends, minimum length of a time window
- [ ] User interface: confirm answer card plus timeline or choose an alternative

## 10. Kick-off prompt for M0

Start Claude Code in plan mode in the repository and use:

> Read `docs/HANDOVER.md` and `CLAUDE.md`. Implement milestone M0 on a new branch `m0-setup`: scaffold the TypeScript/Vite project, create `.claude/settings.json`, the hooks, the `reviewer` subagent, the `finish-feature` skill, the CI workflow, `feature_list.json`, `PROGRESS.md` and `SECURITY_DECISIONS.md`, and check whether Open-Meteo accepts requests directly from the browser. Show me the plan first. Stop and ask before anything on the escalation list. When done, open a pull request.
