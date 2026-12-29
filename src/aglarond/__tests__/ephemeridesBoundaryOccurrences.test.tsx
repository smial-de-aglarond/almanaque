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

it("labels modern dates as Gregorian years and community commemorations", () => {
    act(() => root.render(<EphemeridesPage {...sharedProps(fullYearDate(2028, 0, 1))} onOpenGuide={jest.fn()}/>));

    expect(host.textContent).toContain("Año gregoriano");
    expect(host.textContent).toContain("Conmemoración de la comunidad");
    expect(host.textContent).not.toContain("Año civil");
    expect(host.textContent).not.toContain("Conmemoración civil");
});
