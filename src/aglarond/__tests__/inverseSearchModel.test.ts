import { describe, expect, it } from "@jest/globals";
import { fullYearDate } from "../../Utils";
import { SyncAges } from "../../examples/simulation/DatesOfInterest";
import { defaults, getCalendar, selectedDay, setRivendellScheme, setShireScheme, System, Options } from "../calendar";
import { findCivilDatesForInternalDate, InternalCalendarDate } from "../inverseSearchModel";

const parts = (date: Date) => [date.getFullYear(), date.getMonth() + 1, date.getDate()];

function internalDateFor(date: Date, system: System, options = defaults()): InternalCalendarDate {
    const calendar = getCalendar(date, system, options);
    const entry = selectedDay(calendar, date);
    return { system, year: calendar.year, month: entry.month, day: entry.day };
}

function findKnown(date: Date, system: System, options = defaults()) {
    return findCivilDatesForInternalDate(internalDateFor(date, system, options), options);
}

describe("búsqueda inversa desde fechas internas", () => {
    it("resuelve 25 Rethe de 2026 con la referencia del Apéndice D", () => {
        const options = setShireScheme(defaults(), 1);
        const results = findCivilDatesForInternalDate({ system: "shire", year: 2026, month: 2, day: 25 }, options);
        expect(results.map((entry) => parts(entry.gregorian))).toContainEqual([2026, 3, 18]);
    });

    it("resuelve 30 Solmath del modelo lunar 2020–21", () => {
        const lunar = SyncAges[2].startDates;
        const options: Options = { ...defaults(), shireSync: -1, shireEpoch: new Date(lunar.shire), traditional: true };
        const internal = internalDateFor(fullYearDate(2021, 1, 19), "shire", options);
        const results = findCivilDatesForInternalDate(internal, options);
        expect(results.map((entry) => parts(entry.gregorian))).toContainEqual([2021, 2, 19]);
        expect(internal.day).toBe(30);
        expect(internal.month).toBe(1);
    });

    it("resuelve 2 Yule manteniendo el año interno que comienza en diciembre", () => {
        const options = setShireScheme(defaults(), 1);
        const internal = internalDateFor(fullYearDate(2025, 11, 23), "shire", options);
        expect(internal.day).toBe("2 Yule");
        const results = findCivilDatesForInternalDate(internal, options);
        expect(results.map((entry) => parts(entry.gregorian))).toContainEqual([2025, 12, 23]);
    });

    it("distingue los días festivos y rechaza Sobrelithe en un año común", () => {
        const options = setShireScheme(defaults(), 1);
        const leapInternal = getCalendar(fullYearDate(2024, 5, 1), "shire", options).year;
        const commonInternal = getCalendar(fullYearDate(2023, 5, 1), "shire", options).year;
        const leap = findCivilDatesForInternalDate({ system: "shire", year: leapInternal, day: "Overlithe" }, options);
        const common = findCivilDatesForInternalDate({ system: "shire", year: commonInternal, day: "Overlithe" }, options);
        const midyear = findCivilDatesForInternalDate({ system: "shire", year: leapInternal, day: "Midyear's Day" }, options);
        expect(leap.length).toBeGreaterThan(0);
        expect(midyear.length).toBeGreaterThan(0);
        expect(common).toEqual([]);
        expect(findCivilDatesForInternalDate({ system: "shire", year: commonInternal, month: 1, day: 31 }, options)).toEqual([]);
    });

    it("resuelve Yestarë y Enderë con las reglas del modelo activo de Rivendel", () => {
        const options = setRivendellScheme(defaults(), 0);
        const year = getCalendar(fullYearDate(2025, 8, 1), "rivendell", options).year;
        for (const day of ["Yestarë", "Enderë"]) {
            const results = findCivilDatesForInternalDate({ system: "rivendell", year, day }, options);
            expect(results.length).toBeGreaterThan(0);
            results.forEach((entry) => expect(selectedDay(getCalendar(entry.gregorian, "rivendell", options), entry.gregorian).day).toBe(day));
        }
    });

    it("acepta los días 31 de los dos meses largos del Cómputo de los Reyes", () => {
        const options = setShireScheme(defaults(), 1);
        const yearCalendar = getCalendar(fullYearDate(2026, 6, 1), "kings", options);
        const target = yearCalendar.dates.find((entry) => entry.day === 31)!.gregorian;
        const internal = internalDateFor(target, "kings", options);
        expect(internal.day).toBe(31);
        expect(findCivilDatesForInternalDate(internal, options).map((entry) => parts(entry.gregorian))).toContainEqual(parts(target));
    });

    it("admite años internos y civiles anteriores a nuestra era y año astronómico cero", () => {
        const options = setShireScheme(defaults(), 1);
        for (const date of [fullYearDate(0, 0, 5), fullYearDate(-3953, 2, 25)]) {
            const internal = internalDateFor(date, "shire", options);
            expect(findCivilDatesForInternalDate(internal, options).map((entry) => parts(entry.gregorian))).toContainEqual(parts(date));
        }
    });

    it("usa un origen personalizado y permite la conversión de ida y vuelta", () => {
        const options: Options = { ...defaults(), shireSync: -1, shireEpoch: fullYearDate(2027, 9, 8), traditional: true };
        const civil = fullYearDate(2028, 11, 31);
        const internal = internalDateFor(civil, "shire", options);
        const results = findCivilDatesForInternalDate(internal, options);
        expect(results.map((entry) => parts(entry.gregorian))).toContainEqual(parts(civil));
    });

    it("devuelve ninguna coincidencia para fechas internas inválidas", () => {
        const options = setShireScheme(defaults(), 1);
        expect(findCivilDatesForInternalDate({ system: "shire", year: 2026, month: 2, day: 32 }, options)).toEqual([]);
        expect(findCivilDatesForInternalDate({ system: "shire", year: Number.NaN, month: 0, day: 1 }, options)).toEqual([]);
    });
});
