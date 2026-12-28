import { describe, expect, it } from "@jest/globals";
import {
    calendarExportEvents,
    createICalendarText,
    escapeICalendarText,
    foldICalendarLine,
} from "../iCalendarExport";
import { defaults, Options, setShireScheme, System } from "../calendar";
import { SyncAges } from "../../examples/simulation/DatesOfInterest";

const dateParts = (date: Date) => [date.getFullYear(), date.getMonth() + 1, date.getDate()];
const stamp = new Date(Date.UTC(2027, 0, 1, 0, 0, 0));

describe("exportación iCalendar de Aglarond", () => {
    it("usa el motor configurado para calcular 25 Rethe en la referencia del Apéndice D", () => {
        const options = setShireScheme(defaults(), 1);
        const result = calendarExportEvents(2026, ["shire"], options, "appendixD")
            .find((event) => event.label === "25 de Rethe");

        expect(result).toBeDefined();
        expect(dateParts(result!.civilDate)).toEqual([2026, 3, 18]);
        expect(result!.internalYear).toBe(2026);
    });

    it("conserva un origen lunar personalizado: 19 de febrero de 2021 es 30 Solmath", () => {
        const lunar = SyncAges[2].startDates;
        const options: Options = {
            ...defaults(),
            shireSync: -1,
            shireEpoch: new Date(lunar.shire),
            traditional: true,
        };
        const result = calendarExportEvents(2021, ["shire"], options, "appendixD")
            .find((event) => event.label === "30 de Solmath");

        expect(result).toBeDefined();
        expect(dateParts(result!.civilDate)).toEqual([2021, 2, 19]);
    });

    it("cambia la fecha civil de Rethe según el modelo y declara las reglas usadas", () => {
        const appendix = setShireScheme(defaults(), 1);
        const north = setShireScheme(defaults(), 0);
        const appendixDate = calendarExportEvents(2026, ["shire"], appendix, "appendixD").find((event) => event.label === "25 de Rethe")?.civilDate;
        const northDate = calendarExportEvents(2026, ["shire"], north, "appendixD").find((event) => event.label === "25 de Rethe")?.civilDate;
        expect(appendixDate && dateParts(appendixDate)).toEqual([2026, 3, 18]);
        expect(northDate && dateParts(northDate)).toEqual([2026, 3, 16]);
        const traditional = createICalendarText(2028, ["shire"], { ...appendix, traditional: true }, "appendixD", stamp);
        expect(traditional).toContain("reglas tradicionales");
    });

    it("exporta un evento por día civil, cubre bisiesto e intercalarios y no crea repetición anual", () => {
        const ics = createICalendarText(2024, ["shire"], defaults(), "appendixD", stamp);
        const eventCount = (ics.match(/BEGIN:VEVENT/g) || []).length;
        const previewFestivals = calendarExportEvents(2024, ["shire"], defaults(), "appendixD")
            .filter((event) => typeof event.entry.day !== "number");

        expect(eventCount).toBe(366);
        expect(previewFestivals.length).toBeGreaterThanOrEqual(3);
        expect(ics).toContain("DTSTART;VALUE=DATE:20240229\r\nDTEND;VALUE=DATE:20240301");
        expect(ics).toMatch(/SUMMARY:.*(?:Yule|Lithe|Sobre|Solsticio)/);
        expect(ics).not.toContain("RRULE:");
    });

    it("usa fin exclusivo en el límite de diciembre y conserva nombres acentuados", () => {
        const ics = createICalendarText(2026, ["shire"], defaults(), "appendixD", stamp);
        expect(ics).toContain("DTSTART;VALUE=DATE:20261231\r\nDTEND;VALUE=DATE:20270101");
        expect(ics).toContain("Almanaque de Aglarond");
        expect(ics).toContain("Referencia del Apéndice D");
    });

    it("mantiene UIDs únicos y estables por sistema, configuración y fecha", () => {
        const options = defaults();
        const first = createICalendarText(2026, ["shire", "rivendell"], options, "appendixD", stamp);
        const repeated = createICalendarText(2026, ["shire", "rivendell"], options, "appendixD", stamp);
        const uids = first.match(/^UID:.+$/gm) || [];

        expect(first).toBe(repeated);
        expect(new Set(uids).size).toBe(uids.length);
        expect(uids.length).toBe(730);
    });

    it("admite los cinco cómputos seleccionados y su configuración de nombres", () => {
        const selected: System[] = ["shire", "rivendell", "kings", "stewards", "new"];
        const events = calendarExportEvents(2027, selected, defaults(), "appendixD");
        expect(events).toHaveLength(365 * 5);
        expect(new Set(events.map((event) => event.system))).toEqual(new Set(selected));
        expect(events.some((event) => event.label.includes("Thrimidge"))).toBe(true);
    });

    it("rechaza años a. C., cero, fuera del rango y una exportación sin cómputos", () => {
        expect(() => calendarExportEvents(0, ["shire"], defaults(), "appendixD")).toThrow(RangeError);
        expect(() => calendarExportEvents(-3953, ["shire"], defaults(), "appendixD")).toThrow(RangeError);
        expect(() => calendarExportEvents(9999, ["shire"], defaults(), "appendixD")).toThrow(RangeError);
        expect(() => createICalendarText(2026, [], defaults(), "appendixD", stamp)).toThrow(RangeError);
    });

    it("escapa los campos de texto y pliega por octetos UTF-8 sin cortar caracteres", () => {
        expect(escapeICalendarText("Anillo, Sol; \u00c1rbol\\x\nYule")).toBe("Anillo\\, Sol\\; \u00c1rbol\\\\x\\nYule");
        const folded = foldICalendarLine(`SUMMARY:${"á".repeat(60)}`);
        expect(folded).toContain("\r\n ");
        folded.split("\r\n").forEach((line) => {
            expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
        });
    });
});
