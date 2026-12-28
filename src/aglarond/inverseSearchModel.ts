import { CalendarDate, fullYearDate } from "../Utils";
import { Options, System, getCalendar } from "./calendar";

export interface InternalCalendarDate {
    system: System;
    year: number;
    month?: number;
    day: number | string;
}

/**
 * Busca una fecha interna consultando los años completos que devuelve el
 * motor original. El año gregoriano candidato solo acota la búsqueda; nunca
 * se usa para convertir nombres de meses ni para sumar días manualmente.
 */
export function findCivilDatesForInternalDate(
    query: InternalCalendarDate,
    options: Options
): CalendarDate[] {
    if (!Number.isSafeInteger(query.year)) return [];
    if (typeof query.day === "number" && !Number.isInteger(query.day)) return [];
    if (typeof query.day === "string" && !query.day) return [];
    if (query.day === "" || (query.month !== undefined && !Number.isInteger(query.month))) return [];

    const internalYearAtCivilMidyear = (year: number) =>
        getCalendar(fullYearDate(year, 6, 1), query.system, options).year;
    // A binary search avoids accumulating drift between the Gregorian year
    // and calendar systems with different leap cycles over long timelines.
    let lowerYear = -271820;
    let upperYear = 275759;
    if (query.year < internalYearAtCivilMidyear(lowerYear)
        || query.year > internalYearAtCivilMidyear(upperYear)) return [];
    while (lowerYear < upperYear) {
        const middleYear = Math.floor((lowerYear + upperYear) / 2);
        if (internalYearAtCivilMidyear(middleYear) < query.year) {
            lowerYear = middleYear + 1;
        } else {
            upperYear = middleYear;
        }
    }
    const boundaryCivilYear = lowerYear;

    const matches = new Map<number, CalendarDate>();
    // Sample every month across a small civil-year window. This covers
    // calendars whose New Year falls anywhere in the Gregorian year while
    // keeping all date membership decisions inside the original engine.
    for (let yearOffset = -2; yearOffset <= 2; yearOffset++) {
        const civilYear = boundaryCivilYear + yearOffset;
        for (let month = 0; month < 12; month++) {
            const seed = fullYearDate(civilYear, month, 15);
            if (!Number.isFinite(seed.getTime())) continue;
            const calendar = getCalendar(seed, query.system, options);
            if (calendar.year !== query.year) continue;
            for (const entry of calendar.dates) {
                if (query.month !== undefined && entry.month !== query.month) continue;
                if (entry.day !== query.day) continue;
                matches.set(entry.gregorian.getTime(), entry);
            }
        }
    }

    return [...matches.values()].sort(
        (left, right) => left.gregorian.getTime() - right.gregorian.getTime()
    );
}
