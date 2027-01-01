/** @jest-environment jsdom */
import React from "react";
import { act } from "react-dom/test-utils";
import { createRoot, Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { dayLabel, defaults, getCalendar, selectedDay, setRivendellScheme } from "../calendar";
import { chroniclerAvatarState, chronicleGreetingForDevice, chronicleNarrativeForReference, DayStartExperience, dayStartPlaces, narrativeDateForSystem, sunIllustrationPosition } from "../DayStartExperience";
import { civilDateAt, SolarEvents, solarEventsForCivilDate } from "../solarTime";
import { civilDateFromParts } from "../today";
import { WorldSolarCity } from "../solarLocations";

const mockWorldCatalogRows: WorldSolarCity[] = [];
jest.mock("../solarWorldCatalog.generated", () => ({ loadWorldSolarCities: async () => mockWorldCatalogRows }));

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

async function chooseBuenosAires() {
    clickButton("Elegir otra ciudad");
    const search = host.querySelector<HTMLInputElement>("#day-start-city-search");
    if (!search) throw new Error("No se encontró la búsqueda de ciudades");
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
    act(() => {
        setter?.call(search, "Buenos Aires");
        search.dispatchEvent(new Event("input", { bubbles: true }));
    });
    // La interfaz carga el catálogo mundial únicamente al abrir este selector.
    await act(async () => {
        await import("../solarWorldCatalog.generated");
        await Promise.resolve();
        await Promise.resolve();
    });
    const select = host.querySelector<HTMLSelectElement>("#day-start-city-select");
    if (!select) throw new Error("No se encontró el selector de ciudad");
    act(() => {
        Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value")?.set?.call(select, "buenos-aires");
        select.dispatchEvent(new Event("change", { bubbles: true }));
    });
    clickButton("Confirmar ciudad");
}

function detailForSystem(label: string): string {
    return Array.from(host.querySelectorAll<HTMLElement>(".day-start-five-detail"))
        .find((item) => item.querySelector("h3")?.textContent?.trim() === label)?.textContent || "";
}

function referenceClockText(): string {
    const cell = Array.from(host.querySelectorAll<HTMLElement>(".day-start-sky-clock-cell"))
        .find((item) => item.querySelector("span")?.textContent?.includes("Referencia solar"));
    return cell?.querySelector("strong")?.textContent || "";
}

describe("voz editorial del cronista de las cavernas", () => {
    const buenosAires = dayStartPlaces.find((entry) => entry.id === "buenos-aires")!;
    const sunrise = new Date("2027-01-03T12:00:00.000Z");
    const sunset = new Date("2027-01-03T23:00:00.000Z");
    const events: SolarEvents = { sunrise, sunset, condition: "normal" };
    const nextDayEvents: SolarEvents = {
        sunrise: new Date("2027-01-04T12:00:00.000Z"),
        sunset: new Date("2027-01-04T23:00:00.000Z"),
        condition: "normal",
    };

    it("usa el saludo de la referencia solar y mantiene la voz editorial separada de los relojes", async () => {
        const sameInstant = new Date("2027-01-04T01:00:00.000Z"); // 18:00 en Ciudad Juárez y 22:00 en Buenos Aires.
        expect(chronicleGreetingForDevice(sameInstant, "America/Ciudad_Juarez")).toBe("¡Buenas tardes, viajero!");
        expect(chronicleGreetingForDevice(sameInstant, buenosAires.timeZone, events)).toBe("¡Buenas noches, viajero!");
        expect(chronicleNarrativeForReference(sameInstant, buenosAires, events))
            .toBe("En Rivendel ya ha comenzado un nuevo día, mientras los hobbits descansan y Gondor aguarda el amanecer.");

        act(() => root.render(<DayStartExperience
            today={{ year: 2027, month: 0, day: 3 }}
            manual={false}
            options={defaults()}
            names="appendixD"
            nowProvider={() => sameInstant}
            timeZoneProvider={() => "America/Ciudad_Juarez"}
        />));
        await chooseBuenosAires();
        expect(host.querySelector(".day-start-chronicle-greeting")?.textContent).toBe("¡Buenas noches, viajero! Desde las profundidades de Aglarond te doy la bienvenida.");
        expect(host.querySelector(".day-start-chronicle-narrative")?.textContent).toBe(chronicleNarrativeForReference(sameInstant, buenosAires, solarEventsForCivilDate({ year: 2027, month: 0, day: 3 }, buenosAires.latitude, buenosAires.longitude, buenosAires.timeZone)));
        expect(host.querySelector(".day-start-chronicle-narrative")?.textContent).not.toContain("Buenos Aires");
        expect(host.querySelector(".day-start-chronicle-message")?.getAttribute("aria-live")).toBeNull();
        expect(host.querySelector(".day-start-sky-clock-panel")).not.toBeNull();
        expect(host.querySelectorAll(".solar-cycle-event")).toHaveLength(4);
        expect(host.querySelector(".solar-cycle-now-label")?.textContent).toContain("Ahora · 22:00");
        expect(host.querySelector(".day-start-sky .day-start-sky-clock-panel")).not.toBeNull();
        expect(host.querySelector(".day-start-sky .day-start-sky-solar-times")).toBeNull();
    });

    it("consolida los relojes si coinciden hora y fecha aunque los identificadores IANA difieran", async () => {
        const sameInstant = new Date("2027-01-04T01:00:00.000Z");
        act(() => root.render(<DayStartExperience
            today={{ year: 2027, month: 0, day: 3 }}
            manual={false}
            options={defaults()}
            names="appendixD"
            nowProvider={() => sameInstant}
            timeZoneProvider={() => "America/Buenos_Aires"}
        />));
        await chooseBuenosAires();
        const clockPanel = host.querySelector(".day-start-sky-clock-panel");
        expect(clockPanel?.classList.contains("is-shared")).toBe(true);
        expect(clockPanel?.querySelectorAll(".day-start-sky-clock-cell")).toHaveLength(1);
        expect(clockPanel?.textContent).toContain("America/Buenos_Aires");
        expect(clockPanel?.textContent).toContain("America/Argentina/Buenos_Aires");
    });

    it("muestra una sola hora compacta si el dispositivo y la referencia comparten zona", async () => {
        const sameInstant = new Date("2027-01-04T01:00:00.000Z");
        act(() => root.render(<DayStartExperience
            today={{ year: 2027, month: 0, day: 3 }}
            manual={false}
            options={defaults()}
            names="appendixD"
            nowProvider={() => sameInstant}
            timeZoneProvider={() => buenosAires.timeZone}
        />));
        await chooseBuenosAires();
        const clockPanel = host.querySelector(".day-start-sky-clock-panel");
        expect(clockPanel?.classList.contains("is-shared")).toBe(true);
        expect(clockPanel?.querySelectorAll(".day-start-sky-clock-cell")).toHaveLength(1);
        expect(clockPanel?.textContent).toContain("Referencia solar · Buenos Aires");
        expect(clockPanel?.textContent).toContain("22:00");
        expect(clockPanel?.textContent).not.toContain("3 de enero de 2027");
    });

    it("resuelve el alias IANA de Buenos Aires y no deja la referencia vacía", () => {
        act(() => root.render(<DayStartExperience
            today={{ year: 2027, month: 0, day: 3 }}
            manual={false}
            options={defaults()}
            names="appendixD"
            nowProvider={() => new Date("2027-01-04T01:00:00.000Z")}
            timeZoneProvider={() => "America/Buenos_Aires"}
        />));
        expect(host.querySelector(".day-start-sky-clock-panel")?.textContent).toContain("Referencia solar · Buenos Aires, Argentina");
        expect(host.querySelector(".solar-cycle")).not.toBeNull();
    });

    it("añade las fechas solo cuando dispositivo y referencia están en días civiles distintos", async () => {
        const sameInstant = new Date("2027-01-04T03:30:00.000Z"); // 20:30 en Juárez y 00:30 del día 4 en Buenos Aires.
        act(() => root.render(<DayStartExperience
            today={{ year: 2027, month: 0, day: 3 }}
            manual={false}
            options={defaults()}
            names="appendixD"
            nowProvider={() => sameInstant}
            timeZoneProvider={() => "America/Ciudad_Juarez"}
        />));
        await chooseBuenosAires();
        const panelText = host.querySelector(".day-start-sky-clock-panel")?.textContent || "";
        expect(panelText).toContain("20:30 · 3 de enero de 2027");
        expect(panelText).toContain("Referencia solar · Buenos Aires, Argentina");
        expect(panelText).toContain("00:30 · 4 de enero de 2027");
    });

    it("selecciona literalmente las frases antes y después de cada transición", () => {
        const beforeSunrise = new Date("2027-01-03T11:00:00.000Z");
        const justAfterSunrise = new Date(sunrise.getTime() + 30 * 60_000);
        const daytime = new Date(sunrise.getTime() + 4 * 60 * 60_000);
        const approachingSunset = new Date(sunset.getTime() - 30 * 60_000);
        const nearSunset = new Date(sunset.getTime() + 30 * 60_000);
        const afterSunset = new Date("2027-01-04T01:00:00.000Z");
        const beforeMidnight = new Date("2027-01-04T02:45:00.000Z"); // 23:45 en Buenos Aires; la medianoche aún no llega.
        const aroundMidnightAfter = new Date("2027-01-04T03:15:00.000Z"); // 00:15 en Buenos Aires.
        const earlyMorning = new Date("2027-01-04T04:00:00.000Z"); // 01:00 en Buenos Aires.

        expect(chronicleNarrativeForReference(beforeSunrise, buenosAires, events))
            .toBe("Mientras la Comarca duerme, ya ha comenzado un nuevo día para los hobbits. Gondor aún espera los primeros rayos del Sol.");
        expect(chronicleNarrativeForReference(justAfterSunrise, buenosAires, events))
            .toBe("Los primeros rayos del Sol iluminan las montañas y, en Gondor, comienza una nueva jornada.");
        expect(chronicleNarrativeForReference(daytime, buenosAires, events))
            .toBe("El Sol ilumina los caminos de la Tierra Media. Hobbits, elfos y hombres llevan la cuenta de sus días de distintas maneras.");
        expect(chronicleNarrativeForReference(approachingSunset, buenosAires, events))
            .toBe("El Sol comienza a despedirse tras las montañas. Los elfos de Rivendel se preparan para recibir un nuevo día.");
        expect(chronicleNarrativeForReference(nearSunset, buenosAires, events))
            .toBe("El Sol se despide tras las montañas. Los elfos de Rivendel reciben un nuevo día, mientras los hobbits se preparan para descansar.");
        expect(chronicleNarrativeForReference(afterSunset, buenosAires, events))
            .toBe("En Rivendel ya ha comenzado un nuevo día, mientras los hobbits descansan y Gondor aguarda el amanecer.");
        expect(chronicleNarrativeForReference(beforeMidnight, buenosAires, events))
            .toBe("En Rivendel ya ha comenzado un nuevo día, mientras los hobbits descansan y Gondor aguarda el amanecer.");
        expect(chronicleNarrativeForReference(aroundMidnightAfter, buenosAires, nextDayEvents))
            .toBe("La medianoche ha llegado en la Comarca. Los hobbits cuentan un nuevo día, aunque Gondor todavía aguarda los primeros rayos del Sol.");
        expect(chronicleNarrativeForReference(earlyMorning, buenosAires, nextDayEvents))
            .toBe("Mientras la Comarca duerme, ya ha comenzado un nuevo día para los hobbits. Gondor aún espera los primeros rayos del Sol.");
        expect(chronicleNarrativeForReference(new Date(sunset.getTime() - 60 * 60_000), buenosAires, events))
            .toBe("El Sol comienza a despedirse tras las montañas. Los elfos de Rivendel se preparan para recibir un nuevo día.");
        expect(chronicleNarrativeForReference(new Date(sunset.getTime() - 1), buenosAires, events))
            .toBe("El Sol comienza a despedirse tras las montañas. Los elfos de Rivendel se preparan para recibir un nuevo día.");
        expect(chronicleNarrativeForReference(sunset, buenosAires, events))
            .toBe("El Sol se despide tras las montañas. Los elfos de Rivendel reciben un nuevo día, mientras los hobbits se preparan para descansar.");
        expect(chronicleNarrativeForReference(new Date(sunrise.getTime() - 1), buenosAires, events))
            .toContain("Gondor aún espera los primeros rayos del Sol.");
        expect(chronicleNarrativeForReference(sunrise, buenosAires, events))
            .toBe("Los primeros rayos del Sol iluminan las montañas y, en Gondor, comienza una nueva jornada.");
        expect(chronicleNarrativeForReference(new Date("2027-01-04T02:59:59.999Z"), buenosAires, events))
            .toBe("En Rivendel ya ha comenzado un nuevo día, mientras los hobbits descansan y Gondor aguarda el amanecer.");
        expect(chronicleNarrativeForReference(new Date("2027-01-04T03:00:00.000Z"), buenosAires, nextDayEvents))
            .toBe("La medianoche ha llegado en la Comarca. Los hobbits cuentan un nuevo día, aunque Gondor todavía aguarda los primeros rayos del Sol.");
    });

    it("alinea el saludo con el estado solar, no con una hora fija del dispositivo", () => {
        const beforeSunrise = new Date(sunrise.getTime() - 30 * 60_000);
        const afterSunrise = new Date(sunrise.getTime() + 30 * 60_000);
        const beforeSunset = new Date(sunset.getTime() - 30 * 60_000);
        const afterSunset = new Date(sunset.getTime() + 30 * 60_000);
        const laterNight = new Date(sunset.getTime() + 61 * 60_000);
        expect(chronicleGreetingForDevice(beforeSunrise, buenosAires.timeZone, events)).toBe("¡Buenos días, viajero!");
        expect(chronicleGreetingForDevice(afterSunrise, buenosAires.timeZone, events)).toBe("¡Buenos días, viajero!");
        expect(chronicleGreetingForDevice(beforeSunset, buenosAires.timeZone, events)).toBe("¡Buenas tardes, viajero!");
        expect(chronicleGreetingForDevice(afterSunset, buenosAires.timeZone, events)).toBe("¡Buenas tardes, viajero!");
        expect(chronicleGreetingForDevice(laterNight, buenosAires.timeZone, events)).toBe("¡Buenas noches, viajero!");
        expect(chronicleGreetingForDevice(new Date("2027-01-03T13:00:00.000Z"), buenosAires.timeZone, { sunrise: null, sunset: null, condition: "polar-night" }))
            .toBe("¡Buenos días, viajero!");
        const summerLateSunset: SolarEvents = {
            sunrise: new Date("2027-01-03T10:00:00.000Z"),
            sunset: new Date("2027-01-04T00:30:00.000Z"),
            condition: "normal",
        };
        // 19:00 in Buenos Aires is still daytime in this summer example.
        expect(chronicleGreetingForDevice(new Date("2027-01-03T22:00:00.000Z"), buenosAires.timeZone, summerLateSunset))
            .toBe("¡Buenas tardes, viajero!");
    });

    it("coloca el Sol en un arco ilustrativo: horizonte, altura diurna y horizonte", () => {
        const solar: SolarEvents = {
            sunrise: new Date("2027-01-03T12:00:00.000Z"),
            sunset: new Date("2027-01-03T23:00:00.000Z"),
            condition: "normal",
        };
        const dawn = sunIllustrationPosition(new Date("2027-01-03T12:00:00.000Z"), solar, "dawn");
        const midday = sunIllustrationPosition(new Date("2027-01-03T17:30:00.000Z"), solar, "day");
        const dusk = sunIllustrationPosition(new Date("2027-01-03T23:00:00.000Z"), solar, "dusk");
        expect(dawn?.x).toBeLessThan(midday?.x || 0);
        expect(dusk?.x).toBeGreaterThan(midday?.x || 0);
        expect(midday?.y).toBeLessThan(dawn?.y || 0);
        expect(sunIllustrationPosition(new Date("2027-01-04T02:00:00.000Z"), solar, "night")).toBeUndefined();
        expect(sunIllustrationPosition(new Date("2027-01-04T02:00:00.000Z"), solar, "no-sun")).toBeUndefined();
    });

    it("usa una frase neutral si falta la referencia o no hay transiciones solares calculables", () => {
        const polarNight: SolarEvents = { sunrise: null, sunset: null, condition: "polar-night" };
        const narrative = chronicleNarrativeForReference(new Date("2027-01-03T12:00:00.000Z"), buenosAires, polarNight);
        expect(narrative).toBe("Hoy el cielo guarda silencio; esta jornada no ofrece un cambio solar que podamos contar.");
        expect(chronicleNarrativeForReference(new Date(), null, undefined)).toBe(narrative);
    });

    it("no expone controles locales de prueba en la experiencia normal", () => {
        act(() => root.render(<DayStartExperience
            today={{ year: 2027, month: 5, day: 21 }}
            manual={false}
            options={defaults()}
            names="appendixD"
            nowProvider={() => new Date("2027-06-21T16:00:00.000Z")}
            timeZoneProvider={() => "America/Denver"}
        />));
        expect(host.querySelector(".day-start-review-tools")).toBeNull();
        expect(host.querySelector(".day-start-review-scenario")).toBeNull();
        expect(host.textContent).not.toContain("Una noche, dos relojes");
        expect(host.querySelector(".day-start-sky")?.getAttribute("data-sky-state")).toBe("day");
    });
});

describe("animación del Cronista", () => {
    it("selecciona madrugada, día y noche solo en las transiciones solares calculadas", () => {
        const sunrise = new Date("2027-06-21T11:00:00.000Z");
        const sunset = new Date("2027-06-22T03:00:00.000Z");
        const events: SolarEvents = { sunrise, sunset, condition: "normal" };
        expect(chroniclerAvatarState(events, new Date(sunrise.getTime() - 1))).toBe("madrugada");
        expect(chroniclerAvatarState(events, sunrise)).toBe("day");
        expect(chroniclerAvatarState(events, sunset)).toBe("night");
        expect(chroniclerAvatarState({ sunrise: null, sunset: null, condition: "polar-day" }, new Date())).toBeUndefined();
        expect(chroniclerAvatarState({ sunrise: null, sunset: null, condition: "polar-night" }, new Date())).toBeUndefined();
    });

    it("activa el saludo al entrar, lo detiene a los 3.6 s, repite a los 30 s y cancela temporizadores al salir", () => {
        jest.useFakeTimers();
        jest.setSystemTime(new Date("2027-06-21T16:00:00.000Z"));
        const previousObserver = globalThis.IntersectionObserver;
        const observers: Array<{ trigger: (visible: boolean) => void }> = [];
        class ControlledObserver {
            private target: Element | null = null;
            constructor(private callback: IntersectionObserverCallback) {}
            observe(target: Element) { this.target = target; observers.push(this); }
            disconnect() {}
            trigger(visible: boolean) {
                if (!this.target) return;
                this.callback([{
                    target: this.target,
                    isIntersecting: visible,
                    intersectionRatio: visible ? 1 : 0,
                } as unknown as IntersectionObserverEntry], this as unknown as IntersectionObserver);
            }
        }
        Object.defineProperty(globalThis, "IntersectionObserver", {
            configurable: true,
            value: ControlledObserver as unknown as typeof IntersectionObserver,
        });
        const originalVisibility = Object.getOwnPropertyDescriptor(document, "visibilityState");
        const setVisibility = (visibility: "visible" | "hidden") => {
            Object.defineProperty(document, "visibilityState", { configurable: true, value: visibility });
            act(() => document.dispatchEvent(new Event("visibilitychange")));
        };
        const motion = () => host.querySelector(".day-start-chronicle-avatar")?.getAttribute("data-motion");
        const cycle = () => Number(host.querySelector(".day-start-chronicle-avatar")?.getAttribute("data-greeting-cycle"));
        const markGreetingLoaded = () => {
            const image = host.querySelector<HTMLImageElement>('[data-avatar-layer="animated"]');
            if (image) act(() => image.dispatchEvent(new Event("load")));
        };
        try {
            act(() => root.render(<DayStartExperience
                today={{ year: 2027, month: 5, day: 21 }}
                manual={false}
                options={defaults()}
                names="appendixD"
                nowProvider={() => new Date("2027-06-21T16:00:00.000Z")}
                timeZoneProvider={() => "America/Denver"}
            />));
            expect(motion()).toBe("static");
            const observer = observers[observers.length - 1] as ControlledObserver | undefined;
            if (!observer) throw new Error("No se creó el observador de visibilidad");
            act(() => observer.trigger(true));
            expect(motion()).toBe("animated");
            expect(cycle()).toBe(1);
            markGreetingLoaded();
            act(() => jest.advanceTimersByTime(3_600));
            expect(motion()).toBe("static");
            act(() => jest.advanceTimersByTime(26_399));
            expect(cycle()).toBe(1);
            act(() => jest.advanceTimersByTime(1));
            expect(motion()).toBe("animated");
            expect(cycle()).toBe(2);
            markGreetingLoaded();
            act(() => observer.trigger(false));
            expect(motion()).toBe("static");
            act(() => jest.advanceTimersByTime(90_000));
            expect(cycle()).toBe(2);
            act(() => observer.trigger(true));
            expect(motion()).toBe("animated");
            expect(cycle()).toBe(3);
            markGreetingLoaded();
            setVisibility("hidden");
            expect(motion()).toBe("static");
            act(() => jest.advanceTimersByTime(90_000));
            expect(cycle()).toBe(3);
            setVisibility("visible");
            expect(motion()).toBe("animated");
            expect(cycle()).toBe(4);
            markGreetingLoaded();
        } finally {
            if (originalVisibility) Object.defineProperty(document, "visibilityState", originalVisibility);
            else delete (document as any).visibilityState;
            if (previousObserver) Object.defineProperty(globalThis, "IntersectionObserver", { configurable: true, value: previousObserver });
            else delete (globalThis as any).IntersectionObserver;
        }
    });

    it("mantiene el fotograma estático bajo el WebP mientras se decodifica y repite el saludo sin un hueco blanco", async () => {
        jest.useFakeTimers();
        jest.setSystemTime(new Date("2027-06-21T16:00:00.000Z"));
        const previousObserver = globalThis.IntersectionObserver;
        const previousDecode = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, "decode");
        const observers: Array<{ trigger: (visible: boolean) => void }> = [];
        let resolveDecode: (() => void) | undefined;
        const decodePromise = new Promise<void>((resolve) => { resolveDecode = resolve; });
        class ControlledObserver {
            private target: Element | null = null;
            constructor(private callback: IntersectionObserverCallback) {}
            observe(target: Element) { this.target = target; observers.push(this); }
            disconnect() {}
            trigger(visible: boolean) {
                if (!this.target) return;
                this.callback([{
                    target: this.target,
                    isIntersecting: visible,
                    intersectionRatio: visible ? 1 : 0,
                } as unknown as IntersectionObserverEntry], this as unknown as IntersectionObserver);
            }
        }
        Object.defineProperty(globalThis, "IntersectionObserver", {
            configurable: true,
            value: ControlledObserver as unknown as typeof IntersectionObserver,
        });
        // jsdom does not decode files; hold the decode promise to prove the static frame remains visible.
        Object.defineProperty(HTMLImageElement.prototype, "decode", { configurable: true, value: () => decodePromise });
        const images = () => Array.from(host.querySelectorAll<HTMLImageElement>(".day-start-chronicle-avatar img"));
        try {
            act(() => root.render(<DayStartExperience
                today={{ year: 2027, month: 5, day: 21 }}
                manual={false}
                options={defaults()}
                names="appendixD"
                nowProvider={() => new Date("2027-06-21T16:00:00.000Z")}
                timeZoneProvider={() => "America/Denver"}
            />));
            const observer = observers[observers.length - 1] as ControlledObserver | undefined;
            if (!observer) throw new Error("No se creó el observador de visibilidad");
            act(() => observer.trigger(true));

            expect(images().map((image) => image.getAttribute("data-avatar-layer"))).toEqual(["static", "animated"]);
            expect(images()[1].classList.contains("is-decoded")).toBe(false);
            act(() => images()[1].dispatchEvent(new Event("load")));
            expect(images()[0].getAttribute("data-avatar-layer")).toBe("static");
            expect(images()[1].classList.contains("is-decoded")).toBe(false);
            await act(async () => {
                resolveDecode?.();
                await decodePromise;
            });
            expect(images()[1].classList.contains("is-decoded")).toBe(true);

            act(() => jest.advanceTimersByTime(3_600));
            expect(images().map((image) => image.getAttribute("data-avatar-layer"))).toEqual(["static"]);
            act(() => jest.advanceTimersByTime(26_400));
            expect(host.querySelector(".day-start-chronicle-avatar")?.getAttribute("data-greeting-cycle")).toBe("2");
            expect(images().map((image) => image.getAttribute("data-avatar-layer"))).toEqual(["static", "animated"]);
            expect(images()[1].classList.contains("is-decoded")).toBe(false);
        } finally {
            if (previousDecode) Object.defineProperty(HTMLImageElement.prototype, "decode", previousDecode);
            else delete (HTMLImageElement.prototype as any).decode;
            if (previousObserver) Object.defineProperty(globalThis, "IntersectionObserver", { configurable: true, value: previousObserver });
            else delete (globalThis as any).IntersectionObserver;
        }
    });

    it("cambia a madrugada en la medianoche de referencia aunque el dispositivo conserve la fecha anterior", async () => {
        let now = new Date("2027-01-04T02:59:59.000Z");
        const previousObserver = globalThis.IntersectionObserver;
        const observers: Array<{ trigger: (visible: boolean) => void }> = [];
        class ControlledObserver {
            private target: Element | null = null;
            constructor(private callback: IntersectionObserverCallback) {}
            observe(target: Element) { this.target = target; observers.push(this); }
            disconnect() {}
            trigger(visible: boolean) {
                if (!this.target) return;
                this.callback([{
                    target: this.target,
                    isIntersecting: visible,
                    intersectionRatio: visible ? 1 : 0,
                } as unknown as IntersectionObserverEntry], this as unknown as IntersectionObserver);
            }
        }
        Object.defineProperty(globalThis, "IntersectionObserver", {
            configurable: true,
            value: ControlledObserver as unknown as typeof IntersectionObserver,
        });
        try {
            act(() => root.render(<DayStartExperience
                today={{ year: 2027, month: 0, day: 3 }}
                manual={false}
                options={defaults()}
                names="appendixD"
                nowProvider={() => new Date(now)}
                timeZoneProvider={() => "America/Ciudad_Juarez"}
            />));
            await chooseBuenosAires();
            const observer = observers[observers.length - 1] as ControlledObserver | undefined;
            if (!observer) throw new Error("No se creó el observador de visibilidad");
            act(() => observer.trigger(true));
            expect(host.querySelector(".day-start-chronicle-avatar")?.getAttribute("data-avatar-state")).toBe("night");
            now = new Date("2027-01-04T03:00:00.000Z");
            act(() => window.dispatchEvent(new Event("focus")));
            expect(host.querySelector(".day-start-chronicle-avatar")?.getAttribute("data-avatar-state")).toBe("madrugada");
            const deviceCell = Array.from(host.querySelectorAll<HTMLElement>(".day-start-sky-clock-cell"))
                .find((cell) => cell.textContent?.includes("Hora del dispositivo"));
            expect(deviceCell?.textContent).toContain("3 de enero de 2027");
            expect(referenceClockText()).toContain("00:00");
            expect(referenceClockText()).toContain("4 de enero de 2027");
        } finally {
            if (previousObserver) Object.defineProperty(globalThis, "IntersectionObserver", { configurable: true, value: previousObserver });
            else delete (globalThis as any).IntersectionObserver;
        }
    });

    it("mantiene el bucle dormido mientras está visible y lo detiene al ocultar la ventana al cielo", () => {
        jest.useFakeTimers({ now: new Date("2027-06-21T10:00:00.000Z") });
        const previousObserver = globalThis.IntersectionObserver;
        const observers: Array<{ trigger: (visible: boolean) => void }> = [];
        class ControlledObserver {
            private target: Element | null = null;
            constructor(private callback: IntersectionObserverCallback) {}
            observe(target: Element) { this.target = target; observers.push(this); }
            disconnect() {}
            trigger(visible: boolean) {
                if (!this.target) return;
                this.callback([{
                    target: this.target,
                    isIntersecting: visible,
                    intersectionRatio: visible ? 1 : 0,
                } as unknown as IntersectionObserverEntry], this as unknown as IntersectionObserver);
            }
        }
        Object.defineProperty(globalThis, "IntersectionObserver", {
            configurable: true,
            value: ControlledObserver as unknown as typeof IntersectionObserver,
        });
        try {
            act(() => root.render(<DayStartExperience
                today={{ year: 2027, month: 5, day: 21 }}
                manual={false}
                options={defaults()}
                names="appendixD"
                nowProvider={() => new Date("2027-06-21T10:00:00.000Z")}
                timeZoneProvider={() => "America/Denver"}
            />));
            const observer = observers[observers.length - 1] as ControlledObserver | undefined;
            if (!observer) throw new Error("No se creó el observador de visibilidad");
            act(() => observer.trigger(true));
            expect(host.querySelector(".day-start-chronicle-avatar")?.getAttribute("data-avatar-state")).toBe("madrugada");
            expect(host.querySelector(".day-start-chronicle-avatar")?.getAttribute("data-motion")).toBe("animated");
            const firstAnimation = host.querySelector<HTMLImageElement>('[data-avatar-layer="animated"]');
            if (!firstAnimation) throw new Error("No se montó el bucle animado de madrugada");
            const firstAnimationKey = firstAnimation.getAttribute("data-animation-key");
            expect(firstAnimationKey).toContain("madrugada-loop");
            expect(host.querySelector('[data-avatar-layer="static"]')).not.toBeNull();
            const cycle = host.querySelector(".day-start-chronicle-avatar")?.getAttribute("data-greeting-cycle");
            act(() => jest.advanceTimersByTime(90_000));
            expect(host.querySelector(".day-start-chronicle-avatar")?.getAttribute("data-motion")).toBe("animated");
            expect(host.querySelector(".day-start-chronicle-avatar")?.getAttribute("data-greeting-cycle")).toBe(cycle);
            clickButton("Ocultar ventana al cielo");
            expect(host.querySelector(".day-start-chronicle-avatar")).toBeNull();
            const toggle = Array.from(host.querySelectorAll("button")).find((button) => button.textContent?.includes("Explorar el comienzo del día"));
            expect(toggle?.getAttribute("aria-expanded")).toBe("false");
            expect(toggle?.hasAttribute("aria-controls")).toBe(false);
            expect(host.textContent).toContain("Explorar el comienzo del día");
            act(() => jest.advanceTimersByTime(90_000));
            expect(host.querySelector(".day-start-chronicle-avatar")).toBeNull();
            clickButton("Explorar el comienzo del día");
            const reopenedObserver = observers[observers.length - 1] as ControlledObserver | undefined;
            if (!reopenedObserver) throw new Error("No se creó un nuevo observador al volver a abrir la ventana");
            act(() => reopenedObserver.trigger(true));
            const reopenedAnimation = host.querySelector<HTMLImageElement>('[data-avatar-layer="animated"]');
            expect(reopenedAnimation?.getAttribute("data-animation-key")).not.toBe(firstAnimationKey);
            expect(reopenedAnimation?.classList.contains("is-decoded")).toBe(false);
        } finally {
            if (previousObserver) Object.defineProperty(globalThis, "IntersectionObserver", { configurable: true, value: previousObserver });
            else delete (globalThis as any).IntersectionObserver;
        }
    });

    it("respeta prefers-reduced-motion sin ofrecer un botón de pausa", () => {
        const previousMatchMedia = window.matchMedia;
        const previousObserver = globalThis.IntersectionObserver;
        const observers: Array<{ trigger: (visible: boolean) => void }> = [];
        class ControlledObserver {
            private target: Element | null = null;
            constructor(private callback: IntersectionObserverCallback) {}
            observe(target: Element) { this.target = target; observers.push(this); }
            disconnect() {}
            trigger(visible: boolean) {
                if (!this.target) return;
                this.callback([{
                    target: this.target,
                    isIntersecting: visible,
                    intersectionRatio: visible ? 1 : 0,
                } as unknown as IntersectionObserverEntry], this as unknown as IntersectionObserver);
            }
        }
        Object.defineProperty(globalThis, "IntersectionObserver", {
            configurable: true,
            value: ControlledObserver as unknown as typeof IntersectionObserver,
        });
        Object.defineProperty(window, "matchMedia", {
            configurable: true,
            value: (query: string) => ({
                matches: query.includes("prefers-reduced-motion"),
                media: query,
                onchange: null,
                addListener: () => undefined,
                removeListener: () => undefined,
                addEventListener: () => undefined,
                removeEventListener: () => undefined,
                dispatchEvent: () => false,
            } as unknown as MediaQueryList),
        });
        try {
            act(() => root.render(<DayStartExperience
                today={{ year: 2027, month: 5, day: 21 }}
                manual={false}
                options={defaults()}
                names="appendixD"
                nowProvider={() => new Date("2027-06-21T16:00:00.000Z")}
                timeZoneProvider={() => "America/Denver"}
            />));
            const observer = observers[observers.length - 1] as ControlledObserver | undefined;
            if (!observer) throw new Error("No se creó el observador de visibilidad");
            act(() => observer.trigger(true));
            expect(host.querySelector(".day-start-chronicle-avatar")?.getAttribute("data-motion")).toBe("static");
            expect(Array.from(host.querySelectorAll("button")).some((button) => /pausar movimiento/i.test(button.textContent || ""))).toBe(false);
        } finally {
            if (previousObserver) Object.defineProperty(globalThis, "IntersectionObserver", { configurable: true, value: previousObserver });
            else delete (globalThis as any).IntersectionObserver;
            if (previousMatchMedia) Object.defineProperty(window, "matchMedia", { configurable: true, value: previousMatchMedia });
            else delete (window as any).matchMedia;
        }
    });
});

describe("experiencia opcional de comienzo del día", () => {
    it("muestra la atribución específica de GeoNames dentro del selector de localidades", () => {
        act(() => root.render(<DayStartExperience
            today={{ year: 2026, month: 2, day: 18 }}
            manual={false}
            options={defaults()}
            names="appendixD"
            nowProvider={() => new Date("2026-03-18T18:00:00.000Z")}
            timeZoneProvider={() => "America/Denver"}
        />));
        clickButton("Elegir otra ciudad");
        const attribution = host.querySelector<HTMLElement>(".day-start-catalog-attribution");
        expect(attribution?.textContent).toContain("registros seleccionados, normalizados y comprimidos");
        expect(attribution?.textContent).toContain("corte 31 dic 2026");
        const sourceLink = attribution?.querySelector<HTMLAnchorElement>('a[href="https://www.geonames.org/export/"]');
        const licenseLink = attribution?.querySelector<HTMLAnchorElement>('a[href="https://creativecommons.org/licenses/by/4.0/"]');
        expect(sourceLink?.textContent).toContain("GeoNames cities500");
        expect(licenseLink?.textContent).toContain("CC BY 4.0");
        expect(sourceLink?.rel).toBe("noopener noreferrer");
        expect(licenseLink?.rel).toBe("noopener noreferrer");
    });

    it("a las 22:00 de Buenos Aires ya cuenta el día siguiente en Rivendel y no en la Comarca", async () => {
        const now = new Date("2026-03-19T01:00:00.000Z"); // 22:00 del 18 de marzo en Buenos Aires.
        act(() => root.render(<DayStartExperience today={{ year: 2026, month: 2, day: 18 }} manual={false} options={defaults()} names="appendixD" nowProvider={() => now} />));
        await chooseBuenosAires();

        const shire = detailForSystem("La Comarca");
        const rivendell = detailForSystem("Rivendel");
        const gondor = detailForSystem("Los Senescales");
        expect(host.querySelectorAll(".day-start-five-detail")).toHaveLength(5);
        expect(referenceClockText()).toMatch(/^22:00(?: ·|$)/);
        expect(host.querySelector(".day-start-sky-clock-panel")?.textContent).toContain("Referencia solar · Buenos Aires, Argentina");
        expect(host.textContent).toContain("Referencia del Apéndice D");
        expect(host.textContent).toContain("Aún no llega la próxima medianoche");
        expect(shire).toContain("año 2026");
        expect(gondor).toContain("año 2026");
        expect(rivendell).toContain("año 2025");
        expect(rivendell).toContain("La puesta del Sol ya abrió el día narrativo siguiente");
        expect(shire).toContain("medianoche");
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

    it("actualiza por sí sola la fecha de Rivendel al cruzar la puesta del Sol", async () => {
        const place = dayStartPlaces.find((entry) => entry.id === "buenos-aires")!;
        const date = { year: 2026, month: 2, day: 18 };
        const sunset = solarEventsForCivilDate(date, place.latitude, place.longitude, place.timeZone).sunset!;
        const beforeSunset = new Date(sunset.getTime() - 10_000);
        jest.useFakeTimers({ now: beforeSunset });
        act(() => root.render(<DayStartExperience today={date} manual={false} options={defaults()} names="appendixD" />));
        await chooseBuenosAires();

        const rivendellBefore = detailForSystem("Rivendel");
        act(() => { jest.advanceTimersByTime(10_100); });
        expect(detailForSystem("Rivendel")).not.toBe(rivendellBefore);
        expect(detailForSystem("La Comarca")).toContain("año 2026");
    });

    it("actualiza automáticamente la Comarca al cruzar la medianoche local del lugar elegido", async () => {
        const justBeforeMidnight = new Date("2026-03-19T02:59:50.000Z"); // 23:59:50 en Buenos Aires.
        jest.useFakeTimers({ now: justBeforeMidnight });
        act(() => root.render(<DayStartExperience today={{ year: 2026, month: 2, day: 18 }} manual={false} options={defaults()} names="appendixD" />));
        await chooseBuenosAires();

        const shireBefore = detailForSystem("La Comarca");
        act(() => { jest.advanceTimersByTime(11_000); });
        expect(detailForSystem("La Comarca")).not.toBe(shireBefore);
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

    it("pausa la simulación de tiempo real ante una consulta manual y ofrece volver a Hoy", async () => {
        const returnToToday = jest.fn();
        act(() => root.render(<DayStartExperience today={{ year: 2026, month: 2, day: 18 }} manual options={defaults()} names="appendixD" onReturnToToday={returnToToday} />));
        await chooseBuenosAires();

        expect(host.textContent).toContain("Consulta manual activa");
        expect(host.textContent).toContain("La fecha elegida en Calendarios permanece intacta");
        expect(host.querySelectorAll(".day-start-five-detail")).toHaveLength(0);
        expect(host.querySelectorAll(".day-start-unavailable")).toHaveLength(3);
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
        clickButton("Elegir otra ciudad");
        clickButton("Introducir o fijar coordenadas");
        const latitudeInput = host.querySelector<HTMLInputElement>("#day-start-custom-latitude")!;
        const longitudeInput = host.querySelector<HTMLInputElement>("#day-start-custom-longitude")!;
        const valueSetter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
        act(() => {
            valueSetter?.call(latitudeInput, "91");
            latitudeInput.dispatchEvent(new Event("input", { bubbles: true }));
            valueSetter?.call(longitudeInput, "-106");
            longitudeInput.dispatchEvent(new Event("input", { bubbles: true }));
        });
        clickButton("Usar solo esta sesión");
        expect(host.querySelector('[role="alert"]')?.textContent).toContain("latitud entre −90 y 90");
        expect(host.querySelector("#day-start-city-select")).not.toBeNull();
    });

    it("sugiere la localidad mundial más cercana aunque una referencia destacada quede dentro de 80 km", async () => {
        const previousRows = [...mockWorldCatalogRows];
        const laPlata: WorldSolarCity = {
            id: "geonames:3432043", name: "La Plata", asciiName: "La Plata", admin1: "Buenos Aires", countryCode: "AR",
            latitude: -34.92126, longitude: -57.95442, timeZone: "America/Argentina/Buenos_Aires",
        };
        const original = Object.getOwnPropertyDescriptor(navigator, "geolocation");
        mockWorldCatalogRows.splice(0, mockWorldCatalogRows.length, laPlata);
        Object.defineProperty(navigator, "geolocation", {
            configurable: true,
            value: {
                getCurrentPosition: (success: PositionCallback) => success({
                    coords: { latitude: laPlata.latitude, longitude: laPlata.longitude, accuracy: 10 },
                } as GeolocationPosition),
            },
        });
        try {
            act(() => root.render(<DayStartExperience today={{ year: 2026, month: 11, day: 31 }} manual={false} options={defaults()} names="appendixD" />));
            clickButton("Detectar mi ciudad");
            await act(async () => {
                await import("../solarWorldCatalog.generated");
                await Promise.resolve();
                await Promise.resolve();
            });
            expect(host.textContent).toContain("Referencia pública cercana: La Plata, Buenos Aires, Argentina (aproximada, a unos 0 km)");
        } finally {
            mockWorldCatalogRows.splice(0, mockWorldCatalogRows.length, ...previousRows);
            if (original) Object.defineProperty(navigator, "geolocation", original);
            else Reflect.deleteProperty(navigator, "geolocation");
        }
    });

    it("reanuda Hoy con la hora vigente inmediatamente después de una consulta manual", async () => {
        let now = new Date("2026-03-19T01:00:00.000Z"); // 22:00 del 18 de marzo en Buenos Aires.
        const props = { today: { year: 2026, month: 2, day: 18 }, options: defaults(), names: "appendixD" as const, nowProvider: () => now };
        act(() => root.render(<DayStartExperience {...props} manual />));
        await chooseBuenosAires();
        expect(referenceClockText()).toMatch(/^22:00(?: ·|$)/);
        expect(host.querySelector(".day-start-sky-clock-panel")?.textContent).toContain("Referencia solar · Buenos Aires, Argentina");

        now = new Date("2026-03-20T01:00:00.000Z"); // 22:00 del 19 de marzo.
        act(() => root.render(<DayStartExperience {...props} manual={false} />));
        expect(referenceClockText()).toMatch(/^22:00(?: ·|$)/);
        expect(host.querySelector(".day-start-sky-clock-panel")?.textContent).toContain("Referencia solar · Buenos Aires, Argentina");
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

describe("saludo manual del Cronista", () => {
    function installVisibleSkyObserver() {
        const previousObserver = globalThis.IntersectionObserver;
        const observers: Array<{ trigger: (visible: boolean) => void }> = [];
        class ControlledObserver {
            private target: Element | null = null;
            constructor(private callback: IntersectionObserverCallback) {}
            observe(target: Element) { this.target = target; observers.push(this); }
            disconnect() {}
            trigger(visible: boolean) {
                if (!this.target) return;
                this.callback([{
                    target: this.target,
                    isIntersecting: visible,
                    intersectionRatio: visible ? 1 : 0,
                } as unknown as IntersectionObserverEntry], this as unknown as IntersectionObserver);
            }
        }
        Object.defineProperty(globalThis, "IntersectionObserver", {
            configurable: true,
            value: ControlledObserver as unknown as typeof IntersectionObserver,
        });
        return {
            show() {
                const observer = observers[observers.length - 1] as ControlledObserver | undefined;
                if (!observer) throw new Error("No se creó el observador del paisaje");
                act(() => observer.trigger(true));
            },
            hide() {
                const observer = observers[observers.length - 1] as ControlledObserver | undefined;
                if (observer) act(() => observer.trigger(false));
            },
            restore() {
                if (previousObserver) Object.defineProperty(globalThis, "IntersectionObserver", { configurable: true, value: previousObserver });
                else delete (globalThis as any).IntersectionObserver;
            },
        };
    }

    function dispatchPointer(target: Element, type: string, values: { pointerType: string; pointerId?: number; clientX?: number; clientY?: number }) {
        const event = new Event(type, { bubbles: true, cancelable: true });
        for (const [key, value] of Object.entries({ pointerId: 1, clientX: 10, clientY: 10, ...values })) {
            Object.defineProperty(event, key, { configurable: true, value });
        }
        act(() => target.dispatchEvent(event));
    }

    function avatarButton(): HTMLButtonElement {
        const button = host.querySelector<HTMLButtonElement>(".day-start-chronicle-avatar-button");
        if (!button) throw new Error("El avatar activo no ofrece su control accesible de saludo");
        return button;
    }

    function greetingCycle(): number {
        return Number(host.querySelector(".day-start-chronicle-avatar")?.getAttribute("data-greeting-cycle"));
    }

    function markActiveGreetingLoaded() {
        const image = host.querySelector<HTMLImageElement>('[data-avatar-layer="animated"]');
        if (image) act(() => image.dispatchEvent(new Event("load")));
    }

    function renderVisibleAvatar(now: Date, timeZone = "America/Denver") {
        const observer = installVisibleSkyObserver();
        act(() => root.render(<DayStartExperience
            today={{ year: now.getUTCFullYear(), month: now.getUTCMonth(), day: now.getUTCDate() }}
            manual={false}
            options={defaults()}
            names="appendixD"
            nowProvider={() => new Date(now)}
            timeZoneProvider={() => timeZone}
        />));
        observer.show();
        markActiveGreetingLoaded();
        return observer;
    }

    it("reinicia desde el inicio al reentrar con ratón, incluso durante un saludo, sin duplicar la capa", () => {
        jest.useFakeTimers();
        jest.setSystemTime(new Date("2027-06-21T16:00:00.000Z"));
        const observer = renderVisibleAvatar(new Date("2027-06-21T16:00:00.000Z"));
        try {
            expect(greetingCycle()).toBe(1); // Saludo automático inicial.
            const avatar = avatarButton();
            const firstAutomaticLayer = host.querySelector('[data-avatar-layer="animated"]');
            dispatchPointer(avatar, "pointerover", { pointerType: "mouse" });
            expect(greetingCycle()).toBe(2);
            markActiveGreetingLoaded();
            const firstReplayLayer = host.querySelector('[data-avatar-layer="animated"]');
            expect(firstReplayLayer).not.toBe(firstAutomaticLayer);
            expect(firstReplayLayer?.getAttribute("data-animation-key")).not.toBe(firstAutomaticLayer?.getAttribute("data-animation-key"));
            expect(host.querySelectorAll('[data-avatar-layer="animated"]')).toHaveLength(1);
            expect(host.querySelector('[data-avatar-layer="static"]')).not.toBeNull();

            // Otros pointerovers mientras el puntero sigue dentro no cuentan como una nueva entrada.
            dispatchPointer(avatar, "pointerover", { pointerType: "mouse" });
            act(() => avatar.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 })));
            expect(greetingCycle()).toBe(2);
            expect(host.querySelector('[data-avatar-layer="animated"]')).toBe(firstReplayLayer);

            dispatchPointer(avatar, "pointerout", { pointerType: "mouse" });
            dispatchPointer(avatar, "pointerover", { pointerType: "mouse" });
            expect(greetingCycle()).toBe(3);
            markActiveGreetingLoaded();
            expect(host.querySelector('[data-avatar-layer="animated"]')).not.toBe(firstReplayLayer);
            expect(host.querySelectorAll('[data-avatar-layer="animated"]')).toHaveLength(1);
        } finally {
            observer.restore();
        }
    });

    it("descarga el WebP una vez y usa un objeto URL nuevo para cada repetición", async () => {
        jest.useFakeTimers();
        jest.setSystemTime(new Date("2027-06-21T16:00:00.000Z"));
        const originalFetch = Object.getOwnPropertyDescriptor(globalThis, "fetch");
        const originalCreateObjectUrl = Object.getOwnPropertyDescriptor(URL, "createObjectURL");
        const originalRevokeObjectUrl = Object.getOwnPropertyDescriptor(URL, "revokeObjectURL");
        const fetchMock = jest.fn(() => Promise.resolve({
            ok: true,
            blob: () => Promise.resolve(new Blob(["approved WebP bytes"], { type: "image/webp" })),
        }));
        let objectUrlCount = 0;
        const objectUrls: string[] = [];
        const revokeMock = jest.fn();
        Object.defineProperty(globalThis, "fetch", { configurable: true, writable: true, value: fetchMock });
        Object.defineProperty(URL, "createObjectURL", {
            configurable: true,
            value: () => {
                const objectUrl = `blob:chronicle-test-${++objectUrlCount}`;
                objectUrls.push(objectUrl);
                return objectUrl;
            },
        });
        Object.defineProperty(URL, "revokeObjectURL", { configurable: true, value: revokeMock });

        const flushBlobLoad = async () => {
            await act(async () => {
                for (let index = 0; index < 5; index += 1) await Promise.resolve();
            });
        };

        const observer = renderVisibleAvatar(new Date("2027-06-21T16:00:00.000Z"));
        try {
            await flushBlobLoad();
            expect(fetchMock).toHaveBeenCalledTimes(1);
            const first = host.querySelector<HTMLImageElement>('[data-avatar-layer="animated"]');
            expect(first?.getAttribute("src")).toBe("blob:chronicle-test-1");
            expect(host.querySelector('[data-avatar-layer="static"]')).not.toBeNull();
            markActiveGreetingLoaded();

            const avatar = avatarButton();
            dispatchPointer(avatar, "pointerover", { pointerType: "mouse" });
            await flushBlobLoad();
            markActiveGreetingLoaded();
            const second = host.querySelector<HTMLImageElement>('[data-avatar-layer="animated"]');
            expect(fetchMock).toHaveBeenCalledTimes(1);
            expect(second).not.toBe(first);
            expect(second?.getAttribute("src")).toBe("blob:chronicle-test-2");
            expect(objectUrls).toEqual(["blob:chronicle-test-1", "blob:chronicle-test-2"]);
            expect(host.querySelectorAll('[data-avatar-layer="animated"]')).toHaveLength(1);
        } finally {
            observer.restore();
            act(() => root.unmount());
            root = createRoot(host);
            if (originalFetch) Object.defineProperty(globalThis, "fetch", originalFetch);
            else delete (globalThis as any).fetch;
            if (originalCreateObjectUrl) Object.defineProperty(URL, "createObjectURL", originalCreateObjectUrl);
            else delete (URL as any).createObjectURL;
            if (originalRevokeObjectUrl) Object.defineProperty(URL, "revokeObjectURL", originalRevokeObjectUrl);
            else delete (URL as any).revokeObjectURL;
        }
        expect(revokeMock).toHaveBeenCalledWith("blob:chronicle-test-1");
        expect(revokeMock).toHaveBeenCalledWith("blob:chronicle-test-2");
    });

    it("hace un solo saludo por toque y cancela gestos que se convierten en desplazamiento", () => {
        jest.useFakeTimers();
        jest.setSystemTime(new Date("2027-06-21T16:00:00.000Z"));
        const observer = renderVisibleAvatar(new Date("2027-06-21T16:00:00.000Z"));
        try {
            const avatar = avatarButton();
            act(() => jest.advanceTimersByTime(3_600));

            dispatchPointer(avatar, "pointerdown", { pointerType: "touch", clientX: 20, clientY: 20 });
            dispatchPointer(avatar, "pointerup", { pointerType: "touch", clientX: 21, clientY: 20 });
            expect(greetingCycle()).toBe(2);
            markActiveGreetingLoaded();
            act(() => avatar.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 0 }))); // Click sintético.
            expect(greetingCycle()).toBe(2);

            act(() => jest.advanceTimersByTime(3_600));
            dispatchPointer(avatar, "pointerdown", { pointerType: "touch", clientX: 20, clientY: 20 });
            dispatchPointer(avatar, "pointermove", { pointerType: "touch", clientX: 35, clientY: 20 });
            dispatchPointer(avatar, "pointerup", { pointerType: "touch", clientX: 35, clientY: 20 });
            expect(greetingCycle()).toBe(2);

            dispatchPointer(avatar, "pointerdown", { pointerType: "touch", clientX: 20, clientY: 20 });
            dispatchPointer(avatar, "pointercancel", { pointerType: "touch", clientX: 20, clientY: 20 });
            expect(greetingCycle()).toBe(2);
        } finally {
            observer.restore();
        }
    });

    it("reinicia con Enter y Espacio y mueve el siguiente saludo automático 30 segundos después", () => {
        jest.useFakeTimers();
        jest.setSystemTime(new Date("2027-06-21T16:00:00.000Z"));
        const observer = renderVisibleAvatar(new Date("2027-06-21T16:00:00.000Z"));
        try {
            const avatar = avatarButton();
            act(() => jest.advanceTimersByTime(27_000));
            act(() => avatar.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })));
            act(() => avatar.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 0 })));
            expect(greetingCycle()).toBe(2);
            markActiveGreetingLoaded();

            act(() => jest.advanceTimersByTime(3_000)); // Llega el temporizador previo de 30 s.
            expect(greetingCycle()).toBe(2);
            act(() => jest.advanceTimersByTime(600));
            expect(avatar.getAttribute("data-motion")).toBe("static");

            act(() => jest.advanceTimersByTime(26_399));
            expect(greetingCycle()).toBe(2);
            act(() => jest.advanceTimersByTime(1)); // 30 s completos desde el saludo manual.
            expect(greetingCycle()).toBe(3);
            markActiveGreetingLoaded();

            act(() => avatar.dispatchEvent(new KeyboardEvent("keydown", { key: " ", bubbles: true })));
            act(() => avatar.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 0 })));
            expect(greetingCycle()).toBe(4); // Espacio reinicia también durante la repetición automática.
            markActiveGreetingLoaded();
        } finally {
            observer.restore();
        }
    });

    it("mantiene el avatar diurno/nocturno en el orden de foco y activa la escena al enfocarlo", () => {
        jest.useFakeTimers();
        jest.setSystemTime(new Date("2027-06-21T16:00:00.000Z"));
        const observer = installVisibleSkyObserver();
        try {
            act(() => root.render(<DayStartExperience
                today={{ year: 2027, month: 5, day: 21 }}
                manual={false}
                options={defaults()}
                names="appendixD"
                nowProvider={() => new Date("2027-06-21T16:00:00.000Z")}
                timeZoneProvider={() => "America/Denver"}
            />));
            const avatar = avatarButton();
            expect(avatar.getAttribute("aria-disabled")).toBe("true");
            act(() => avatar.focus());
            expect(avatar.getAttribute("aria-disabled")).toBe("false");
            expect(greetingCycle()).toBe(1);
            markActiveGreetingLoaded();
            act(() => jest.advanceTimersByTime(3_600));
            act(() => avatar.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })));
            act(() => avatar.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 0 })));
            expect(greetingCycle()).toBe(2);
            markActiveGreetingLoaded();
        } finally {
            observer.restore();
        }
    });

    it("cancela el saludo manual y sus temporizadores al desmontar", () => {
        jest.useFakeTimers();
        jest.setSystemTime(new Date("2027-06-21T16:00:00.000Z"));
        const observer = renderVisibleAvatar(new Date("2027-06-21T16:00:00.000Z"));
        try {
            const avatar = avatarButton();
            act(() => jest.advanceTimersByTime(3_600));
            dispatchPointer(avatar, "pointerover", { pointerType: "mouse" });
            expect(greetingCycle()).toBe(2);
            markActiveGreetingLoaded();
            expect(jest.getTimerCount()).toBeGreaterThan(0);
            act(() => root.unmount());
            expect(jest.getTimerCount()).toBe(0);
            root = createRoot(host);
        } finally {
            observer.restore();
        }
    });

    it("permite pedir el saludo manual durante la noche", () => {
        jest.useFakeTimers();
        jest.setSystemTime(new Date("2027-01-04T01:00:00.000Z")); // 22:00 en Buenos Aires: noche.
        const observer = renderVisibleAvatar(new Date("2027-01-04T01:00:00.000Z"), "America/Argentina/Buenos_Aires");
        try {
            expect(host.querySelector(".day-start-chronicle-avatar")?.getAttribute("data-avatar-state")).toBe("night");
            const avatar = avatarButton();
            expect(avatar.getAttribute("aria-label")).toBe("Pedir un saludo al Cronista de las Cavernas");
            act(() => jest.advanceTimersByTime(3_600));
            dispatchPointer(avatar, "pointerover", { pointerType: "mouse" });
            expect(greetingCycle()).toBe(2);
            markActiveGreetingLoaded();
        } finally {
            observer.restore();
        }
    });

    it("no ofrece saludos manuales de madrugada y conserva el bucle dormido", () => {
        jest.useFakeTimers();
        jest.setSystemTime(new Date("2027-01-04T03:00:00.000Z")); // Medianoche en Buenos Aires.
        const observer = renderVisibleAvatar(new Date("2027-01-04T03:00:00.000Z"), "America/Argentina/Buenos_Aires");
        try {
            expect(host.querySelector(".day-start-chronicle-avatar")?.getAttribute("data-avatar-state")).toBe("madrugada");
            expect(host.querySelector(".day-start-chronicle-avatar-button")).toBeNull();
            expect(host.querySelector(".day-start-chronicle-avatar")?.getAttribute("data-motion")).toBe("animated");
            expect(host.querySelector<HTMLImageElement>('[data-avatar-layer="animated"]')?.getAttribute("data-animation-key")).toContain("madrugada-loop");
            const cycle = greetingCycle();
            act(() => jest.advanceTimersByTime(90_000));
            expect(greetingCycle()).toBe(cycle);
            expect(host.querySelector(".day-start-chronicle-avatar")?.getAttribute("data-motion")).toBe("animated");
        } finally {
            observer.restore();
        }
    });

    it("mantiene estático el Cronista bajo movimiento reducido", () => {
        const previousMatchMedia = window.matchMedia;
        const reducedObserver = installVisibleSkyObserver();
        Object.defineProperty(window, "matchMedia", {
            configurable: true,
            value: () => ({ matches: true, addEventListener: jest.fn(), removeEventListener: jest.fn() }),
        });
        try {
            act(() => root.render(<DayStartExperience
                today={{ year: 2027, month: 5, day: 21 }}
                manual={false}
                options={defaults()}
                names="appendixD"
                nowProvider={() => new Date("2027-06-21T16:00:00.000Z")}
                timeZoneProvider={() => "America/Denver"}
            />));
            reducedObserver.show();
            expect(host.querySelector(".day-start-chronicle-avatar-button")).toBeNull();
            expect(host.querySelector('[data-avatar-layer="animated"]')).toBeNull();
        } finally {
            Object.defineProperty(window, "matchMedia", { configurable: true, value: previousMatchMedia });
            reducedObserver.restore();
        }
    });
});
