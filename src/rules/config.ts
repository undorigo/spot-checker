/**
 * Reads config/spots.json: the spots and all limits the rules rate against.
 *
 * The file is edited by hand. If anything in it is missing or cannot be right,
 * there is no configuration, only a list of all problems. A guessed value could
 * turn a red hour green.
 *
 * In the names of limits, `min` and `max` are where green starts and ends,
 * `yellowMin` and `yellowMax` where yellow starts and ends. Beyond that is red.
 * Equal values leave no yellow range.
 */

const SPORTS = ["wingfoil", "windsurf", "surf"] as const;
export type Sport = (typeof SPORTS)[number];

/** Runs clockwise from start to end and may cross 0 degrees, for example 340 to 20. */
export interface Sector {
  startDeg: number;
  endDeg: number;
}

export type Config = ReturnType<typeof readConfig>;
export type Spot = ReturnType<typeof readSpot>;
export type WindProfile = ReturnType<typeof readWindProfile>;
export type SurfProfile = ReturnType<typeof readSurfProfile>;

export class ConfigError extends Error {
  readonly problems: readonly string[];

  constructor(problems: readonly string[]) {
    super(["config/spots.json is not valid:", ...problems].join("\n"));
    this.problems = problems;
  }
}

/** Returns the checked configuration, or throws a ConfigError that lists all problems. */
export function parseConfig(json: unknown): Config {
  const problems: string[] = [];
  const config = readConfig(new Fields(json, "", problems));
  if (problems.length > 0) {
    throw new ConfigError(problems);
  }
  return config;
}

function readConfig(file: Fields) {
  const modelSpread = file.object("model_spread");
  const timeWindow = file.object("time_window");
  const profiles = file.object("profiles");
  return {
    defaultMode: file.oneOf("default_mode", ["wind", "waves"]),
    /** It counts as dark until this long after sunrise and from this long before sunset. */
    daylightMarginMinutes: file.number("daylight_margin_minutes"),
    /** Models that are further apart than this disagree. */
    modelSpread: {
      windMaxKn: modelSpread.number("wind_max_kn"),
      directionMaxDeg: modelSpread.number("direction_max_deg", 0, 180),
    },
    /** The hours of the day are local time in Europe/Berlin. */
    timeWindow: {
      minHours: timeWindow.number("min_hours"),
      weekdayFromHour: timeWindow.number("weekday_from_hour", 0, 24),
      weekendFromHour: timeWindow.number("weekend_from_hour", 0, 24),
    },
    spots: file.objects("spots", "Spot").map(readSpot),
    profiles: {
      wingfoil: readWindProfile(profiles.object("wingfoil", "Profile wingfoil")),
      windsurf: readWindProfile(profiles.object("windsurf", "Profile windsurf")),
      surf: readSurfProfile(profiles.object("surf", "Profile surf")),
    },
  };
}

function readSpot(spot: Fields) {
  const sports = spot.sports("sports");
  const hasWindSport = sports.some((sport) => sport !== "surf");
  return {
    name: spot.text("name"),
    latDeg: spot.number("lat", -90, 90),
    lonDeg: spot.number("lon", -180, 180),
    sports,
    /** Wind from here blows out to sea or is blocked by land. */
    offshore: spot.sectors("offshore"),
    /** Only the best directions. Set if the spot has a wind sport. */
    goodWindDirections: hasWindSport ? spot.sectors("good_wind_directions") : undefined,
    /** Set if the spot has surfing. */
    surf: sports.includes("surf")
      ? {
          waveModel: spot.text("wave_model"),
          goodSwellDirections: spot.sectors("good_swell_directions"),
          /** The `balticWind` limits replace the `wind` limits here, see SECURITY_DECISIONS.md. */
          balticWindLimits: spot.oneOf("baltic_wind_limits", [true, false]),
        }
      : undefined,
  };
}

function readWindProfile(profile: Fields) {
  profile.ascending(
    "mean_wind_yellow_min_kn",
    "mean_wind_min_kn",
    "mean_wind_max_kn",
    "mean_wind_yellow_max_kn",
  );
  profile.ascending("gustiness_max_kn", "gustiness_yellow_max_kn");
  return {
    meanWindYellowMinKn: profile.number("mean_wind_yellow_min_kn"),
    meanWindMinKn: profile.number("mean_wind_min_kn"),
    meanWindMaxKn: profile.number("mean_wind_max_kn"),
    meanWindYellowMaxKn: profile.number("mean_wind_yellow_max_kn"),
    /** Gustiness is the gust minus the mean wind. */
    gustinessMaxKn: profile.number("gustiness_max_kn"),
    gustinessYellowMaxKn: profile.number("gustiness_yellow_max_kn"),
    gear: profile.objects("gear").map(readGear),
  };
}

/** A wing or a sail. The wind ranges of two sizes may overlap. */
function readGear(gear: Fields) {
  gear.ascending("mean_wind_min_kn", "mean_wind_max_kn");
  return {
    sizeM2: gear.number("size_m2"),
    meanWindMinKn: gear.number("mean_wind_min_kn"),
    meanWindMaxKn: gear.number("mean_wind_max_kn"),
  };
}

function readSurfProfile(profile: Fields) {
  profile.ascending("swell_yellow_min_m", "swell_min_m", "swell_max_m", "swell_yellow_max_m");
  profile.ascending("period_yellow_min_s", "period_min_s");
  profile.ascending("wind_max_kn", "wind_yellow_max_kn");
  profile.ascending("offshore_wind_max_kn", "offshore_wind_yellow_max_kn");
  profile.ascending("baltic_wind_max_kn", "baltic_wind_yellow_max_kn");
  return {
    swellYellowMinM: profile.number("swell_yellow_min_m"),
    swellMinM: profile.number("swell_min_m"),
    swellMaxM: profile.number("swell_max_m"),
    swellYellowMaxM: profile.number("swell_yellow_max_m"),
    periodYellowMinS: profile.number("period_yellow_min_s"),
    periodMinS: profile.number("period_min_s"),
    /** Swell this far outside the good directions is still yellow. */
    swellDirectionToleranceDeg: profile.number("swell_direction_tolerance_deg", 0, 180),
    /** Mean wind from any direction that is not offshore. */
    windMaxKn: profile.number("wind_max_kn"),
    windYellowMaxKn: profile.number("wind_yellow_max_kn"),
    offshoreWindMaxKn: profile.number("offshore_wind_max_kn"),
    offshoreWindYellowMaxKn: profile.number("offshore_wind_yellow_max_kn"),
    balticWindMaxKn: profile.number("baltic_wind_max_kn"),
    balticWindYellowMaxKn: profile.number("baltic_wind_yellow_max_kn"),
  };
}

/**
 * One object from the file. Every problem is noted with its place, such as the
 * spot, and its field. A field with a problem comes back empty or as undefined,
 * which never gets out because parseConfig throws.
 */
class Fields {
  readonly #json: Record<string, unknown>;
  readonly #place: string;
  readonly #problems: string[];

  constructor(json: unknown, place: string, problems: string[]) {
    this.#json = isObject(json) ? json : {};
    this.#place = place;
    this.#problems = problems;
  }

  number(field: string, min = 0, max = Number.POSITIVE_INFINITY): number {
    const range = max === Number.POSITIVE_INFINITY ? `of at least ${min}` : `from ${min} to ${max}`;
    const isInRange = (value: unknown): value is number =>
      typeof value === "number" && Number.isFinite(value) && value >= min && value <= max;
    return this.#read(field, `a number ${range}`, isInRange) as number;
  }

  text(field: string): string {
    const isText = (value: unknown): value is string => typeof value === "string" && value !== "";
    return this.#read(field, "a text", isText) as string;
  }

  oneOf<const T extends string | boolean>(field: string, options: readonly T[]): T {
    const needs = options.map((option) => JSON.stringify(option)).join(" or ");
    const isOption = (value: unknown): value is T => options.some((option) => option === value);
    return this.#read(field, needs, isOption) as T;
  }

  sports(field: string): Sport[] {
    return this.#list(field).filter((value): value is Sport => {
      const isKnown = SPORTS.some((sport) => sport === value);
      if (!isKnown) {
        this.#note(field, `unknown sport ${JSON.stringify(value)}`);
      }
      return isKnown;
    });
  }

  sectors(field: string): Sector[] {
    return this.#list(field).flatMap((value) => {
      const [startDeg, endDeg, ...rest] = Array.isArray(value) ? value : [];
      if (typeof startDeg !== "number" || typeof endDeg !== "number" || rest.length > 0) {
        this.#note(field, `needs sectors such as [340,20], not ${JSON.stringify(value)}`);
        return [];
      }
      for (const degrees of [startDeg, endDeg]) {
        if (degrees < 0 || degrees > 360) {
          this.#note(field, `${degrees} is outside 0 to 360 degrees`);
        }
      }
      if (startDeg % 360 === endDeg % 360) {
        this.#note(field, `${startDeg} to ${endDeg} starts and ends in the same direction`);
      }
      return { startDeg, endDeg };
    });
  }

  /** A missing object is one problem, so its fields are not reported on top. */
  object(field: string, place = this.#label(field)): Fields {
    const json = this.#read(field, "an object", isObject);
    return new Fields(json, place, json ? this.#problems : []);
  }

  /** Messages call an entry by its name, or by its number if it has none. */
  objects(field: string, kind = this.#label(field)): Fields[] {
    return this.#list(field).map((json, index) => {
      const name = isObject(json) && json.name ? JSON.stringify(json.name) : index + 1;
      return new Fields(json, `${kind} ${name}`, this.#problems);
    });
  }

  /** Notes a problem wherever a number is above the one in the next field. */
  ascending(first: string, ...others: string[]): void {
    let lower = first;
    for (const upper of others) {
      const low = this.#json[lower];
      const high = this.#json[upper];
      if (typeof low === "number" && typeof high === "number" && low > high) {
        this.#note(lower, `${low} is above ${upper} (${high})`);
      }
      lower = upper;
    }
  }

  #list(field: string): unknown[] {
    const isFilled = (value: unknown): value is unknown[] =>
      Array.isArray(value) && value.length > 0;
    return this.#read(field, "a list with at least one entry", isFilled) ?? [];
  }

  #read<T>(field: string, needs: string, isValid: (value: unknown) => value is T): T | undefined {
    const value = this.#json[field];
    if (isValid(value)) {
      return value;
    }
    if (value === undefined) {
      this.#note(field, "missing");
    } else if (value === null) {
      this.#note(field, "missing (null)");
    } else {
      this.#note(field, `needs ${needs}, not ${JSON.stringify(value)}`);
    }
    return undefined;
  }

  #note(field: string, problem: string): void {
    this.#problems.push(`${this.#label(field)}: ${problem}`);
  }

  #label(field: string): string {
    return this.#place === "" ? field : `${this.#place}, ${field}`;
  }
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
