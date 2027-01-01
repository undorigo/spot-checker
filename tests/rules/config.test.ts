import { describe, expect, it } from "vitest";
import spotsJson from "../../config/spots.json";
import { ConfigError, parseConfig, type Sector } from "../../src/rules/config.ts";

// A complete file. The numbers differ from each other, so a mixed-up field shows.
const sample = {
  default_mode: "waves",
  daylight_margin_minutes: 25,
  model_spread: { wind_max_kn: 6, direction_max_deg: 35 },
  time_window: { min_hours: 3, weekday_from_hour: 16, weekend_from_hour: 9 },
  spots: [
    {
      name: "Wind spot",
      lat: 54.1,
      lon: 11.2,
      sports: ["wingfoil", "windsurf"],
      good_wind_directions: [
        [340, 20],
        [215, 260],
      ],
      offshore: [[90, 180]],
    },
    {
      name: "Surf spot",
      lat: 57.3,
      lon: 8.4,
      sports: ["surf"],
      offshore: [[60, 150]],
      wave_model: "ewam",
      good_swell_directions: [[0, 45]],
      baltic_wind_limits: true,
    },
  ],
  profiles: {
    wingfoil: {
      mean_wind_yellow_min_kn: 13,
      mean_wind_min_kn: 15,
      mean_wind_max_kn: 28,
      mean_wind_yellow_max_kn: 30,
      gustiness_max_kn: 8,
      gustiness_yellow_max_kn: 12,
      gear: [{ size_m2: 5, mean_wind_min_kn: 14, mean_wind_max_kn: 21 }],
    },
    windsurf: {
      mean_wind_yellow_min_kn: 18,
      mean_wind_min_kn: 20,
      mean_wind_max_kn: 33,
      mean_wind_yellow_max_kn: 36,
      gustiness_max_kn: 9,
      gustiness_yellow_max_kn: 11,
      gear: [{ size_m2: 5.6, mean_wind_min_kn: 19, mean_wind_max_kn: 23 }],
    },
    surf: {
      swell_yellow_min_m: 1.2,
      swell_min_m: 1.6,
      swell_max_m: 2.1,
      swell_yellow_max_m: 2.4,
      period_yellow_min_s: 3,
      period_min_s: 4,
      swell_direction_tolerance_deg: 22,
      wind_max_kn: 10,
      wind_yellow_max_kn: 14,
      offshore_wind_max_kn: 15,
      offshore_wind_yellow_max_kn: 19,
      baltic_wind_max_kn: 26,
      baltic_wind_yellow_max_kn: 31,
    },
  },
};

type Json = Record<string, unknown>;

/** The sample with another value at a path such as "spots.0.lat". Undefined removes the field. */
function sampleWith(path: string, value: unknown): unknown {
  const copy: Json = structuredClone(sample);
  const keys = path.split(".");
  const field = keys.pop() ?? "";
  const parent = keys.reduce((json, key) => json[key] as Json, copy);
  parent[field] = value;
  return JSON.parse(JSON.stringify(copy));
}

/** The paths of all fields in the sample, on every level. */
function fieldPaths(json: object, prefix = ""): string[] {
  return Object.entries(json).flatMap(([key, value]) => {
    const path = `${prefix}${key}`;
    const below = typeof value === "object" ? fieldPaths(value, `${path}.`) : [];
    return Array.isArray(json) ? below : [path, ...below];
  });
}

/** What a message calls the field at this path. */
function label(path: string): string {
  return path
    .replace("spots.0.", 'Spot "Wind spot", ')
    .replace("spots.1.", 'Spot "Surf spot", ')
    .replace(/^profiles\.(\w+)\./, "Profile $1, ")
    .replace("gear.0.", "gear 1, ")
    .replace(".", ", ");
}

function problemsOf(json: unknown): readonly string[] {
  try {
    parseConfig(json);
    return [];
  } catch (error) {
    if (error instanceof ConfigError) {
      return error.problems;
    }
    throw error;
  }
}

describe("config/spots.json", () => {
  it("is valid", () => {
    expect(problemsOf(spotsJson)).toEqual([]);
  });

  it("has a different name for every spot", () => {
    const names = parseConfig(spotsJson).spots.map((spot) => spot.name);
    expect(names).toEqual([...new Set(names)]);
  });

  // A sector with start and end swapped is still a sector, so parseConfig cannot
  // notice it. But it then covers the other sector, and offshore wind could turn yellow.
  it("has no wind direction that is both good and offshore", () => {
    const covers = (sectors: Sector[], deg: number) =>
      sectors.some((s) => (deg - s.startDeg + 360) % 360 <= (s.endDeg - s.startDeg + 360) % 360);
    const allDegrees = Array.from({ length: 360 }, (_, deg) => deg);
    for (const { name, goodWindDirections = [], offshore } of parseConfig(spotsJson).spots) {
      const both = allDegrees.filter(
        (deg) => covers(goodWindDirections, deg) && covers(offshore, deg),
      );
      expect(both, name).toEqual([]);
    }
  });

  it("uses the Baltic wind limits only at the spots the owner approved", () => {
    const spots = parseConfig(spotsJson).spots.filter((spot) => spot.surf?.balticWindLimits);
    expect(spots.map((spot) => spot.name)).toEqual([
      "Weissenhaus",
      "Timmendorfer Strand",
      "Göhren Nordstrand (Rügen)",
      "Prora (Rügen)",
      "Vitte (Hiddensee)",
    ]);
  });
});

describe("parseConfig", () => {
  it("takes every value from the file", () => {
    expect(parseConfig(sample)).toEqual({
      defaultMode: "waves",
      daylightMarginMinutes: 25,
      modelSpread: { windMaxKn: 6, directionMaxDeg: 35 },
      timeWindow: { minHours: 3, weekdayFromHour: 16, weekendFromHour: 9 },
      spots: [
        {
          name: "Wind spot",
          latDeg: 54.1,
          lonDeg: 11.2,
          sports: ["wingfoil", "windsurf"],
          goodWindDirections: [
            { startDeg: 340, endDeg: 20 },
            { startDeg: 215, endDeg: 260 },
          ],
          offshore: [{ startDeg: 90, endDeg: 180 }],
        },
        {
          name: "Surf spot",
          latDeg: 57.3,
          lonDeg: 8.4,
          sports: ["surf"],
          offshore: [{ startDeg: 60, endDeg: 150 }],
          surf: {
            waveModel: "ewam",
            goodSwellDirections: [{ startDeg: 0, endDeg: 45 }],
            balticWindLimits: true,
          },
        },
      ],
      profiles: {
        wingfoil: {
          meanWindYellowMinKn: 13,
          meanWindMinKn: 15,
          meanWindMaxKn: 28,
          meanWindYellowMaxKn: 30,
          gustinessMaxKn: 8,
          gustinessYellowMaxKn: 12,
          gear: [{ sizeM2: 5, meanWindMinKn: 14, meanWindMaxKn: 21 }],
        },
        windsurf: {
          meanWindYellowMinKn: 18,
          meanWindMinKn: 20,
          meanWindMaxKn: 33,
          meanWindYellowMaxKn: 36,
          gustinessMaxKn: 9,
          gustinessYellowMaxKn: 11,
          gear: [{ sizeM2: 5.6, meanWindMinKn: 19, meanWindMaxKn: 23 }],
        },
        surf: {
          swellYellowMinM: 1.2,
          swellMinM: 1.6,
          swellMaxM: 2.1,
          swellYellowMaxM: 2.4,
          periodYellowMinS: 3,
          periodMinS: 4,
          swellDirectionToleranceDeg: 22,
          windMaxKn: 10,
          windYellowMaxKn: 14,
          offshoreWindMaxKn: 15,
          offshoreWindYellowMaxKn: 19,
          balticWindMaxKn: 26,
          balticWindYellowMaxKn: 31,
        },
      },
    });
  });

  // A spot without a name is called by its number, see below.
  it.each(fieldPaths(sample).filter((path) => !path.endsWith(".name")))("requires %s", (path) => {
    expect(problemsOf(sampleWith(path, undefined))).toEqual([`${label(path)}: missing`]);
    expect(problemsOf(sampleWith(path, null))).toEqual([`${label(path)}: missing (null)`]);
  });

  it("calls a spot without a name by its number", () => {
    expect(problemsOf(sampleWith("spots.1.name", undefined))).toEqual(["Spot 2, name: missing"]);
    expect(problemsOf(sampleWith("spots.1.name", null))).toEqual(["Spot 2, name: missing (null)"]);
    expect(problemsOf(sampleWith("spots.1.name", ""))).toEqual([
      'Spot 2, name: needs a text, not ""',
    ]);
  });

  it.each([
    ["default_mode", "kite", 'needs "wind" or "waves", not "kite"'],
    ["daylight_margin_minutes", -1, "needs a number of at least 0, not -1"],
    ["model_spread", 5, "needs an object, not 5"],
    ["model_spread.direction_max_deg", 181, "needs a number from 0 to 180, not 181"],
    ["time_window.weekday_from_hour", 25, "needs a number from 0 to 24, not 25"],
    ["time_window.weekend_from_hour", 25, "needs a number from 0 to 24, not 25"],
    ["spots", [], "needs a list with at least one entry, not []"],
    ["spots.0.lat", 90.1, "needs a number from -90 to 90, not 90.1"],
    ["spots.0.lon", "11.2", 'needs a number from -180 to 180, not "11.2"'],
    ["spots.0.sports", [], "needs a list with at least one entry, not []"],
    ["spots.0.sports", "surf", 'needs a list with at least one entry, not "surf"'],
    ["spots.0.sports", ["wingfoil", "kitesurf"], 'unknown sport "kitesurf"'],
    ["spots.0.sports", [null], "unknown sport null"],
    ["spots.1.wave_model", "", 'needs a text, not ""'],
    ["spots.1.baltic_wind_limits", "no", 'needs true or false, not "no"'],
    ["profiles.surf.swell_direction_tolerance_deg", 181, "needs a number from 0 to 180, not 181"],
    ["profiles.windsurf.gear", [], "needs a list with at least one entry, not []"],
  ])("rejects %s with %j", (path, value, problem) => {
    expect(problemsOf(sampleWith(path, value))).toEqual([`${label(path)}: ${problem}`]);
  });

  it.each([
    ["daylight_margin_minutes", 0],
    ["time_window.weekday_from_hour", 24],
    ["spots.0.lat", -90],
    ["spots.0.lon", 180],
  ])("accepts %s with %j, the end of its range", (path, value) => {
    expect(problemsOf(sampleWith(path, value))).toEqual([]);
  });

  it("rejects a number too large to be one, which would act as no limit", () => {
    const json = { ...sample, daylight_margin_minutes: JSON.parse("1e999") };
    expect(problemsOf(json)).toHaveLength(1);
  });

  describe.each([
    "spots.0.good_wind_directions",
    "spots.0.offshore",
    "spots.1.good_swell_directions",
  ])("sectors in %s", (path) => {
    it.each([[[340, 20]], [[0, 90]], [[270, 360]], [[359.5, 0.5]]])("accept %j", (sector) => {
      expect(problemsOf(sampleWith(path, [sector]))).toEqual([]);
    });

    it.each([
      [[100, 361], "361 is outside 0 to 360 degrees"],
      [[-1, 100], "-1 is outside 0 to 360 degrees"],
      [[90, 90], "90 to 90 starts and ends in the same direction"],
      [[0, 360], "0 to 360 starts and ends in the same direction"],
      [[90], "needs sectors such as [340,20], not [90]"],
      [[90, 120, 180], "needs sectors such as [340,20], not [90,120,180]"],
      [[90, null], "needs sectors such as [340,20], not [90,null]"],
      [["90", 180], 'needs sectors such as [340,20], not ["90",180]'],
      [90, "needs sectors such as [340,20], not 90"],
    ])("reject %j", (sector, problem) => {
      const sectors = [[10, 20], sector];
      expect(problemsOf(sampleWith(path, sectors))).toEqual([`${label(path)}: ${problem}`]);
    });

    it("must not be empty", () => {
      const problem = "needs a list with at least one entry, not []";
      expect(problemsOf(sampleWith(path, []))).toEqual([`${label(path)}: ${problem}`]);
    });
  });

  it.each([
    ["profiles.wingfoil", "mean_wind_yellow_min_kn", "mean_wind_min_kn"],
    ["profiles.wingfoil", "mean_wind_min_kn", "mean_wind_max_kn"],
    ["profiles.wingfoil", "mean_wind_max_kn", "mean_wind_yellow_max_kn"],
    ["profiles.wingfoil", "gustiness_max_kn", "gustiness_yellow_max_kn"],
    ["profiles.wingfoil.gear.0", "mean_wind_min_kn", "mean_wind_max_kn"],
    ["profiles.surf", "swell_yellow_min_m", "swell_min_m"],
    ["profiles.surf", "swell_min_m", "swell_max_m"],
    ["profiles.surf", "swell_max_m", "swell_yellow_max_m"],
    ["profiles.surf", "period_yellow_min_s", "period_min_s"],
    ["profiles.surf", "wind_max_kn", "wind_yellow_max_kn"],
    ["profiles.surf", "offshore_wind_max_kn", "offshore_wind_yellow_max_kn"],
    ["profiles.surf", "baltic_wind_max_kn", "baltic_wind_yellow_max_kn"],
  ])("rejects %s if %s is above %s", (profile, lower, upper) => {
    const problem = expect.stringMatching(
      `^${label(`${profile}.${lower}`)}: 99 is above ${upper} `,
    );
    expect(problemsOf(sampleWith(`${profile}.${lower}`, 99))).toContainEqual(problem);
  });

  it("accepts equal limits, which leave no yellow range", () => {
    expect(problemsOf(sampleWith("profiles.surf.period_yellow_min_s", 4))).toEqual([]);
  });

  it("reports all problems at once, each on its own line", () => {
    const json = { ...sample, default_mode: null, profiles: {} };
    expect(() => parseConfig(json)).toThrow(
      [
        "config/spots.json is not valid:",
        "default_mode: missing (null)",
        "profiles, wingfoil: missing",
        "profiles, windsurf: missing",
        "profiles, surf: missing",
      ].join("\n"),
    );
  });

  it.each([null, [], "text"])("rejects %j as the whole file", (json) => {
    expect(problemsOf(json)).toContain("spots: missing");
  });
});
