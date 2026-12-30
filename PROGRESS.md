# Progress

As of 2026-12-30

## Status

M0 is done: project scaffold, Claude Code setup (permissions, hooks, `reviewer`, `finish-feature`), CI and feature list. The app shows only a placeholder page. None of the 24 features in `feature_list.json` has been started.

The repository is public, which GitHub Pages requires on the free plan. That settles the hosting item in handover section 9.

The owner's ten spots are in `config/spots.json`. Their directions are proposals until the owner confirms them.

## Next step

M1 starts with `config-validation`. It also adds the fields that the values below need.

## Decided by the owner on 2026-12-30

- **Offshore wind** is red for wind sports as soon as one model reports it.
- **Directions near the good sector** are yellow.
- **Time window:** at least 2 hours. No fixed hours on weekdays or weekends.
- **Gear:** wings with 5.0, 4.2 and 3.0 m². There is no surfboard yet, so Waves mode names no gear. The windsurf gear follows later.

## Proposed, waiting for the owner

- **All directions between the good and the offshore sector** are yellow. Directions blocked by land belong to the offshore sector.
- **Models disagree** if they differ by more than 5 kn or 30°. In the last 60 days that was true for about 5 % of the windy hours, measured on short forecasts.
- **Wing by mean wind:** 5.0 m² below 20 kn, 4.2 m² from 20 to 25 kn, 3.0 m² above 25 kn.
- **Upper limit for the mean wind:** 30 kn for wingfoil and windsurf.
- **Surf, starting values for a beginner:**
  - Waves: 0.5 to 1.0 m green, 0.3 to 0.5 m and 1.0 to 1.5 m yellow, otherwise red. Period from 3 s, which only filters out chop. Guides recommend 8 s or more, but the Baltic spots never reached 7 s in 92 days.
  - Wind: below 10 kn green. Offshore: green up to 15 kn, yellow up to 20 kn, then red, because it pushes a beginner out to sea. Every other direction counts as onshore: yellow up to 15 kn, then red.

For thunderstorms the feature list takes the strict reading: one model is enough for red, because weather codes cannot be averaged.

## Still missing

- Vitte: which sports (`null` in the configuration)
- Weissenhäuser Strand: the coordinates belong to the neighbouring beach Weißenhaus, 2 km further west. Which one is meant?
- Windsurf gear: sail sizes with their wind range
- Approval in M1: the dev dependency `@vitest/coverage-v8`, to measure the goal of 90 % coverage (feature `rule-coverage`)

## Where the directions come from

The good sectors follow the guides. The offshore sectors follow the coastline, checked with the Open-Meteo elevation data around each spot.

| Spot | Basis | Note |
| --- | --- | --- |
| Altenteil | Owner, [dailydose](https://www.dailydose.de/spotguide/spotguide.php?spot_a=Altenteil), [spotnetz](https://www.spotnetz.de/deutschland/schleswig-holstein/fehmarn/fehmarn-altenteil/) | |
| Weissenhäuser Strand | dailydose [1](https://www.dailydose.de/spotguide/spotguide.php?spot_a=Wei%C3%9Fenhaus) [2](https://www.dailydose.de/spotguide/spotguide.php?spot_a=Wei%C3%9Fenhaeuser%20Strand), [surf](https://www.surf-magazin.de/spots-und-reviere/ostsee/spotguide-die-besten-windsurf-spots-von-kiel-bis-weissenhaus/) | West wind is called too offshore and gusty, so it is red. |
| Timmendorfer Strand | [dailydose](https://www.dailydose.de/spotguide/spotguide.php?spot_a=Timmendorfer%20Strand), [kiteforum](https://se.kiteforum.com/kitesurf/spot/timmendorfer_strand) | The guides disagree on north and south-east, so both are yellow. |
| Heiligenhafen | [dailydose](https://www.dailydose.de/spotguide/spotguide.php?spot_a=Heiligenhafen), [spotnetz](https://www.spotnetz.de/deutschland/schleswig-holstein/heiligenhafen-region/heiligenhafen/) | Flat water with east wind |
| Göhren | Coastline only | No guide names wind directions. One [guide](https://web.kite-and-windsurfing-guide.com/en/spots/kiteboarding-windsurfing-sup/goehren-ruegen-ruegen-germany.html) warns of waves, currents and boulders. |
| Prora | [spotnetz](https://www.spotnetz.de/deutschland/mecklenburg-vorpommern/ruegen/ruegen-prora/), [surf](https://www.surf-magazin.de/spots-und-reviere/ostsee/spot-guide-die-besten-windsurf-spots-auf-ruegen/) | |
| Ummanz | [dailydose](https://www.dailydose.de/spotguide/spotguide.php?spot_a=Ummanz&spot_b=Suhrendorf), [spotnetz](https://www.spotnetz.de/deutschland/mecklenburg-vorpommern/ruegen/ruegen-suhrendorf/) | Guides accept offshore wind in the shallow lagoon. It stays red here. |
| Vitte | [visit-mv](https://www.visit-mv.com/destinations/a-surfspot-hiddensee), [spotnetz](https://www.spotnetz.de/deutschland/mecklenburg-vorpommern/hiddensee/) | |
| Fish Factory | [spotnetz](https://www.spotnetz.de/daenemark/limfjord/hanstholm/hanstholm-fischfabrik/), swell from [Cold Hawaii Surf Camp](https://coldhawaiisurfcamp.com/spot-guide/) | Rated as an expert spot for windsurfing |
| Klitmøller | [spotnetz](https://www.spotnetz.de/daenemark/limfjord/klitmoeller/klitmoeller-muschelriff/), [surf](https://www.surf-magazin.de/en/spots-and-areas/international/denmark/area-info-cold-hawaii-denmark-all-surf-spots-in-klitmoller-at-a-glance/) | Rated as an expert spot. The guides also like south wind, but it is offshore and stays red. |

Ummanz and Vitte lie in a national park that restricts [windsurfing](https://www.nationalpark-vorpommersche-boddenlandschaft.de/en/experience-recuperate/out-and-about-in-nature/on-the-water/surfing-and-kitesurfing) to certain areas. Its page says nothing about wingfoiling.

## For M2

Both Open-Meteo APIs can be called directly from the browser, so no forwarding function is needed. Safari on the iPhone and GitHub Pages have not been tested yet.

- **Request the sea cell** with `cell_selection=sea`. The default is a cell on land, where gusts were about 12 kn above the mean wind instead of 6 kn. With the limit of 8 kn, that left 0 to 3 green wingfoil days per spot in the last 93 days, instead of 0 to 20.
- **Models:** `icon_d2`, `dmi_harmonie_arome_europe` and `ecmwf_ifs` cover all ten spots. ICON-D2 ends 1 to 2 hours before the 48 hours are over, the other two do not. So there are always at least two models to compare.
- **Not `ecmwf_ifs025`:** its grid is coarser, and its wind was 2.3 kn stronger than ICON-D2 on average. That would look like disagreement.
- **Waves:** `ewam` has complete data at all six surf spots. The total wave height (`wave_height`) fits better than the swell part alone, which missed 7 of 9 surf days at Weissenhäuser Strand.
- With several models in one call, each field name ends in the model name, for example `wind_speed_10m_icon_d2`. One call can hold all spots.
- `forecast_days=2` starts at midnight. `forecast_hours=48` covers the 48 hours from now.

## For M5

The gust limit of 8 kn decides a lot at Vitte: 6 green wingfoil days in the last 93 days, compared with 19 at a limit of 10 kn.
