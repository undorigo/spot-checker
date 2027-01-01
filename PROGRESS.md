# Progress

As of 2027-01-01

## Status

M0 is done and merged: project scaffold, Claude Code setup (permissions, hooks, `reviewer`, `finish-feature`), CI and feature list. The app shows only a placeholder page.

M1 has started. `config-validation` is done: `parseConfig` in `src/rules/config.ts` checks `config/spots.json` and lists all problems at once, each with the spot and the field. `npm test` checks the real file, and so does CI on every pull request. The app itself calls the check from M3 on. The other 23 features in `feature_list.json` are open.

The repository is public, which GitHub Pages requires on the free plan. That settles the hosting item in handover section 9.

The owner's ten spots are in `config/spots.json`. Their directions come from spot guides and the coastline. On 2027-01-01 the owner said that the wind directions look fine for now.

## Next step

`direction-sectors`. `parseConfig` already rejects a sector that starts and ends in the same direction, including 0 to 360, so its width is never ambiguous. It cannot notice a sector whose start and end are swapped. A test on the real file does that instead: no wind direction may be both good and offshore. That test calculates with sectors itself and can use the new function.

## How the limits are named

In `config/spots.json`, `min` and `max` are where green starts and ends, `yellow_min` and `yellow_max` where yellow starts and ends. Beyond that is red. Equal values leave no yellow range.

The file does not say whether a value exactly on a limit still counts, but the decisions below and `feature_list.json` do. For surfing outside the Baltic, exactly 10 kn is yellow. At exactly 20 and 25 kn, the 4.2 m² wing is the right one.

## Decided by the owner

On 2026-12-30. The 35 kn limit and the 5.6 m² sail from 18 kn followed on 2027-01-01.

- **The best wind direction** counts much more than directions that merely work. `good_wind_directions` holds only the best directions, and only they are green. Every other direction is yellow, no matter how far it is from the best one, until the offshore sector begins. The 15° in the handover therefore have no effect and are not in the file.
- **Offshore wind** is red for wind sports as soon as one model reports it. As in the handover, directions blocked by land count as offshore.
- **Upper limit for the mean wind:** 30 kn for wingfoil and 35 kn for windsurfing, then red. Gusts do not count here, they have their own limit.
- **Wing by mean wind:** 5.0 m² below 20 kn, 4.2 m² from 20 to 25 kn, 3.0 m² above 25 kn.
- **Sail by mean wind:** 5.6 m² from 18 to 23 kn, 5.0 m² from 22 to 25 kn, 4.7 m² from 24 to 26 kn, 4.2 m² from 26 to 30 kn, 3.5 m² above 30 kn. These are rough estimates. Where they overlap, both sizes fit.
- **Surf, wave height:** 1.5 to 2.0 m green, 1.25 to 1.5 m and 2.0 to 2.5 m yellow, otherwise red. The whole range is above the 1 m or so that guides recommend for beginners.
- **Surf, wave period:** from 3 s. Waves of 1.25 m or more never had less than 3.6 s in three years, so this has no effect for now.
- **Surf, offshore wind:** green up to 15 kn at any spot, yellow from 15 to 20 kn, then red, because it pushes a beginner out to sea.
- **Surf, other wind outside the Baltic:** green below 10 kn, yellow from 10 to 15 kn, then red.
- **Baltic exception for surfing:** waves there usually come only with autumn and winter storms, so wind is always part of good conditions. At Weissenhaus, Timmendorfer Strand, Göhren, Prora and Vitte, wind from every direction that is not offshore, so also side-shore, is green up to 25 kn, yellow up to 30 kn, then red. The exception does not change the limits for offshore wind. In the file, `baltic_wind_limits` marks these spots. A surf school on the Baltic calls [Beaufort 6](https://coconut-sports.de/europa/deutschland/ostsee-surfen-kitesurfen-sup/) (22 to 27 kn) perfect for surfing without a sail. There is no source for the 30 kn, but in three years, waves of 1.5 to 2.5 m hardly ever came with more wind.
- **Models disagree** if they differ by more than 5 kn or 30°.
- **Time window:** at least 2 hours, on any day and at any time of day.
- **Gear:** the app names the wing or sail size, but no boards or foils. There is no surfboard yet, so Waves mode names no gear.

The wind limits for surfing are the "configured limits" in `surf-profile`, so offshore wind is not green at every speed. If at least one model or the mean reports offshore wind, but not all of them do, the hour is rated both ways and the stricter result counts.

For thunderstorms the feature list takes the strict reading: one model is enough for red, because weather codes cannot be averaged. The codes belong in the code and not in the file, so that no edit to the file can switch this rule off.

## Still missing

- Before M3: does the owner confirm the answer card plus timeline (handover section 9)?
- Approval in M1: the dev dependency `@vitest/coverage-v8`, to measure the goal of 90 % coverage (feature `rule-coverage`)

## What these values mean in practice

Tested with past forecasts, counting windows of at least 2 hours in daylight.

**Wind sports**, 93 days up to 2026-12-30, mean of ICON-D2 and DMI: 30 days had at least one green spot. With the wider sectors used before, it was 39. The 35 kn limit for windsurfing came later, but only 10 daylight hours had more than 30 kn.

**Surf**, three years up to 2026-12-29, wind from ICON-D2 alone. The app will average several models and turn green into yellow when they disagree. This check ignores that.

| Spots | Green days in three years | Yellow or better |
| --- | --- | --- |
| Baltic, all five | 72 (Göhren 34, Vitte 31, Prora 12, Weissenhaus 10, Timmendorfer Strand 1) | 189 |
| Denmark, both | 21 (Fish Factory 17, Klitmøller 14) | 170 |

- Without the exception, no Baltic day would have been green.
- In the Baltic, green comes with strong wind: the median gust in the green hours was 30 kn, at Göhren 26 kn, at Vitte 35 kn. The surf profile has no gust limit.
- Denmark has few green days, because in 9 of 10 daylight hours with waves of 1.5 to 2.0 m the wind was about 14 kn or more. If wind up to 15 kn were green from every direction, there would be 41. The swell direction hardly matters: without that rule, Fish Factory would have one more green day and Klitmøller none.

## Where the directions come from

The best directions follow the guides. The offshore sectors follow the coastline, checked with the Open-Meteo elevation data around each spot. The compass points are rough, the degrees in `config/spots.json` count. NW on its own stands for 295 to 335°.

| Spot | Best (green) | Guides also name (yellow) | Basis and notes |
| --- | --- | --- | --- |
| Altenteil | WNW to NW | NE to E | Owner, [dailydose](https://www.dailydose.de/spotguide/spotguide.php?spot_a=Altenteil), [spotnetz](https://www.spotnetz.de/deutschland/schleswig-holstein/fehmarn/fehmarn-altenteil/), [boardflash](https://boardflash.de/webcam/) |
| Weissenhaus | WNW to NW | | [dailydose](https://www.dailydose.de/spotguide/spotguide.php?spot_a=Wei%C3%9Fenhaus), [surf](https://www.surf-magazin.de/spots-und-reviere/ostsee/spotguide-die-besten-windsurf-spots-von-kiel-bis-weissenhaus/). West wind is called too offshore and gusty, so it is red. |
| Timmendorfer Strand | NE to E | N to NNE | [dailydose](https://www.dailydose.de/spotguide/spotguide.php?spot_a=Timmendorfer%20Strand), [kiteforum](https://se.kiteforum.com/kitesurf/spot/timmendorfer_strand). They disagree on north and south-east, so both are yellow. |
| Heiligenhafen | NW | W to WNW, E | [dailydose](https://www.dailydose.de/spotguide/spotguide.php?spot_a=Heiligenhafen), [spotnetz](https://www.spotnetz.de/deutschland/schleswig-holstein/heiligenhafen-region/heiligenhafen/). Flat water with east wind |
| Göhren | NE to E | | The least certain entry. The [surf school](https://www.proboarding.de/wellenreiten/) names east wind, a [forum](https://oaseforum.de/showthread.php?t=168072) north-east to east, both for waves. A [guide](https://web.kite-and-windsurfing-guide.com/en/spots/kiteboarding-windsurfing-sup/goehren-ruegen-ruegen-germany.html) warns of waves, currents and boulders. |
| Prora | N to NNE | NE to SE | [spotnetz](https://www.spotnetz.de/deutschland/mecklenburg-vorpommern/ruegen/ruegen-prora/), [surf](https://www.surf-magazin.de/spots-und-reviere/ostsee/spot-guide-die-besten-windsurf-spots-auf-ruegen/) |
| Ummanz | SW to N | | [dailydose](https://www.dailydose.de/spotguide/spotguide.php?spot_a=Ummanz&spot_b=Suhrendorf), [spotnetz](https://www.spotnetz.de/deutschland/mecklenburg-vorpommern/ruegen/ruegen-suhrendorf/). They name no favourite within this range. They accept offshore wind in the shallow lagoon, but it stays red here. |
| Vitte | NW | SW to W, N | [visit-mv](https://www.visit-mv.com/destinations/a-surfspot-hiddensee), [spotnetz](https://www.spotnetz.de/deutschland/mecklenburg-vorpommern/hiddensee/) |
| Fish Factory | W to NW | E | [spotnetz](https://www.spotnetz.de/daenemark/limfjord/hanstholm/hanstholm-fischfabrik/), [Cold Hawaii Surf Camp](https://coldhawaiisurfcamp.com/spot-guide/). Rated as an expert spot for windsurfing |
| Klitmøller | SW to WSW, NE | W, NW to N | [spotnetz](https://www.spotnetz.de/daenemark/limfjord/klitmoeller/klitmoeller-muschelriff/), [surf](https://www.surf-magazin.de/en/spots-and-areas/international/denmark/area-info-cold-hawaii-denmark-all-surf-spots-in-klitmoller-at-a-glance/). Rated as an expert spot. They also like south wind, but it is offshore and stays red. |

The swell sectors of Fish Factory and Klitmøller follow Cold Hawaii Surf Camp, the others the coastline and past wave directions. In three years, about 90 % or more of the daylight hours with waves from 1.25 m were inside the sector at each Baltic spot. For surfing, guides name north wind with a west or east component at [Weissenhaus](https://www.kommsurfen.de/surfen-weissenhaeuserstrand) and strong north to north-east wind at [Timmendorfer Strand](https://www.puresurfcamps.com/blog/surfen-in-deutschland/).

Ummanz and Vitte lie in a national park that restricts [windsurfing](https://www.nationalpark-vorpommersche-boddenlandschaft.de/en/experience-recuperate/out-and-about-in-nature/on-the-water/surfing-and-kitesurfing) to certain areas. Its page says nothing about wingfoiling.

## For M2

Both Open-Meteo APIs can be called directly from the browser, so no forwarding function is needed. Safari on the iPhone and GitHub Pages have not been tested yet.

- **Request the sea cell** with `cell_selection=sea`. The default is a cell on land, where gusts were about 12 kn above the mean wind instead of 6 kn. That left almost no green days.
- **Models:** `icon_d2`, `dmi_harmonie_arome_europe` and `ecmwf_ifs` cover all ten spots. ICON-D2 can end 1 to 2 hours before the 48 hours are over, the other two do not. So there are normally at least two models to compare.
- **DMI has to be included,** because the owner has had good experience with [FCOO](https://app.fcoo.dk/ifm-maps/), whose short-range wind forecast is the DMI model ([Søsport](https://www.soesport.dk/nyheder/artikler/du-tjekker-vejret-forkert-kig-efter-vejrmodeller-og-ikke-vejrudsigter)). On 2026-12-30, 60 hours of wind at FCOO's documented example point differed from `dmi_harmonie_arome_europe` by 0.3 kn on average, and from five other models by 2 to 3 kn. So FCOO is not needed as a second source. [FCOO's interface](https://app.fcoo.dk/documentation/API.pdf) also has no gusts.
- **Not `ecmwf_ifs025`:** its grid is coarser, and its wind was 2.3 kn stronger than ICON-D2 on average. That would look like disagreement.
- **Waves:** `ewam` has complete data at all seven surf spots. Use the total waves (`wave_height`, `wave_period`, `wave_direction`), because the swell part alone misses most waves in the Baltic. This is what "swell" means in the feature list and in `config/spots.json`.
- With several models in one call, each field name ends in the model name, for example `wind_speed_10m_icon_d2`. One call can hold all spots.
- `forecast_days=2` starts at midnight. `forecast_hours=48` covers the 48 hours from now.

## For M5

- **Gust limit:** DMI forecasts stronger gusts than ICON-D2. At Fish Factory they were 10.5 kn above the mean wind (median), in ICON-D2 6.0 kn. The limit of 8 kn decides a lot there.
- **Above 30 kn,** windsurfing would hardly ever be green. The 93 days had only 10 such daylight hours, and in 9 of them gusts were more than 8 kn above the mean wind (ICON-D2). A limit relative to the mean wind may fit better.
- **Surf in the Baltic** can only be tested in strong wind. Of the two-week periods starting from September to February, 57 % had a green day there, over the whole year 46 %.
- **Weight of the models:** all count the same at first. If DMI proves best on site, it could count more.
