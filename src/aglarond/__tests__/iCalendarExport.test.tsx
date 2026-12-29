/** @jest-environment jsdom */
import React from "react";
import { TextEncoder as NodeTextEncoder } from "util";
import { act } from "react-dom/test-utils";
import { createRoot, Root } from "react-dom/client";
import { describe, expect, it } from "@jest/globals";
import {
    calendarExportEvents,
    createICalendarText,
    escapeICalendarText,
    foldICalendarLine,
    ICalendarExport,
} from "../iCalendarExport";
import { defaults, Options, rivendellSchemes, setShireScheme, System } from "../calendar";
import { RivendellRulesEnum } from "../../RivendellReckoning";
import { SyncAges } from "../../examples/simulation/DatesOfInterest";

globalThis.TextEncoder = NodeTextEncoder as typeof globalThis.TextEncoder;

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
        expect(ics).toContain("Equivalencias gregorianas calculadas");
        expect(ics).toContain("Equivalencia gregoriana calculada");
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

    it("calcula 365 o 366 días civiles para cada cómputo en años comunes y bisiestos", () => {
        const selected: System[] = ["shire", "rivendell", "kings", "stewards", "new"];
        selected.forEach((system) => {
            expect(calendarExportEvents(2027, [system], defaults(), "appendixD")).toHaveLength(365);
            expect(calendarExportEvents(2028, [system], defaults(), "appendixD")).toHaveLength(366);
        });
    });

    it("incluye las reglas propias de Rivendel en el archivo sin cambiar su modelo", () => {
        const options: Options = {
            ...defaults(),
            rivendellSync: 1,
            rivendellRules: RivendellRulesEnum.REFORMED,
        };
        const unfolded = createICalendarText(2028, ["rivendell"], options, "appendixD", stamp)
            .replace(/\r\n /g, "");

        expect(unfolded).toContain(`Modelo de sincronización: ${rivendellSchemes[1]}.`);
        expect(unfolded).toContain("Reglas: reglas reformadas.");
        expect(unfolded).not.toContain("RRULE:");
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

    it("permite cambiar reglas de Rivendel independientemente de su modelo seleccionado", () => {
        Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
        const host = document.createElement("div");
        const root: Root = createRoot(host);
        const options: Options = {
            ...defaults(),
            rivendellSync: 1,
            rivendellRules: RivendellRulesEnum.TRADITIONAL,
        };
        document.body.appendChild(host);

        try {
            act(() => root.render(<ICalendarExport date={new Date(2028, 0, 1)} options={options} names="appendixD" />));
            expect(host.textContent).toContain("Año gregoriano");
            expect(host.textContent).not.toContain("Año civil");
            const labels = Array.from(host.querySelectorAll("label"));
            const modelSelect = labels.find((label) => label.textContent?.includes("Sincronización de Rivendel"))?.querySelector("select");
            const rulesSelect = labels.find((label) => label.textContent?.includes("Reglas de intercalación de Rivendel"))?.querySelector("select");
            const rivendellCheck = labels.find((label) => label.textContent?.includes("Rivendel"))?.querySelector<HTMLInputElement>("input[type=checkbox]");

            expect(modelSelect?.value).toBe("1");
            expect(rulesSelect?.value).toBe(RivendellRulesEnum.TRADITIONAL);
            act(() => {
                rivendellCheck!.click();
            });
            act(() => {
                rulesSelect!.value = RivendellRulesEnum.REFORMED;
                rulesSelect!.dispatchEvent(new Event("change", { bubbles: true }));
            });

            expect(rulesSelect?.value).toBe(RivendellRulesEnum.REFORMED);
            expect(modelSelect?.value).toBe("1");
            expect(host.querySelector(".ical-active-model")?.textContent).toContain("reglas reformadas");
        } finally {
            act(() => root.unmount());
            host.remove();
            Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: false });
        }
    });
});
