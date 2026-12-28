/** @jest-environment jsdom */
import React from "react";
import { act } from "react-dom/test-utils";
import { createRoot, Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { dayLabel, defaults, getCalendar, selectedDay, setRivendellScheme } from "../calendar";
import { DayStartExperience, dayStartPlaces, narrativeDateForSystem } from "../DayStartExperience";
import { civilDateAt, SolarEvents, solarEventsForCivilDate } from "../solarTime";
import { civilDateFromParts } from "../today";

let host: HTMLDivElement;
let root: Root;
let oldActEnvironment: unknown;

beforeEach(() => {
    localStorage.clear();
    oldActEnvironment = (globalThis as any).IS_REACT_ACT_ENVIRONMENT;
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
});

afterEach(() => {
    act(() => root.unmount());
    host.remove();
    jest.useRealTimers();
    localStorage.clear();
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: oldActEnvironment });
});

function clickButton(label: string) {
    const button = Array.from(host.querySelectorAll("button")).find((item) => item.textContent?.includes(label));
    if (!button) throw new Error(`No se encontró el botón ${label}`);
    act(() => button.click());
}

function chooseBuenosAires() {
    clickButton("Elegir otra ciudad");
    const select = host.querySelector<HTMLSelectElement>("#day-start-city-select");
    if (!select) throw new Error("No se encontró el selector de ciudad");
    act(() => {
        Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value")?.set?.call(select, "buenos-aires");
        select.dispatchEvent(new Event("change", { bubbles: true }));
    });
    clickButton("Confirmar ciudad");
}

describe("experiencia opcional de comienzo del día", () => {
    it("a las 22:00 de Buenos Aires ya cuenta el día siguiente en Rivendel y no en la Comarca", () => {
        const now = new Date("2026-03-19T01:00:00.000Z"); // 22:00 del 18 de marzo en Buenos Aires.
        act(() => root.render(<DayStartExperience today={{ year: 2026, month: 2, day: 18 }} manual={false} options={defaults()} names="appendixD" nowProvider={() => now} />));
        clickButton("Explorar el comienzo del día");
        chooseBuenosAires();

        const shire = host.querySelector('[data-system="shire"] .day-start-narrative-date')?.textContent || "";
        const rivendell = host.querySelector('[data-system="rivendell"] .day-start-narrative-date')?.textContent || "";
        const gondor = host.querySelector('[data-system="stewards"] .day-start-narrative-date')?.textContent || "";
        expect(host.querySelectorAll(".day-start-card")).toHaveLength(5);
        expect(host.textContent).toContain("Hora en esa zona: 18 de marzo de 2026 · 22:00");
        expect(host.textContent).toContain("Referencia del Apéndice D");
        expect(host.textContent).toContain("Aún no llega la próxima medianoche");
        expect(shire).toContain("fecha civil aplicada a este día narrativo: 18 de marzo de 2026");
        expect(gondor).toContain("fecha civil aplicada a este día narrativo: 18 de marzo de 2026");
        expect(rivendell).toContain("fecha civil aplicada a este día narrativo: 19 de marzo de 2026");
        expect(host.querySelector('[data-system="rivendell"] .day-start-status')?.textContent).toContain("La puesta del Sol ya abrió el día narrativo siguiente");
        expect(host.querySelector('[data-system="shire"] .day-start-status')?.textContent).toContain("medianoche");
    });

    it("aplica los límites exactos de salida y puesta del Sol sin mover la fecha de la Comarca", () => {
        const date = { year: 2026, month: 2, day: 18 };
        const sunrise = new Date("2026-03-18T10:00:00.000Z");
        const sunset = new Date("2026-03-18T22:00:00.000Z");
        const events: SolarEvents = { sunrise, sunset, condition: "normal" };
        const beforeSunrise = new Date(sunrise.getTime() - 1);
        const afterSunrise = new Date(sunrise.getTime() + 1);
        const beforeSunset = new Date(sunset.getTime() - 1);
        const afterSunset = new Date(sunset.getTime() + 1);

        expect(narrativeDateForSystem("shire", date, afterSunset, events)).toEqual(date);
        expect(narrativeDateForSystem("stewards", date, beforeSunrise, events)).toEqual({ year: 2026, month: 2, day: 17 });
        expect(narrativeDateForSystem("stewards", date, sunrise, events)).toEqual(date);
        expect(narrativeDateForSystem("stewards", date, afterSunrise, events)).toEqual(date);
        expect(narrativeDateForSystem("rivendell", date, beforeSunset, events)).toEqual(date);
        expect(narrativeDateForSystem("rivendell", date, sunset, events)).toEqual({ year: 2026, month: 2, day: 19 });
        expect(narrativeDateForSystem("rivendell", date, afterSunset, events)).toEqual({ year: 2026, month: 2, day: 19 });
    });

    it("actualiza por sí sola la fecha de Rivendel al cruzar la puesta del Sol", () => {
        const place = dayStartPlaces.find((entry) => entry.id === "buenos-aires")!;
        const date = { year: 2026, month: 2, day: 18 };
        const sunset = solarEventsForCivilDate(date, place.latitude, place.longitude, place.timeZone).sunset!;
        const beforeSunset = new Date(sunset.getTime() - 10_000);
        jest.useFakeTimers({ now: beforeSunset });
        act(() => root.render(<DayStartExperience today={date} manual={false} options={defaults()} names="appendixD" />));
        clickButton("Explorar el comienzo del día");
        chooseBuenosAires();

        expect(host.querySelector('[data-system="rivendell"] .day-start-narrative-date')?.textContent)
            .toContain("fecha civil aplicada a este día narrativo: 18 de marzo de 2026");
        act(() => { jest.advanceTimersByTime(10_100); });
        expect(host.querySelector('[data-system="rivendell"] .day-start-narrative-date')?.textContent)
            .toContain("fecha civil aplicada a este día narrativo: 19 de marzo de 2026");
        expect(host.querySelector('[data-system="shire"] .day-start-narrative-date')?.textContent)
            .toContain("fecha civil aplicada a este día narrativo: 18 de marzo de 2026");
    });

    it("actualiza automáticamente la Comarca al cruzar la medianoche local del lugar elegido", () => {
        const justBeforeMidnight = new Date("2026-03-19T02:59:50.000Z"); // 23:59:50 en Buenos Aires.
        jest.useFakeTimers({ now: justBeforeMidnight });
        act(() => root.render(<DayStartExperience today={{ year: 2026, month: 2, day: 18 }} manual={false} options={defaults()} names="appendixD" />));
        clickButton("Explorar el comienzo del día");
        chooseBuenosAires();

        expect(host.querySelector('[data-system="shire"] .day-start-narrative-date')?.textContent)
            .toContain("fecha civil aplicada a este día narrativo: 18 de marzo de 2026");
        act(() => { jest.advanceTimersByTime(11_000); });
        expect(host.querySelector('[data-system="shire"] .day-start-narrative-date')?.textContent)
            .toContain("fecha civil aplicada a este día narrativo: 19 de marzo de 2026");
    });

    it("conserva fiestas y el cambio de año al pasar las fechas narrativas al motor", () => {
        const yuleDate = { year: 2025, month: 11, day: 23 };
        const events: SolarEvents = {
            sunrise: new Date("2025-12-23T13:00:00Z"),
            sunset: new Date("2025-12-23T23:00:00Z"),
            condition: "normal",
        };
        const shireDate = narrativeDateForSystem("shire", yuleDate, new Date("2025-12-23T22:00:00Z"), events)!;
        expect(dayLabel(selectedDay(getCalendar(civilDateFromParts(shireDate), "shire", defaults()), civilDateFromParts(shireDate)), "shire", "english")).toBe("2 Yule");

        const yestareOptions = setRivendellScheme(defaults(), 1);
        const yestareCivil = { year: 2026, month: 2, day: 25 };
        const yestareInstant = new Date("2026-03-25T17:00:00Z");
        const yestareEvents: SolarEvents = {
            sunrise: new Date("2026-03-25T10:00:00Z"),
            sunset: new Date("2026-03-25T20:00:00Z"),
            condition: "normal",
        };
        const beforeSunset = narrativeDateForSystem("rivendell", yestareCivil, yestareInstant, yestareEvents)!;
        const yestareDate = civilDateFromParts(beforeSunset);
        expect(selectedDay(getCalendar(yestareDate, "rivendell", yestareOptions), yestareDate).day).toBe("Yestarë");

        const yearEnd = { year: 2026, month: 11, day: 31 };
        const yearEndEvents: SolarEvents = {
            sunrise: new Date("2026-12-31T13:00:00Z"),
            sunset: new Date("2026-12-31T23:00:00Z"),
            condition: "normal",
        };
        const afterSunset = narrativeDateForSystem("rivendell", yearEnd, new Date("2026-12-31T23:00:00Z"), yearEndEvents)!;
        expect(afterSunset).toEqual({ year: 2027, month: 0, day: 1 });
    });

    it("pausa la simulación de tiempo real ante una consulta manual y ofrece volver a Hoy", () => {
        const returnToToday = jest.fn();
        act(() => root.render(<DayStartExperience today={{ year: 2026, month: 2, day: 18 }} manual options={defaults()} names="appendixD" onReturnToToday={returnToToday} />));
        clickButton("Explorar el comienzo del día");
        chooseBuenosAires();

        expect(host.textContent).toContain("Consulta manual activa");
        expect(host.textContent).toContain("está pausada mientras la consulta sea manual");
        expect(host.querySelector(".day-start-cards")).toBeNull();
        clickButton("Volver a Hoy");
        expect(returnToToday).toHaveBeenCalledTimes(1);
    });

    it("explica el permiso denegado y conserva la experiencia sin geolocalización", () => {
        const original = Object.getOwnPropertyDescriptor(navigator, "geolocation");
        Object.defineProperty(navigator, "geolocation", {
            configurable: true,
            value: {
                getCurrentPosition: (_success: PositionCallback, failure: PositionErrorCallback) => {
                    failure({ code: 1, message: "denied", PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 } as GeolocationPositionError);
                },
            },
        });
        try {
            act(() => root.render(<DayStartExperience today={{ year: 2026, month: 2, day: 18 }} manual={false} options={defaults()} names="appendixD" />));
            clickButton("Explorar el comienzo del día");
            const currentReference = host.querySelector(".day-start-place-line")?.textContent;
            clickButton("Detectar mi ciudad");
            expect(host.textContent).toContain("No se concedió permiso de ubicación");
            expect(host.querySelector(".day-start-place-line")?.textContent).toBe(currentReference);
        } finally {
            if (original) Object.defineProperty(navigator, "geolocation", original);
            else Reflect.deleteProperty(navigator, "geolocation");
        }
    });

    it("rechaza coordenadas inválidas sin ocultar las alternativas", () => {
        act(() => root.render(<DayStartExperience today={{ year: 2026, month: 2, day: 18 }} manual={false} options={defaults()} names="appendixD" />));
        clickButton("Explorar el comienzo del día");
        clickButton("Elegir otra ciudad");
        clickButton("Introducir coordenadas solo esta sesión");
        const inputs = Array.from(host.querySelectorAll<HTMLInputElement>(".day-start-coordinates input"));
        const valueSetter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
        act(() => {
            valueSetter?.call(inputs[0], "91");
            inputs[0].dispatchEvent(new Event("input", { bubbles: true }));
            valueSetter?.call(inputs[1], "-106");
            inputs[1].dispatchEvent(new Event("input", { bubbles: true }));
        });
        clickButton("Usar temporalmente");
        expect(host.querySelector('[role="alert"]')?.textContent).toContain("latitud entre −90 y 90");
        expect(host.querySelector("#day-start-city-select")).not.toBeNull();
    });

    it("reanuda Hoy con la hora vigente inmediatamente después de una consulta manual", () => {
        let now = new Date("2026-03-19T01:00:00.000Z"); // 22:00 del 18 de marzo en Buenos Aires.
        const props = { today: { year: 2026, month: 2, day: 18 }, options: defaults(), names: "appendixD" as const, nowProvider: () => now };
        act(() => root.render(<DayStartExperience {...props} manual />));
        clickButton("Explorar el comienzo del día");
        chooseBuenosAires();
        expect(host.textContent).toContain("Hora en esa zona: 18 de marzo de 2026 · 22:00");

        now = new Date("2026-03-20T01:00:00.000Z"); // 22:00 del 19 de marzo.
        act(() => root.render(<DayStartExperience {...props} manual={false} />));
        expect(host.textContent).toContain("Hora en esa zona: 19 de marzo de 2026 · 22:00");
        expect(host.textContent).not.toContain("Consulta manual activa");
    });

    it("no inventa una fecha narrativa cuando falta el evento de frontera", () => {
        const date = { year: 2026, month: 11, day: 21 };
        const polarNight: SolarEvents = { sunrise: null, sunset: null, condition: "polar-night" };
        expect(narrativeDateForSystem("shire", date, new Date("2026-12-21T12:00:00Z"), polarNight)).toEqual(date);
        expect(narrativeDateForSystem("stewards", date, new Date("2026-12-21T12:00:00Z"), polarNight)).toBeUndefined();
        expect(narrativeDateForSystem("rivendell", date, new Date("2026-12-21T12:00:00Z"), polarNight)).toBeUndefined();
    });

    it("cambia los cómputos justo en medianoche, amanecer y ocaso de cada referencia local", () => {
        const date = { year: 2026, month: 11, day: 28 };
        const nextDate = { year: 2026, month: 11, day: 29 };
        const ordinal = (parts: { year: number; month: number; day: number }) => parts.year * 10_000 + parts.month * 100 + parts.day;
        const midnightFor = (timeZone: string) => {
            let low = Date.UTC(2026, 11, 27);
            let high = Date.UTC(2026, 11, 30);
            while (high - low > 1) {
                const middle = Math.floor((low + high) / 2);
                if (ordinal(civilDateAt(new Date(middle), timeZone)) >= ordinal(nextDate)) high = middle;
                else low = middle;
            }
            return new Date(high);
        };

        for (const place of dayStartPlaces) {
            const events = solarEventsForCivilDate(date, place.latitude, place.longitude, place.timeZone);
            expect(events.condition).toBe("normal");
            expect(events.sunrise).not.toBeNull();
            expect(events.sunset).not.toBeNull();
            const midnight = midnightFor(place.timeZone);
            const beforeMidnight = new Date(midnight.getTime() - 1);
            expect(civilDateAt(beforeMidnight, place.timeZone)).toEqual(date);
            expect(civilDateAt(midnight, place.timeZone)).toEqual(nextDate);
            expect(narrativeDateForSystem("shire", civilDateAt(beforeMidnight, place.timeZone), beforeMidnight, events)).toEqual(date);
            expect(narrativeDateForSystem("shire", civilDateAt(midnight, place.timeZone), midnight, events)).toEqual(nextDate);

            const beforeSunrise = new Date(events.sunrise!.getTime() - 1);
            expect(civilDateAt(beforeSunrise, place.timeZone)).toEqual(date);
            expect(narrativeDateForSystem("stewards", date, beforeSunrise, events)).toEqual({ year: 2026, month: 11, day: 27 });
            expect(narrativeDateForSystem("stewards", date, events.sunrise!, events)).toEqual(date);

            const beforeSunset = new Date(events.sunset!.getTime() - 1);
            expect(civilDateAt(beforeSunset, place.timeZone)).toEqual(date);
            expect(narrativeDateForSystem("rivendell", date, beforeSunset, events)).toEqual(date);
            expect(narrativeDateForSystem("rivendell", date, events.sunset!, events)).toEqual(nextDate);
        }
    });
});
