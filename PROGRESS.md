# Progress

As of 2026-12-30

## Status

M0 is done: project scaffold, Claude Code setup (permissions, hooks, `reviewer`, `finish-feature`), CI and feature list. The app shows only a placeholder page. None of the 24 features in `feature_list.json` has been started.

The repository is public, which GitHub Pages requires on the free plan. That settles the hosting item in handover section 9.

## Next step

M1 starts with `config-validation`. The questions below come first, because the answers decide which fields `config/spots.json` needs.

## Open questions for the owner

Values still missing, from handover section 9:

- Spots: name, coordinates, sports, good wind and swell directions, offshore sectors
- Gear: wing and sail sizes with their wind range, upper wind limit per sport
- Surf: limits for swell height and period, wind limits in knots
- Times: from when on weekdays and weekends, minimum length of a time window
- Interface: confirm the answer card plus timeline

Gaps in the rules of handover section 3:

1. **Directions between the sectors:** a direction more than 15° outside the good sector that is not offshore has no rating. The handover also calls "blocked" directions red without defining them. Proposal: every direction more than 15° outside counts as blocked and is red.
2. **Side-shore wind:** the configuration knows only the offshore sector, so onshore and side-shore are not defined. For surfing, side-shore wind also has no rating.
3. **Disagreeing models:** no number says when models "diverge strongly", for example a difference in knots or degrees.
4. **Offshore in only one model:** the rating uses the mean direction. It can lie outside the offshore sector even though one model reports offshore wind. Proposal: red as soon as one model reports it.
5. **Hours with a single model:** ICON-D2 ends before the 48 hours are over (see below). Only ECMWF is left then, with nothing to compare it to. Can such an hour be green?
6. **Gear for surfing:** the acceptance criteria want the matching gear on the answer card, but the gear list has only wings and sails. Should Waves mode name a board?

For thunderstorms the feature list takes the strict reading: one model is enough for red, because weather codes cannot be averaged.

Approval needed in M1: the dev dependency `@vitest/coverage-v8`, to measure the goal of 90 % coverage (feature `rule-coverage`).

## Open-Meteo, checked on 2026-12-30

Both APIs can be called directly from the browser, so no forwarding function is needed. A page on `http://localhost` in Brave (Chromium 158) received complete data:

| API | Models | Result |
| --- | --- | --- |
| Forecast | `icon_d2,ecmwf_ifs025` in one call | 48 hours of mean wind, gusts, direction and weather code from both models |
| Marine | `ewam` | 48 hours of swell height, period and direction |

Both send `access-control-allow-origin: *`, which allows every website. Safari on the iPhone and GitHub Pages have not been tested yet.

For M2:

- With several models in one call, each field name ends in the model name, for example `wind_speed_10m_icon_d2`.
- `forecast_days=2` starts at midnight. `forecast_hours=48` covers the 48 hours from now.
- With `forecast_hours=48`, ICON-D2 had no values for the last 2 hours. ECMWF and EWAM covered all 48.
