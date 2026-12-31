/** @jest-environment jsdom */
import React from "react";
import { act } from "react-dom/test-utils";
import { createRoot, Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, jest } from "@jest/globals";
import { TolkienCalendarsExample } from "../../examples/TolkienCalendars";
import ShireDatePicker from "../../examples/simulation/ShireDatePicker";
import StartReckoningDatePicker from "../../examples/simulation/StartReckoningDatePicker";
import { DatePicker } from "../../examples/Common";
import { fullYearDate } from "../../Utils";
import { CalendarPanel } from "../CalendarPresentation";
import { defaults } from "../calendar";

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
    act(() => root.render(<TolkienCalendarsExample date={new Date(2026, 2, 18, 12)} />));
});

afterEach(() => {
    act(() => root.unmount());
    host.remove();
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: false });
});

it("da nombres accesibles únicos a los controles del comparador de cuatro calendarios", () => {
    const controls = Array.from(host.querySelectorAll<HTMLInputElement | HTMLSelectElement>("input, select"));
    expect(controls.length).toBeGreaterThan(20);

    const unnamed = controls.filter((control) => {
        const explicitName = control.getAttribute("aria-label")?.trim();
        const associatedLabel = control.closest("label")?.textContent?.trim();
        return !explicitName && !associatedLabel;
    });
    expect(unnamed).toEqual([]);

    const names = controls.map((control) => control.getAttribute("aria-label")).filter((name): name is string => !!name);
    const duplicateNames = names.filter((name, index) => names.indexOf(name) !== index);
    if (duplicateNames.length) throw new Error(`Nombres accesibles duplicados: ${duplicateNames.join(", ")}`);
    expect(names.some((name) => name.includes("${"))).toBe(false);
    expect(new Set(names).size).toBe(names.length);
    expect(names).toContain("Mes de Fecha gregoriana del comparador");
    expect(names).toContain("Año de Fecha gregoriana del comparador");
    expect(names).toContain("Sincronización del Cómputo de Rivendel");
    expect(names).toContain("Lengua de los nombres del Cómputo de Rivendel");
    expect(names.some((name) => /del (?:el|la)\b/.test(name))).toBe(false);
    expect(names).toContain("Orientación del Cómputo de la Comarca");
    expect(names).toContain("Lengua de los nombres del Cómputo de los Senescales");
    expect(names).toContain("Cambiar el cómputo de Gondor (actual: Cómputo de los Senescales)");
    expect(names).toContain("Seleccionar mes o vista anual de Nuevo Cómputo");

    expect(host.querySelectorAll('input[type="checkbox"][aria-label]')).toHaveLength(2);
    expect(host.querySelectorAll('button[aria-label="Período anterior de la Comarca"]')).toHaveLength(1);
    expect(host.querySelectorAll('button[aria-label="Período siguiente de Nuevo Cómputo"]')).toHaveLength(1);
});

it("nombra los campos de fecha de las herramientas históricas heredadas", () => {
    act(() => root.render(<>
        <ShireDatePicker today={new Date(2026, 2, 18, 12)} shireStartDate={new Date(2025, 11, 23, 12)} onDateChanged={jest.fn()} />
        <StartReckoningDatePicker startDate={new Date(2025, 11, 23, 12)} onCalendarStartChange={jest.fn()} />
    </>));

    const controls = Array.from(host.querySelectorAll<HTMLInputElement | HTMLSelectElement>("input, select"));
    expect(controls.every((control) => !!control.getAttribute("aria-label")?.trim())).toBe(true);
    expect(controls.map((control) => control.getAttribute("aria-label"))).toEqual(expect.arrayContaining([
        "Mes hobbit de la fecha consultada",
        "Día hobbit de la fecha consultada",
        "Año de la fecha consultada en la Comarca",
        "Año gregoriano de inicio del cómputo",
        "Mes gregoriano de inicio del cómputo",
        "Día gregoriano de inicio del cómputo",
    ]));
});

it("mantiene editable el signo y el año negativo en el selector gregoriano", () => {
    const changed: Date[] = [];
    act(() => root.render(
        <DatePicker date={fullYearDate(3954, 2, 14)} onDateChanged={(date) => changed.push(date)} label="Fecha gregoriana" />
    ));

    const year = host.querySelector<HTMLInputElement>('input[aria-label="Año de Fecha gregoriana"]');
    expect(year?.type).toBe("text");
    if (!year) throw new Error("No se encontró el año gregoriano");
    const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
    act(() => {
        setValue?.call(year, "-");
        year.dispatchEvent(new Event("input", { bubbles: true }));
    });
    expect(year.value).toBe("-");

    act(() => {
        setValue?.call(year, "-3953");
        year.dispatchEvent(new Event("input", { bubbles: true }));
    });
    expect(year.value).toBe("-3953");
    expect(changed.at(-1)?.getFullYear()).toBe(-3953);
});

it("distingue los controles de vista de dos paneles en el comparador principal", () => {
    const date = new Date(2026, 2, 18, 12);
    const options = defaults();
    act(() => root.render(<div>
        <CalendarPanel system="shire" focus={date} date={date} options={options} names="appendixD" onFocus={jest.fn()} onSelect={jest.fn()} />
        <CalendarPanel system="stewards" focus={date} date={date} options={options} names="appendixD" onFocus={jest.fn()} onSelect={jest.fn()} />
    </div>));

    const selectorLabels = Array.from(host.querySelectorAll(".view-controls label .sr-only")).map((label) => label.textContent?.trim());
    expect(selectorLabels).toEqual([
        "Elegir mes del Cómputo de la Comarca",
        "Elegir mes del Cómputo de los Senescales",
    ]);
    const orientationLabels = Array.from(host.querySelectorAll(".calendar-foot .orientation .sr-only")).map((label) => label.textContent?.trim());
    expect(orientationLabels).toEqual([
        "Orientación de semanas del Cómputo de la Comarca",
        "Orientación de semanas del Cómputo de los Senescales",
    ]);
    const groups = Array.from(host.querySelectorAll('.segmented[role="group"]')).map((group) => group.getAttribute("aria-label"));
    expect(groups).toEqual([
        "Extensión del Cómputo de la Comarca",
        "Extensión del Cómputo de los Senescales",
    ]);
    const arrowNames = Array.from(host.querySelectorAll(".arrow-button")).map((button) => button.getAttribute("aria-label"));
    expect(arrowNames).toEqual([
        "Período anterior del Cómputo de la Comarca",
        "Período siguiente del Cómputo de la Comarca",
        "Período anterior del Cómputo de los Senescales",
        "Período siguiente del Cómputo de los Senescales",
    ]);
    const returnNames = Array.from(host.querySelectorAll(".return-date")).map((button) => button.getAttribute("aria-label"));
    expect(returnNames).toEqual([
        "Volver a la fecha consultada del Cómputo de la Comarca",
        "Volver a la fecha consultada del Cómputo de los Senescales",
    ]);
    expect([...selectorLabels, ...orientationLabels, ...groups, ...arrowNames, ...returnNames].every((name) => typeof name === "string" && !name.includes("${"))).toBe(true);
});
