/** @jest-environment jsdom */
import React from "react";
import { act } from "react-dom/test-utils";
import { createRoot, Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { defaults, getCalendar, monthName, selectedDay, setShireScheme } from "../calendar";
import { GENERAL_PREFERENCES_STORAGE_KEY, saveGeneralPreferences } from "../preferences";
import { createShareUrl, parseShareUrl, ShareableCalendarState } from "../shareQuery";

jest.mock("../assets/aglarond-textura-optimized.png", () => "texture");
jest.mock("../assets/sociedad-tolkiendili-blanco-optimized.png", () => "society");
jest.mock("../assets/favicon.ico", () => "favicon");
jest.mock("../TheoreticalContent", () => ({ __esModule: true, default: () => null }));
import App from "../App";

let host: HTMLDivElement;
let root: Root;
let originalHref: string;
const originalScrollTo = window.scrollTo;

const ownPreferences = () => ({
    options: setShireScheme(defaults(), 1),
    names: "es" as const,
    system: "shire" as const,
    compare: false,
    second: "rivendell" as const,
    yearView: false,
    vertical: false,
    secondYearView: false,
    secondVertical: false,
});

const sharedState = (): ShareableCalendarState => ({
    ...ownPreferences(),
    date: { year: 2026, month: 2, day: 18 },
    options: setShireScheme(defaults(), 3),
    names: "appendixD",
    system: "shire",
    compare: true,
    second: "stewards",
    yearView: false,
    vertical: false,
});

function renderApp() {
    act(() => root.render(<App />));
}

function clickButton(button: HTMLButtonElement) {
    act(() => button.click());
}

function selectedCalendars() {
    return Array.from(host.querySelectorAll<HTMLElement>(".calendar-paper .period-heading h2"));
}

function selectedDayButtons() {
    return Array.from(host.querySelectorAll<HTMLButtonElement>(".calendar-paper .day-cell[aria-pressed='true']"));
}

function setLocation(href: string) {
    const url = new URL(href, window.location.origin);
    window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
}

async function moveBrowserHistory(direction: "back" | "forward") {
    await act(async () => {
        const event = new Promise<void>((resolve) => {
            window.addEventListener("popstate", () => resolve(), { once: true });
        });
        window.history[direction]();
        await Promise.race([
            event,
            new Promise<never>((_resolve, reject) => setTimeout(() => reject(new Error(`history.${direction} did not emit popstate`)), 1000)),
        ]);
    });
}

beforeEach(() => {
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    originalHref = window.location.href;
    window.scrollTo = jest.fn();
    window.localStorage.clear();
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
});

afterEach(() => {
    act(() => root.unmount());
    host.remove();
    window.history.replaceState(null, "", originalHref);
    window.localStorage.clear();
    window.scrollTo = originalScrollTo;
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: false });
});

describe("importación aislada de enlaces compartidos", () => {
    it("enlaza la propuesta moderna de Elaran a su respuesta pública con aislamiento de pestaña", () => {
        setLocation("http://localhost/#glosario");
        renderApp();

        const sourceLink = host.querySelector<HTMLAnchorElement>(
            '.glossary-list a[href="https://www.reddit.com/r/sindarin/comments/ctho78/names_for_holidays_new_years_dayeve_midyears_day/"]',
        );
        expect(sourceLink).not.toBeNull();
        expect(sourceLink?.textContent).toContain("Respuesta pública de Elaran");
        expect(sourceLink?.target).toBe("_blank");
        expect(sourceLink?.rel).toBe("noopener noreferrer");
        expect(sourceLink?.textContent).toContain("abre otra pestaña");
        expect(sourceLink?.parentElement?.textContent).toContain("no atestiguada por Tolkien");
    });

    it("abre la fecha compartida en los dos focos y resalta el mismo día", () => {
        saveGeneralPreferences(ownPreferences());
        const storageBefore = window.localStorage.getItem(GENERAL_PREFERENCES_STORAGE_KEY);
        const shared = sharedState();
        setLocation(createShareUrl("http://localhost/#calendarios", shared)!);

        renderApp();

        const date = new Date(2026, 2, 18);
        const expected = [shared.system, shared.second].map((system) => {
            const cal = getCalendar(date, system, shared.options);
            return monthName(system, selectedDay(cal, date).month, shared.names);
        });
        expect(selectedCalendars().map((heading) => heading.textContent)).toEqual(expected);
        expect(selectedDayButtons()).toHaveLength(2);
        expect(selectedDayButtons().every((button) => button.getAttribute("aria-label")?.includes("18 de marzo de 2026"))).toBe(true);
        expect(host.querySelector(".shared-query-session")?.textContent).toContain("Sus ajustes son temporales");
        expect(window.localStorage.getItem(GENERAL_PREFERENCES_STORAGE_KEY)).toBe(storageBefore);
    });

    it("no guarda ajustes compartidos al cambiar vista ni al navegar atrás y adelante, y los conserva al recargar", async () => {
        saveGeneralPreferences(ownPreferences());
        const storageBefore = window.localStorage.getItem(GENERAL_PREFERENCES_STORAGE_KEY);
        const shared = sharedState();
        setLocation(createShareUrl("http://localhost/#calendarios", shared)!);
        renderApp();

        const yearButton = Array.from(host.querySelectorAll<HTMLButtonElement>(".calendar-paper .segmented button"))
            .find((button) => button.textContent?.trim() === "Año");
        expect(yearButton).toBeDefined();
        clickButton(yearButton!);
        expect(window.localStorage.getItem(GENERAL_PREFERENCES_STORAGE_KEY)).toBe(storageBefore);

        const glossaryLink = host.querySelector<HTMLAnchorElement>('nav a[href="#glosario"]');
        act(() => glossaryLink!.click());
        expect(host.querySelector("h1")?.textContent).toContain("Glosario");
        await moveBrowserHistory("back");
        expect(window.location.hash).toBe("#calendarios");
        expect(host.querySelector(".shared-query-session")).not.toBeNull();
        expect(window.localStorage.getItem(GENERAL_PREFERENCES_STORAGE_KEY)).toBe(storageBefore);
        await moveBrowserHistory("forward");
        expect(window.location.hash).toBe("#glosario");
        expect(window.localStorage.getItem(GENERAL_PREFERENCES_STORAGE_KEY)).toBe(storageBefore);
        await moveBrowserHistory("back");

        act(() => root.unmount());
        root = createRoot(host);
        renderApp();
        expect(host.querySelector(".shared-query-session")).not.toBeNull();
        expect(selectedDayButtons()).toHaveLength(2);
        expect(window.localStorage.getItem(GENERAL_PREFERENCES_STORAGE_KEY)).toBe(storageBefore);
    });

    it("crea un enlace que refleja la vista visible y permite volver a las preferencias propias", async () => {
        saveGeneralPreferences(ownPreferences());
        const storageBefore = window.localStorage.getItem(GENERAL_PREFERENCES_STORAGE_KEY);
        setLocation(createShareUrl("http://localhost/#calendarios", sharedState())!);
        renderApp();

        const yearButton = Array.from(host.querySelectorAll<HTMLButtonElement>(".calendar-paper .segmented button"))
            .find((button) => button.textContent?.trim() === "Año");
        clickButton(yearButton!);
        const copyButton = Array.from(host.querySelectorAll<HTMLButtonElement>(".share-query-control button"))[0];
        await act(async () => { copyButton.click(); await Promise.resolve(); });
        const linkField = host.querySelector<HTMLInputElement>(".share-query-link input");
        expect(linkField).not.toBeNull();
        const encoded = parseShareUrl(linkField!.value);
        expect(encoded?.date).toEqual({ year: 2026, month: 2, day: 18 });
        expect(encoded?.system).toBe("shire");
        expect(encoded?.second).toBe("stewards");
        expect(encoded?.options.shireSync).toBe(3);
        expect(encoded?.names).toBe("appendixD");
        expect(encoded?.yearView).toBe(true);

        const restore = host.querySelector<HTMLButtonElement>(".shared-query-session button");
        expect(restore?.textContent).toContain("Volver a mis preferencias guardadas");
        clickButton(restore!);
        expect(host.querySelector(".shared-query-session")).toBeNull();
        expect(new URL(window.location.href).searchParams.has("ag_v")).toBe(false);
        expect(host.querySelector(".system-tabs button[aria-pressed='true']")?.textContent).toContain("La Comarca");
        expect(window.localStorage.getItem(GENERAL_PREFERENCES_STORAGE_KEY)).toBe(storageBefore);
    });

    it("restablece temporalmente una consulta compartida sin sobrescribir ajustes propios y mantiene el enlace coherente", () => {
        const own = {
            ...ownPreferences(),
            options: setShireScheme(defaults(), 0),
            names: "appendixD" as const,
            system: "new" as const,
        };
        saveGeneralPreferences(own);
        const storageBefore = window.localStorage.getItem(GENERAL_PREFERENCES_STORAGE_KEY);
        setLocation(createShareUrl("http://localhost/#calendarios", sharedState())!);
        renderApp();

        const reset = Array.from(host.querySelectorAll<HTMLButtonElement>("button"))
            .find((button) => button.textContent?.includes("Restablecer temporalmente esta consulta"));
        expect(reset).toBeDefined();
        clickButton(reset!);

        expect(host.querySelector(".shared-query-session")).not.toBeNull();
        expect(window.localStorage.getItem(GENERAL_PREFERENCES_STORAGE_KEY)).toBe(storageBefore);
        expect(host.textContent).toContain("solo a esta vista");
        const resetLink = parseShareUrl(window.location.href);
        expect(resetLink?.date).toEqual({ year: 2026, month: 2, day: 18 });
        expect(resetLink?.options.shireSync).toBe(defaults().shireSync);
        expect(resetLink?.names).toBe("es");
        expect(resetLink?.system).toBe("shire");

        const restore = host.querySelector<HTMLButtonElement>(".shared-query-session button");
        clickButton(restore!);
        expect(host.querySelector(".shared-query-session")).toBeNull();
        expect(new URL(window.location.href).searchParams.has("ag_v")).toBe(false);
        expect(host.querySelector(".system-tabs button[aria-pressed='true']")?.textContent).toContain("Nuevo Cómputo");
        expect(window.localStorage.getItem(GENERAL_PREFERENCES_STORAGE_KEY)).toBe(storageBefore);
    });

    it("descarta un enlace inválido y muestra las preferencias locales sin activar el aislamiento", () => {
        saveGeneralPreferences(ownPreferences());
        const storageBefore = window.localStorage.getItem(GENERAL_PREFERENCES_STORAGE_KEY);
        setLocation("http://localhost/?ag_v=99#calendarios");

        renderApp();

        expect(host.querySelector(".shared-query-session")).toBeNull();
        expect(host.textContent).toContain("El enlace compartido no era válido");
        expect(host.querySelector(".system-tabs button[aria-pressed='true']")?.textContent).toContain("La Comarca");
        expect(window.localStorage.getItem(GENERAL_PREFERENCES_STORAGE_KEY)).toBe(storageBefore);
    });
});
