/**
 * Local solar event estimates based on NOAA Global Monitoring Laboratory's
 * published general solar-position equations (not copied implementation code):
 * https://www.gml.noaa.gov/grad/solcalc/solareqns.PDF
 *
 * The apparent sunrise/sunset threshold is a solar zenith of 90.833 degrees,
 * which combines the Sun's apparent radius and ordinary near-horizon
 * atmospheric refraction as described in NOAA's equations. This is a flat,
 * unobstructed-horizon estimate; weather, elevation, terrain, and local
 * atmospheric conditions are not modeled. Expect minute-scale error (roughly
 * two minutes in typical mid-latitudes), and do not treat these as observations.
 * All calculations return UTC instants; IANA zones are used only to derive and
 * format civil dates/times, so daylight-saving transitions need no hand-coded
 * offsets. No location data leaves the browser.
 */

export interface SolarDateParts {
    year: number;
    /** Zero-based Gregorian month. */
    month: number;
    day: number;
}

export type SolarCondition = "normal" | "polar-day" | "polar-night" | "invalid";

export interface SolarEvents {
    sunrise: Date | null;
    sunset: Date | null;
    condition: SolarCondition;
}

const DAY_MS = 86_400_000;
const SUNRISE_ZENITH_DEGREES = 90.833;
const RAD = Math.PI / 180;

function isLeapYear(year: number): boolean {
    return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
}

function utcDate(parts: SolarDateParts): Date | undefined {
    // Date.UTC applies a special 1900 offset to years 0–99. Use the setter so
    // validation and day-of-year arithmetic keep the full Gregorian year.
    const date = new Date(0);
    date.setUTCHours(0, 0, 0, 0);
    date.setUTCFullYear(parts.year, parts.month, parts.day);
    if (
        !Number.isFinite(date.getTime())
        || date.getUTCFullYear() !== parts.year
        || date.getUTCMonth() !== parts.month
        || date.getUTCDate() !== parts.day
    ) return undefined;
    return date;
}

function validInput(parts: SolarDateParts, latitude: number, longitude: number): boolean {
    return Number.isInteger(parts.year)
        && parts.year >= 1900
        && parts.year <= 2100
        && Number.isInteger(parts.month)
        && parts.month >= 0
        && parts.month <= 11
        && Number.isInteger(parts.day)
        && Number.isFinite(latitude)
        && latitude >= -90
        && latitude <= 90
        && Number.isFinite(longitude)
        && longitude >= -180
        && longitude <= 180
        && !!utcDate(parts);
}

function calculateSolarEventsForUtcDate(
    parts: SolarDateParts,
    latitude: number,
    longitude: number
): SolarEvents {
    const date = utcDate(parts)!;
    if (!date || !Number.isFinite(latitude) || latitude < -90 || latitude > 90
        || !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
        return { sunrise: null, sunset: null, condition: "invalid" };
    }
    const startOfYear = new Date(0);
    startOfYear.setUTCHours(0, 0, 0, 0);
    startOfYear.setUTCFullYear(parts.year, 0, 1);
    const dayOfYear = Math.round((date.getTime() - startOfYear.getTime()) / DAY_MS) + 1;
    const daysInYear = isLeapYear(parts.year) ? 366 : 365;

    // NOAA's fractional-year angle at 12:00 apparent solar time.
    const gamma = (2 * Math.PI / daysInYear) * (dayOfYear - 1);
    const equationOfTime = 229.18 * (
        0.000075
        + 0.001868 * Math.cos(gamma)
        - 0.032077 * Math.sin(gamma)
        - 0.014615 * Math.cos(2 * gamma)
        - 0.040849 * Math.sin(2 * gamma)
    );
    const declination = 0.006918
        - 0.399912 * Math.cos(gamma)
        + 0.070257 * Math.sin(gamma)
        - 0.006758 * Math.cos(2 * gamma)
        + 0.000907 * Math.sin(2 * gamma)
        - 0.002697 * Math.cos(3 * gamma)
        + 0.00148 * Math.sin(3 * gamma);

    const lat = latitude * RAD;
    const zenith = SUNRISE_ZENITH_DEGREES * RAD;
    const cosLat = Math.cos(lat);
    const cosDeclination = Math.cos(declination);
    const denominator = cosLat * cosDeclination;
    const numerator = Math.cos(zenith) - Math.sin(lat) * Math.sin(declination);

    // This is the cosine of the hour angle at the chosen sunrise/sunset
    // zenith. Values beyond [-1, 1] mean there is no crossing that day.
    if (Math.abs(denominator) < 1e-12) {
        return numerator < 0
            ? { sunrise: null, sunset: null, condition: "polar-day" }
            : { sunrise: null, sunset: null, condition: "polar-night" };
    }
    const cosHourAngle = numerator / denominator;
    if (cosHourAngle > 1) {
        return { sunrise: null, sunset: null, condition: "polar-night" };
    }
    if (cosHourAngle < -1) {
        return { sunrise: null, sunset: null, condition: "polar-day" };
    }

    const hourAngleDegrees = Math.acos(Math.max(-1, Math.min(1, cosHourAngle))) / RAD;
    const solarNoonUtcMinutes = 720 - 4 * longitude - equationOfTime;
    const sunriseUtcMinutes = solarNoonUtcMinutes - 4 * hourAngleDegrees;
    const sunsetUtcMinutes = solarNoonUtcMinutes + 4 * hourAngleDegrees;
    const sunrise = new Date(date.getTime() + sunriseUtcMinutes * 60_000);
    const sunset = new Date(date.getTime() + sunsetUtcMinutes * 60_000);

    if (!Number.isFinite(sunrise.getTime()) || !Number.isFinite(sunset.getTime())) {
        return { sunrise: null, sunset: null, condition: "invalid" };
    }
    return { sunrise, sunset, condition: "normal" };
}

function addUtcDays(parts: SolarDateParts, amount: number): SolarDateParts | undefined {
    const date = utcDate(parts);
    if (!date) return undefined;
    date.setUTCDate(date.getUTCDate() + amount);
    return { year: date.getUTCFullYear(), month: date.getUTCMonth(), day: date.getUTCDate() };
}

function sameCivilDate(left: SolarDateParts, right: SolarDateParts): boolean {
    return left.year === right.year && left.month === right.month && left.day === right.day;
}

/**
 * Calculate approximate sunrise and sunset instants that fall on the requested
 * Gregorian civil date in `timeZone`. NOAA's formula is evaluated on nearby
 * UTC dates because the UTC solar day and a political civil date can straddle
 * the date line differently (for example Apia and Kiritimati). Sunrise and
 * sunset are selected independently from those candidate UTC days.
 *
 * The IANA zone is required because a calendar date is local to its reference
 * place; interpreting it as a UTC date can shift solar events across midnight.
 */
export function solarEventsForCivilDate(
    parts: SolarDateParts,
    latitude: number,
    longitude: number,
    timeZone: string
): SolarEvents {
    if (!validInput(parts, latitude, longitude)) {
        return { sunrise: null, sunset: null, condition: "invalid" };
    }

    try {
        // Validate the IANA zone before using it in the candidate filter.
        new Intl.DateTimeFormat("en-US", { timeZone }).format(new Date(0));
    } catch {
        return { sunrise: null, sunset: null, condition: "invalid" };
    }

    const candidates = [-2, -1, 0, 1, 2]
        .map((offset) => addUtcDays(parts, offset))
        .filter((date): date is SolarDateParts => !!date)
        .map((date) => calculateSolarEventsForUtcDate(date, latitude, longitude));
    const matching = (event: Date | null): event is Date =>
        event !== null && sameCivilDate(civilDateAt(event, timeZone), parts);

    // Do not assume that sunrise and sunset came from the same UTC date. Near
    // a date-line offset they can be on adjacent UTC dates while belonging to
    // the same civil date in the reference zone.
    const sunrises = candidates.map((candidate) => candidate.sunrise).filter(matching);
    const sunsets = candidates.map((candidate) => candidate.sunset).filter(matching);
    if (sunrises.length || sunsets.length) {
        return {
            sunrise: sunrises[0] || null,
            sunset: sunsets[0] || null,
            condition: "normal",
        };
    }

    // The event range can legitimately be empty at high latitudes. Preserve a
    // polar diagnosis only when all adjacent UTC calculations agree; otherwise
    // report insufficient data instead of manufacturing a transition.
    const conditions = new Set(candidates.map((candidate) => candidate.condition));
    if (conditions.size === 1 && conditions.has("polar-day")) {
        return { sunrise: null, sunset: null, condition: "polar-day" };
    }
    if (conditions.size === 1 && conditions.has("polar-night")) {
        return { sunrise: null, sunset: null, condition: "polar-night" };
    }
    return { sunrise: null, sunset: null, condition: "invalid" };
}

/** Civil date of an instant in the specified IANA zone. Invalid zones throw. */
export function civilDateAt(instant: Date, timeZone: string): SolarDateParts {
    if (!(instant instanceof Date) || !Number.isFinite(instant.getTime())) {
        throw new RangeError("Se requiere un instante válido.");
    }
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).formatToParts(instant);
    const find = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((part) => part.type === type)?.value);
    const result = { year: find("year"), month: find("month") - 1, day: find("day") };
    if (!Number.isInteger(result.year) || !Number.isInteger(result.month) || !Number.isInteger(result.day)) {
        throw new RangeError("No se pudo obtener la fecha de esa zona horaria.");
    }
    return result;
}

/** Clock display for an instant in an IANA timezone; DST is provided by Intl. */
export function formatClockAt(instant: Date, timeZone: string): string {
    return new Intl.DateTimeFormat("es-MX", {
        timeZone,
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
    }).format(instant);
}

/** Civil date display for an instant in an IANA timezone. */
export function formatDateAt(instant: Date, timeZone: string): string {
    return new Intl.DateTimeFormat("es-MX", {
        timeZone,
        day: "numeric",
        month: "long",
        year: "numeric",
    }).format(instant);
}

/**
 * Whether a boundary has passed. `undefined` means there is no reliable solar
 * event to transition on; callers must not manufacture a fallback time.
 */
export function solarEventHasOccurred(now: Date, event: Date | null): boolean | undefined {
    if (!(now instanceof Date) || !Number.isFinite(now.getTime()) || event === null) return undefined;
    if (!(event instanceof Date) || !Number.isFinite(event.getTime())) return undefined;
    return now.getTime() >= event.getTime();
}
