/** @jest-environment jsdom */
import React from "react";
import { act } from "react-dom/test-utils";
import { createRoot, Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, jest } from "@jest/globals";
import { defaults, setShireScheme } from "../calendar";
import { GENERAL_PREFERENCES_STORAGE_KEY, saveGeneralPreferences } from "../preferences";
import { createShareUrl, ShareableCalendarState } from "../shareQuery";

jest.mock("../assets/aglarond-textura-optimized.png", () => "texture");
jest.mock("../assets/sociedad-tolkiendili-blanco-optimized.png", () => "society");
jest.mock("../assets/favicon.ico", () => "favicon");
jest.mock("../TheoreticalContent", () => ({ __esModule: true, default: () => null }));
import App from "../App";

let host: HTMLDivElement;
let root: Root;
let originalHref: string;

beforeEach(() => {
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    originalHref = window.location.href;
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
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: false });
});

it("abre un enlace como consulta manual sin sobrescribir las preferencias guardadas", () => {
    const saved = {
        options: setShireScheme(defaults(), 1),
        names: "es" as const,
        system: "shire" as const,
        compare: false,
        second: "rivendell" as const,
        yearView: false,
        vertical: false,
        secondYearView: false,
        secondVertical: false,
    };
    saveGeneralPreferences(saved);
    const storageBefore = window.localStorage.getItem(GENERAL_PREFERENCES_STORAGE_KEY);
    const shared: ShareableCalendarState = {
        ...saved,
        date: { year: 2026, month: 2, day: 25 },
        options: setShireScheme(defaults(), 3),
        names: "appendixD",
        system: "kings",
        compare: true,
        second: "new",
    };
    const href = createShareUrl("http://localhost/#calendarios", shared)!;
    window.history.replaceState(null, "", new URL(href).pathname + new URL(href).search + new URL(href).hash);

    act(() => root.render(<App />));

    expect(host.querySelector(".consultation .date-mode-status")?.textContent).toContain("Consulta manual");
    expect(host.querySelector(".consultation input[name='day']")?.getAttribute("value")).toBe("25");
    expect(host.querySelector(".system-tabs button[aria-pressed='true']")?.textContent).toContain("Los Reyes");
    expect(window.localStorage.getItem(GENERAL_PREFERENCES_STORAGE_KEY)).toBe(storageBefore);
});
