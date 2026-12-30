/** @jest-environment jsdom */
import React from "react";
import { act } from "react-dom/test-utils";
import { createRoot, Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, jest } from "@jest/globals";
import { fullYearDate } from "../../Utils";
import { dayLabel, defaults, getCalendar, selectedDay, setShireScheme, systems } from "../calendar";
import { EphemeridesPage, HomePage } from "../HomeAndEphemerides";
import { resolvePageFromHash } from "../routes";
import { civilDateParts } from "../today";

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

it("resuelve la ruta vacía como Inicio y conserva las rutas conocidas al volver con el historial", () => {
    expect(resolvePageFromHash("")).toBe("inicio");
    expect(resolvePageFromHash("#")).toBe("inicio");
    expect(resolvePageFromHash("#inicio")).toBe("inicio");
    expect(resolvePageFromHash("#guia/8")).toBe("guia");
    expect(resolvePageFromHash("#cuaderno/10")).toBe("cuaderno");
    expect(resolvePageFromHash("#ruta-desconocida")).toBe("calendarios");
});

it("mantiene la comparación voluntaria anclada a Hoy aunque haya otra fecha manual", () => {
    const date = fullYearDate(2026, 2, 18);
    const manualDate = fullYearDate(2025, 11, 25);
    const options = defaults();
    const onOptionsChange = jest.fn();
    const onOpenCalendar = jest.fn();
    const results = systems.map((system) => {
        const cal = getCalendar(date, system.id, options);
        return { system, cal, day: selectedDay(cal, date) };
    });

    act(() => root.render(<HomePage
        date={manualDate}
        today={civilDateParts(date)}
        timeZone="America/Mexico_City"
        mode="manual"
        day="18"
        month="2"
        year="2026"
        error=""
        idPrefix="test"
        onDayChange={jest.fn()}
        onMonthChange={jest.fn()}
        onYearChange={jest.fn()}
        onSubmit={jest.fn()}
        onToday={jest.fn()}
        options={options}
        names="es"
        results={results}
        activeSystem="shire"
        onOpenCalendar={onOpenCalendar}
        onOptionsChange={onOptionsChange}
        onChooseSystem={jest.fn()}
        navigate={jest.fn()}
    />));

    expect(host.querySelector("h1")?.textContent).toBe("¿Qué día es hoy en la Tierra Media?");
    expect(Array.from(host.querySelectorAll(".home-calendar-group > .home-calendar-card .home-calendar-card-top span")).map((heading) => heading.textContent)).toEqual([
        "En la Comarca",
        "En Rivendel",
        "En Gondor",
    ]);
    expect(host.textContent).not.toContain("Los calendarios de hoy");
    expect(host.querySelector(".home-hero .home-calendar-grid")).not.toBeNull();
    expect(host.querySelector(".home-calendar-group-gondor .home-gondor-active-model")?.textContent).toBe("Cómputo de los Senescales");
    expect(host.querySelectorAll(".home-calendar-group > .home-calendar-card")).toHaveLength(3);
    const firstCalendarCard = host.querySelector<HTMLButtonElement>(".home-calendar-group > .home-calendar-card");
    expect(firstCalendarCard?.tagName).toBe("BUTTON");
    expect(firstCalendarCard?.getAttribute("aria-label")).toContain("Abrir Calendarios:");
    expect(firstCalendarCard?.hasAttribute("aria-pressed")).toBe(false);
    const gondorAlternatives = host.querySelector<HTMLDetailsElement>(".home-gondor-alternatives");
    expect(gondorAlternatives?.open).toBe(false);
    act(() => gondorAlternatives?.querySelector("summary")?.click());
    expect(gondorAlternatives?.querySelectorAll(".home-calendar-card")).toHaveLength(2);
    expect(gondorAlternatives?.textContent).toContain("Reyes");
    expect(gondorAlternatives?.textContent).toContain("Nuevo Cómputo");
    expect(host.querySelector(".home-sync-note")).toBeNull();
    expect(host.querySelector(".home-sync-details > summary")?.textContent).toBe("¿Cómo se calculan estas fechas?");
    expect(host.querySelector(".home-sync-details")?.querySelector("a[href='#guia/8']")).not.toBeNull();

    const toggle = host.querySelector<HTMLButtonElement>(".southern-comparison-control button");
    expect(toggle?.getAttribute("aria-expanded")).toBe("false");
    act(() => toggle?.click());

    expect(host.querySelector(".southern-comparison")?.textContent).toContain("Adaptación estacional austral");
    expect(host.querySelectorAll(".southern-comparison-grid .home-calendar-card")).toHaveLength(4);
    expect(host.querySelector(".southern-comparison")?.textContent).not.toContain("Rivendel");
    expect(host.querySelector(".home-device-date")?.textContent).toContain("18 de marzo de 2026");
    const alternative = getCalendar(date, "shire", setShireScheme(options, 3));
    expect(host.querySelector(".southern-comparison-grid .home-calendar-card")?.textContent)
        .toContain(dayLabel(selectedDay(alternative, date), "shire", "es"));
    expect(host.querySelector(".home-sync-details")?.textContent).toContain("Referencia del Apéndice D");
    expect(host.querySelector<HTMLDetailsElement>(".home-sync-details")?.open).toBe(false);
    expect(onOptionsChange).not.toHaveBeenCalled();
    expect(onOpenCalendar).not.toHaveBeenCalled();
    expect(options.shireSync).toBe(1);

    act(() => toggle?.click());
    expect(toggle?.getAttribute("aria-expanded")).toBe("false");
    expect(host.querySelector<HTMLElement>("#southern-comparison")?.hidden).toBe(true);
});

it("cuando la sincronización principal es austral, ofrece Referencia del Apéndice D con las reglas activas", () => {
    const date = fullYearDate(2026, 2, 18);
    const options = { ...setShireScheme(defaults(), 3), traditional: true };
    const onOptionsChange = jest.fn();
    const results = systems.map((system) => {
        const cal = getCalendar(date, system.id, options);
        return { system, cal, day: selectedDay(cal, date) };
    });
    const appendixD = setShireScheme(options, 1);
    const shire = getCalendar(date, "shire", appendixD);
    const expectedShireDate = dayLabel(selectedDay(shire, date), "shire", "es");

    act(() => root.render(<HomePage
        date={date}
        today={civilDateParts(date)}
        timeZone="America/Argentina/Buenos_Aires"
        mode="manual"
        day="18"
        month="2"
        year="2026"
        error=""
        idPrefix="austral-test"
        onDayChange={jest.fn()}
        onMonthChange={jest.fn()}
        onYearChange={jest.fn()}
        onSubmit={jest.fn()}
        onToday={jest.fn()}
        options={options}
        names="es"
        results={results}
        activeSystem="shire"
        onOpenCalendar={jest.fn()}
        onOptionsChange={onOptionsChange}
        onChooseSystem={jest.fn()}
        navigate={jest.fn()}
    />));

    const toggle = host.querySelector<HTMLButtonElement>(".southern-comparison-control button");
    expect(toggle?.textContent).toContain("Referencia del Apéndice D");
    act(() => toggle?.click());

    const comparison = host.querySelector(".southern-comparison");
    expect(comparison?.querySelector("h3")?.textContent).toContain("Referencia del Apéndice D");
    expect(comparison?.textContent).toContain("reglas tradicionales");
    expect(comparison?.querySelector(".home-calendar-card")?.textContent).toContain(expectedShireDate);
    expect(options.shireSync).toBe(3);
    expect(options.traditional).toBe(true);
    expect(onOptionsChange).not.toHaveBeenCalled();
});

it("abre directamente el capítulo Bajo una misma Luna del Cuaderno", () => {
    const date = fullYearDate(2026, 2, 18);
    const options = defaults();
    const results = systems.map((system) => {
        const cal = getCalendar(date, system.id, options);
        return { system, cal, day: selectedDay(cal, date) };
    });
    const navigate = jest.fn();

    act(() => root.render(<EphemeridesPage
        date={date}
        today={civilDateParts(date)}
        timeZone="America/Mexico_City"
        mode="manual"
        day="18"
        month="2"
        year="2026"
        error=""
        idPrefix="moon-test"
        onDayChange={jest.fn()}
        onMonthChange={jest.fn()}
        onYearChange={jest.fn()}
        onSubmit={jest.fn()}
        onToday={jest.fn()}
        options={options}
        names="es"
        results={results}
        activeSystem="shire"
        onOpenCalendar={jest.fn()}
        onOptionsChange={jest.fn()}
        onChooseSystem={jest.fn()}
        navigate={navigate}
        onOpenGuide={jest.fn()}
    />));

    const link = Array.from(host.querySelectorAll<HTMLButtonElement>(".lunar-sequence-card button"))
        .find((button) => button.textContent?.includes("Bajo una misma Luna"));
    act(() => link?.click());
    expect(navigate).toHaveBeenCalledWith("cuaderno/10");
});

it("muestra el origen personalizado como modelo activo en el selector de efemérides", () => {
    const date = fullYearDate(2026, 2, 18);
    const options = { ...defaults(), shireSync: -1, shireEpoch: fullYearDate(2025, 11, 23) };
    const results = systems.map((system) => {
        const cal = getCalendar(date, system.id, options);
        return { system, cal, day: selectedDay(cal, date) };
    });

    act(() => root.render(<EphemeridesPage
        date={date}
        today={civilDateParts(date)}
        timeZone="America/Mexico_City"
        mode="manual"
        day="18"
        month="2"
        year="2026"
        error=""
        idPrefix="test"
        onDayChange={jest.fn()}
        onMonthChange={jest.fn()}
        onYearChange={jest.fn()}
        onSubmit={jest.fn()}
        onToday={jest.fn()}
        options={options}
        names="es"
        results={results}
        activeSystem="shire"
        onOpenCalendar={jest.fn()}
        onOptionsChange={jest.fn()}
        onChooseSystem={jest.fn()}
        navigate={jest.fn()}
        onOpenGuide={jest.fn()}
    />));

    const syncLabel = Array.from(host.querySelectorAll(".ephemeris-controls label"))
        .find((label) => label.textContent?.includes("Sincronización de Comarca y Gondor"));
    const select = syncLabel?.querySelector("select");
    expect(select?.value).toBe("-1");
    expect(select?.selectedOptions[0].textContent).toBe("Origen personalizado (actual)");
    expect(select?.selectedOptions[0].disabled).toBe(true);
    expect(host.querySelector(".ephemeris-active-model")?.textContent).toContain("Origen personalizado");
});

it("integra vida de Tolkien y primeras publicaciones en las categorías civiles", () => {
    const date = fullYearDate(2027, 0, 1);
    const options = defaults();
    const results = systems.map((system) => {
        const cal = getCalendar(date, system.id, options);
        return { system, cal, day: selectedDay(cal, date) };
    });

    act(() => root.render(<EphemeridesPage
        date={date}
        today={civilDateParts(date)}
        timeZone="America/Mexico_City"
        mode="manual"
        day="1"
        month="1"
        year="2027"
        error=""
        idPrefix="civil-categories"
        onDayChange={jest.fn()}
        onMonthChange={jest.fn()}
        onYearChange={jest.fn()}
        onSubmit={jest.fn()}
        onToday={jest.fn()}
        options={options}
        names="appendixD"
        results={results}
        activeSystem="shire"
        onOpenCalendar={jest.fn()}
        onOptionsChange={jest.fn()}
        onChooseSystem={jest.fn()}
        navigate={jest.fn()}
        onOpenGuide={jest.fn()}
    />));

    const typeLabel = Array.from(host.querySelectorAll<HTMLLabelElement>(".ephemeris-controls label"))
        .find((label) => label.textContent?.includes("Tipo de fecha"));
    const select = typeLabel?.querySelector<HTMLSelectElement>("select");
    expect(select?.textContent).toContain("Vida de J. R. R. Tolkien");
    expect(select?.textContent).toContain("Aniversarios de publicación");
    expect(host.querySelector(".ephemeris-results")?.textContent).toContain("Natalicio de J. R. R. Tolkien");
    expect(host.querySelector(".ephemeris-results")?.textContent).toContain("Primera publicación de El Hobbit");
    expect(host.querySelector(".ephemeris-results")?.textContent).toContain("3 de enero de 1892");
    expect(host.querySelector(".ephemeris-results")?.textContent).toContain("21 de septiembre de 1937");
    expect(host.textContent).toContain("primera aparición británica en inglés");

    if (!select) throw new Error("No se encontró el filtro de categorías civiles.");
    select.value = "publication";
    act(() => select.dispatchEvent(new Event("change", { bubbles: true })));
    expect(host.querySelectorAll(".ephemeris-results .ephemeris-card")).toHaveLength(9);
    expect(host.querySelector(".ephemeris-results")?.textContent).not.toContain("Natalicio de J. R. R. Tolkien");
    expect(host.querySelector(".ephemeris-results")?.textContent).toContain("90 años");
});

it("presenta las fechas narrativas con la nomenclatura seleccionada en efemérides", () => {
    const date = fullYearDate(2027, 0, 1);
    const options = defaults();
    const results = systems.map((system) => {
        const cal = getCalendar(date, system.id, options);
        return { system, cal, day: selectedDay(cal, date) };
    });

    act(() => root.render(<EphemeridesPage
        date={date}
        today={civilDateParts(date)}
        timeZone="America/Mexico_City"
        mode="manual"
        day="1"
        month="1"
        year="2027"
        error=""
        idPrefix="localized-story-date"
        onDayChange={jest.fn()}
        onMonthChange={jest.fn()}
        onYearChange={jest.fn()}
        onSubmit={jest.fn()}
        onToday={jest.fn()}
        options={options}
        names="appendixD"
        results={results}
        activeSystem="shire"
        onOpenCalendar={jest.fn()}
        onOptionsChange={jest.fn()}
        onChooseSystem={jest.fn()}
        navigate={jest.fn()}
        onOpenGuide={jest.fn()}
    />));

    const typeLabel = Array.from(host.querySelectorAll<HTMLLabelElement>(".ephemeris-controls label"))
        .find((label) => label.textContent?.includes("Tipo de fecha"));
    const select = typeLabel?.querySelector<HTMLSelectElement>("select");
    if (!select) throw new Error("No se encontró el filtro de categorías civiles.");
    select.value = "story";
    act(() => select.dispatchEvent(new Event("change", { bubbles: true })));

    const weathertop = Array.from(host.querySelectorAll<HTMLElement>(".ephemeris-card"))
        .find((card) => card.querySelector("h3")?.textContent?.includes("Cima de los Vientos"));
    expect(weathertop?.textContent).toContain("6 de Crudo Invierno");
    expect(weathertop?.textContent).not.toContain("Winterfilth");
});

