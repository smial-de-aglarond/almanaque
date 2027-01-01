/** @jest-environment jsdom */
import React from "react";
import { act } from "react-dom/test-utils";
import { createRoot, Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, jest } from "@jest/globals";
import { fullYearDate } from "../../Utils";
import { defaults, getCalendar, selectedDay, setShireScheme, systems } from "../calendar";
import { EphemeridesPage, HomePage } from "../HomeAndEphemerides";
import { occurrencesForCivilYear } from "../ephemerides";
import { civilDateParts } from "../today";

const boundaryOptions = () => ({
    ...setShireScheme(defaults(), -1),
    shireEpoch: fullYearDate(2027, 9, 8),
    traditional: true,
});

const ringOccurrenceDates = () => occurrencesForCivilYear(2028, boundaryOptions(), "es")
    .filter((item) => item.kind === "story" && item.event.id === "ring-destroyed")
    .map((item) => [item.date.getFullYear(), item.date.getMonth(), item.date.getDate()]);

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
    jest.useRealTimers();
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: false });
});

function sharedProps(date: Date) {
    const options = boundaryOptions();
    const results = systems.map((system) => {
        const cal = getCalendar(date, system.id, options);
        return { system, cal, day: selectedDay(cal, date) };
    });
    return {
        date,
        today: civilDateParts(date),
        timeZone: "America/Mexico_City",
        mode: "manual" as const,
        day: String(date.getDate()),
        month: String(date.getMonth()),
        year: String(date.getFullYear()),
        error: "",
        idPrefix: "boundary-test",
        onDayChange: jest.fn(),
        onMonthChange: jest.fn(),
        onYearChange: jest.fn(),
        onSubmit: jest.fn(),
        onToday: jest.fn(),
        options,
        names: "es" as const,
        results,
        activeSystem: "shire" as const,
        onOpenCalendar: jest.fn(),
        onOptionsChange: jest.fn(),
        onChooseSystem: jest.fn(),
        navigate: jest.fn(),
    };
}

function renderLegacyCard(date: Date): HTMLElement {
    act(() => root.render(<HomePage {...sharedProps(date)}/>));
    const card = host.querySelector<HTMLElement>(".community-panel");
    if (!card) throw new Error("No se encontró la tarjeta Tolkien y su legado.");
    return card;
}

it("returns both Rethe 25 projections inside civil 2028 for a traditional custom origin", () => {
    expect(ringOccurrenceDates()).toEqual([
        [2028, 0, 1],
        [2028, 11, 31],
    ]);
});

it("shows the December 31 occurrence on Inicio and both dates in the catalog", () => {
    const homeProps = sharedProps(fullYearDate(2028, 11, 31));
    act(() => root.render(<HomePage {...homeProps}/>));

    const dailyPanel = host.querySelector(".home-daily-panel");
    expect(dailyPanel?.textContent).toContain("Destrucción del Anillo Único y caída de Sauron");
    expect(dailyPanel?.textContent).toContain("Proyección para 2028: 31 de diciembre de 2028");

    const pageProps = { ...sharedProps(fullYearDate(2028, 0, 1)), onOpenGuide: jest.fn() };
    act(() => root.render(<EphemeridesPage {...pageProps}/>));

    const ringCards = Array.from(host.querySelectorAll<HTMLElement>(".story-event-card"))
        .filter((card) => card.querySelector("h3")?.textContent === "Destrucción del Anillo Único y caída de Sauron");
    expect(ringCards).toHaveLength(2);
    expect(ringCards.map((card) => card.textContent)).toEqual(expect.arrayContaining([
        expect.stringContaining("1 de enero de 2028"),
        expect.stringContaining("31 de diciembre de 2028"),
    ]));
});

it("shows the next Gregorian legacy date and every event on it from December 31", () => {
    const card = renderLegacyCard(fullYearDate(2026, 11, 31));

    expect(card.querySelector("h2")?.textContent).toBe("La próxima fecha para recordar");
    expect(card.textContent).toContain("El siguiente día con una fecha de Tolkien o su legado es 3 de enero de 2027");
    expect(card.textContent).toContain("Natalicio de J. R. R. Tolkien");
    expect(card.textContent).toContain("El mundo brinda por el Profesor");
    expect(card.querySelectorAll(".home-event-summary")).toHaveLength(2);
});

it("shows the next January 3 when January 1 has no civil observance", () => {
    const card = renderLegacyCard(fullYearDate(2027, 0, 1));

    expect(card.querySelector("h2")?.textContent).toBe("La próxima fecha para recordar");
    expect(card.textContent).toContain("El siguiente día con una fecha de Tolkien o su legado es 3 de enero de 2027");
    expect(card.textContent).toContain("Natalicio de J. R. R. Tolkien");
    expect(card.textContent).toContain("El mundo brinda por el Profesor");
});

it("shows all January 3 events as today's events, with no upcoming-date label", () => {
    const card = renderLegacyCard(fullYearDate(2027, 0, 3));

    expect(card.querySelector("h2")?.textContent).toBe("Una fecha para recordar");
    expect(card.textContent).not.toContain("El siguiente día con una fecha de Tolkien o su legado");
    expect(card.textContent).toContain("Natalicio de J. R. R. Tolkien");
    expect(card.textContent).toContain("El mundo brinda por el Profesor");
    expect(card.querySelectorAll(".home-event-summary")).toHaveLength(2);
});

it("places one home countdown beside the welcome and before the calendar equivalences", () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2027, 0, 1, 12, 0, 0, 0));
    act(() => root.render(<HomePage {...sharedProps(fullYearDate(2026, 11, 31))}/>));

    const countdowns = host.querySelectorAll(".home-hero > .toast-countdown-home");
    const calendarGrid = host.querySelector(".home-hero .home-calendar-grid");
    expect(countdowns).toHaveLength(1);
    expect(countdowns[0]?.textContent).toContain("3 DE ENERO DE 2027 · 21:00 HORA LOCAL");
    expect(countdowns[0]?.textContent).toContain("El mundo brinda por el Profesor");
    expect(countdowns[0]?.querySelector(".toast-countdown-title")?.tagName).toBe("P");
    expect(host.querySelector(".home-hero h1")?.textContent).toBe("¿Qué día es hoy en la Tierra Media?");
    expect(calendarGrid).not.toBeNull();
    expect(countdowns[0]!.compareDocumentPosition(calendarGrid!) & Node.DOCUMENT_POSITION_FOLLOWING).not.toBe(0);
    expect(host.querySelectorAll(".home-daily-grid .toast-countdown-home")).toHaveLength(0);
});

it("does not show the toast before its documented start year", () => {
    const card = renderLegacyCard(fullYearDate(2002, 0, 2));

    expect(card.querySelector("h2")?.textContent).toBe("La próxima fecha para recordar");
    expect(card.textContent).toContain("El siguiente día con una fecha de Tolkien o su legado es 3 de enero de 2002");
    expect(card.textContent).toContain("Natalicio de J. R. R. Tolkien");
    expect(card.textContent).not.toContain("El mundo brinda por el Profesor");
    expect(card.querySelectorAll(".home-event-summary")).toHaveLength(1);
});

it("includes the toast at its first eligible year after a December 31 rollover", () => {
    const card = renderLegacyCard(fullYearDate(2002, 11, 31));

    expect(card.querySelector("h2")?.textContent).toBe("La próxima fecha para recordar");
    expect(card.textContent).toContain("El siguiente día con una fecha de Tolkien o su legado es 3 de enero de 2003");
    expect(card.textContent).toContain("Natalicio de J. R. R. Tolkien");
    expect(card.textContent).toContain("El mundo brinda por el Profesor");
    expect(card.querySelectorAll(".home-event-summary")).toHaveLength(2);
});

it("shows the next available date after leap day", () => {
    const card = renderLegacyCard(fullYearDate(2028, 1, 29));

    expect(card.querySelector("h2")?.textContent).toBe("La próxima fecha para recordar");
    expect(card.textContent).toContain("El siguiente día con una fecha de Tolkien o su legado es 25 de marzo de 2028");
    expect(card.textContent).toContain("Tolkien Reading Day");
    expect(card.querySelectorAll(".home-event-summary")).toHaveLength(1);
});

it("keeps the civil legacy card independent of calendar synchronization changes", () => {
    const date = fullYearDate(2026, 11, 31);
    const baseProps = sharedProps(date);
    act(() => root.render(<HomePage {...baseProps}/>));
    const before = host.querySelector<HTMLElement>(".community-panel")?.textContent;

    act(() => root.render(<HomePage {...baseProps} options={setShireScheme(baseProps.options, 3)}/>));
    const after = host.querySelector<HTMLElement>(".community-panel")?.textContent;

    expect(after).toBe(before);
    expect(after).toContain("El mundo brinda por el Profesor");
});

it("chooses the card's civil date from local Date parts, not its UTC date", () => {
    const instant = new Date("2003-01-03T01:00:00.000Z");
    const card = renderLegacyCard(instant);
    const localDay = [instant.getFullYear(), instant.getMonth(), instant.getDate()];
    const utcDay = [instant.getUTCFullYear(), instant.getUTCMonth(), instant.getUTCDate()];

    if (localDay[2] !== utcDay[2] || localDay[1] !== utcDay[1] || localDay[0] !== utcDay[0]) {
        expect(card.querySelector("h2")?.textContent).toBe("La próxima fecha para recordar");
        expect(card.textContent).toContain("El siguiente día con una fecha de Tolkien o su legado es 3 de enero de 2003");
    } else {
        expect(card.querySelector("h2")?.textContent).toBe("Una fecha para recordar");
    }
    expect(card.textContent).toContain("Natalicio de J. R. R. Tolkien");
    expect(card.textContent).toContain("El mundo brinda por el Profesor");
});

it("labels modern dates as Gregorian years and community commemorations", () => {
    act(() => root.render(<EphemeridesPage {...sharedProps(fullYearDate(2028, 0, 1))} onOpenGuide={jest.fn()}/>));

    expect(host.textContent).toContain("Año gregoriano");
    expect(host.textContent).toContain("Conmemoración de la comunidad");
    expect(host.textContent).not.toContain("Año civil");
    expect(host.textContent).not.toContain("Conmemoración civil");
});
