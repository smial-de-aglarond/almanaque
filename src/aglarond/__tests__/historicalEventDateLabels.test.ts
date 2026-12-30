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
import { localizeEventDate, shortEventDate } from "../../examples/simulation/eventDatePresentation";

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
