/** @jest-environment jsdom */
import React from "react";
import { act } from "react-dom/test-utils";
import { createRoot, Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "@jest/globals";
import MonthViewPicker from "../../examples/controls/MonthViewPicker";
import GondorCalendarWithControls from "../../examples/GondorCalendarWithControls";
import { GondorReckoningEnum } from "../../GondorReckoning";
import { LanguageEnum } from "../../ui/controls/LanguagePicker";
import { displayNameEs } from "../../ui/displayNamesEs";
import { displayHistoricalDate, localizeEventDate, shortEventDate } from "../../examples/simulation/eventDatePresentation";
import { HistoryPerspective } from "../../examples/simulation/history-perspective-table";
import { DatesOfInterest } from "../../examples/simulation/DatesOfInterest";
import { spanishEventLabel } from "../../examples/simulation/eventLabels";
import { Deficits } from "../../examples/gondor/deficits";
import { DisplayTableRows } from "../../examples/Common";

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
});

afterEach(() => {
    act(() => root.unmount());
    host.remove();
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: false });
});

describe("etiquetas cronológicas en el simulador histórico", () => {
    it("usa abreviaturas españolas espaciadas sin cambiar los datos de origen", () => {
        expect(shortEventDate("S.R. 1592")).toBe("C. C. 1592");
        expect(shortEventDate("III 3019 Rethe 25")).toBe("T. E. 3019");
        expect(shortEventDate("II 3441")).toBe("S. E. 3441");
        expect(shortEventDate("IV 1")).toBe("C. E. 1");
        expect(shortEventDate("III c.2703")).toBe("T. E. c. 2703");
    });

    it("conserva identificadores ingleses disponibles para una presentación en inglés", () => {
        expect(shortEventDate("S.R. 1592", "en")).toBe("S.R. 1592");
        expect(shortEventDate("III 3019 Rethe 25", "en")).toBe("T.A. 3019");
        expect(shortEventDate("II 3441", "en")).toBe("S.A. 3441");
        expect(shortEventDate("IV 1", "en")).toBe("F.A. 1");
    });

    it("localiza también la fecha interna completa, conservando el año y mes originales", () => {
        expect(localizeEventDate("S.R. 1541 Rethe 1")).toBe("C. C. 1541 Rethe 1");
        expect(localizeEventDate("III 3019 Rethe 25")).toBe("T. E. 3019 Rethe 25");
    });

    it("presenta meses hobbits con la nomenclatura publicada y traduce estaciones sin alterar la fuente", () => {
        expect(displayHistoricalDate("III 3019 Rethe 25")).toBe("T. E. 3019 · 25 de Rethe");
        expect(displayHistoricalDate("III 3018 Forelithe 20")).toBe("T. E. 3018 · 20 de Antelithe");
        expect(displayHistoricalDate("III 3019 Mid-year's Day")).toBe("T. E. 3019 Día de Año Medio");
        expect(displayHistoricalDate("Iys 465 Autumn or Winter")).toBe("Iys 465 otoño o invierno");
        expect(displayHistoricalDate("Iys 510 Gates of Summer")).toBe("Iys 510 Puertas del verano");
        expect(displayHistoricalDate("S.R. 1542 Coirë")).toBe("C. C. 1542 Coirë");
        expect(displayHistoricalDate("S.R. 1483 Winterfilth 22")).toBe("C. C. 1483 · 22 de Crudo Invierno");
        expect(displayHistoricalDate("S.R. 1484 Autumn")).toBe("C. C. 1484 otoño");
    });

    it("renders the historical perspective as three aligned semantic columns in Spanish", () => {
        act(() => root.render(HistoryPerspective.render()));
        const table = host.querySelector<HTMLTableElement>(".history-perspective-table");
        expect(table).not.toBeNull();
        expect(table?.querySelectorAll("thead th[scope=col]")).toHaveLength(3);
        expect(table?.querySelector("thead")?.textContent).toContain("Año gregoriano del modelo");
        expect(table?.querySelector("thead")?.textContent).toContain("Fecha interna de la cronología");
        expect(table?.querySelector("thead")?.textContent).toContain("Acontecimiento");
        expect(table?.querySelector("thead th:nth-child(1)")?.getAttribute("aria-label")).toBe("Año gregoriano del modelo");
        expect(table?.querySelector("thead th:nth-child(1) .aglarond-table-mobile-label")?.textContent).toBe("Año");
        expect(table?.querySelector("thead th:nth-child(2)")?.getAttribute("aria-label")).toBe("Fecha interna de la cronología");
        expect(table?.querySelectorAll("tbody tr")).toHaveLength(DatesOfInterest.filter((event) => event.label !== "").length);
        expect(Array.from(table?.querySelectorAll("tr") || []).every((row) => row.children.length === 3)).toBe(true);
        expect(table?.textContent).toContain("Copia del Libro Rojo de la Frontera del Oeste en Gondor.");
        expect(table?.textContent).toContain("T. E. 3019 · 25 de Rethe");
        expect(table?.textContent).toContain("4442 a. C.");
        expect(table?.textContent).not.toContain("Red Book of Westmarch copied in Gondor.");
        expect(table?.textContent).not.toContain("Mid-year's Day");
        expect(table?.textContent).not.toContain("Autumn or Winter");
        expect(host.textContent).toContain("C. C. significa Cómputo de la Comarca");
        expect(host.textContent).toContain("Iys es la abreviatura que conserva el simulador");
    });

    it("localiza las tablas de déficit y nombra cada región de forma distinta", () => {
        act(() => root.render(Deficits.render()));
        const regions = Array.from(host.querySelectorAll<HTMLElement>(".aglarond-data-table-scroll"));
        expect(regions).toHaveLength(3);
        expect(new Set(regions.map((region) => region.getAttribute("aria-label"))).size).toBe(3);
        expect(host.textContent).toContain("Déficit en días:h:min:s");
        expect(host.textContent).not.toContain("Days per Solar Year");
        expect(host.textContent).not.toContain("Deficit in days:hrs:min:sec");
        expect(host.textContent).toContain("S. E.");
        expect(host.textContent).toContain("T. E.");
        expect(host.textContent).not.toContain("S.A.");
        expect(host.textContent).not.toContain("T.A.");
    });

    it("expone los rangos de Yestarë como encabezados de fila accesibles", () => {
        act(() => root.render(React.createElement(DisplayTableRows, {
            rows: [["Años 1–12", "22/3"], ["Años 13–24", "21/3"]],
            rowHeaderFirstColumn: true,
            ariaLabel: "Yestarë por fechas gregorianas: años élficos 1 a 24.",
        })));
        const region = host.querySelector<HTMLElement>(".aglarond-data-table-scroll");
        expect(region?.getAttribute("aria-label")).toContain("Yestarë por fechas gregorianas");
        expect(host.querySelectorAll("tbody th[scope=row]")).toHaveLength(2);
        expect(host.querySelectorAll("tbody td")).toHaveLength(2);
    });

    it("tiene una etiqueta española para cada acontecimiento visible del catálogo histórico", () => {
        const untranslated = DatesOfInterest
            .map((event, index) => ({ event, index }))
            .filter(({ event }) => event.label !== "")
            .filter(({ event, index }) => spanishEventLabel(event.label, index) === event.label)
            .map(({ event }) => event.label);
        expect(untranslated).toEqual([]);
    });

    it("muestra Mes lluvioso en las vistas españolas heredadas", () => {
        expect(displayNameEs("Wet Month")).toBe("Mes lluvioso");
    });

    it("muestra Mes lluvioso en el selector anual de períodos del comparador heredado", () => {
        const date = new Date(2026, 0, 1);
        act(() => root.render(React.createElement(MonthViewPicker, {
            months: [{ emoji: "🌧", name: "Wet Month" }],
            firstDay: date,
            lastDay: date,
            thisMonth: 0,
            today: date,
            viewDate: date,
            monthView: 0,
            yearView: true,
            onMonthViewChange: () => undefined,
        })));
        const option = host.querySelector('option[value="0"]');
        expect(option?.textContent).toContain("Mes lluvioso");
        expect(option?.textContent).not.toContain("Mes Húmedo");
    });

    it("mantiene Mes lluvioso en la vista anual real de Gondor con nombres ingleses de entrada", () => {
        const date = new Date(2026, 0, 1);
        act(() => root.render(React.createElement(GondorCalendarWithControls, {
            className: "gondor-calendar-test",
            language: LanguageEnum.ENGLISH,
            reckoning: GondorReckoningEnum.STEWARDS,
            date,
            startDate: date,
            onCalendarStartChange: () => undefined,
        })));
        const yearButton = host.querySelector<HTMLButtonElement>(".this-year-button");
        expect(yearButton).not.toBeNull();
        act(() => yearButton?.dispatchEvent(new MouseEvent("click", { bubbles: true })));
        const monthOptionLabels = Array.from(host.querySelectorAll(".month-picker option"))
            .map((option) => option.textContent || "");
        expect(monthOptionLabels.some((label) => label.includes("Mes lluvioso"))).toBe(true);
        expect(monthOptionLabels.some((label) => label.includes("Mes Húmedo"))).toBe(false);
    });
});
