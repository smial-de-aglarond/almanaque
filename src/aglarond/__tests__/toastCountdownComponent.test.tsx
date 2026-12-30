/** @jest-environment jsdom */
import React from "react";
import { act } from "react-dom/test-utils";
import { createRoot, Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, jest } from "@jest/globals";
import { ToastCountdown } from "../ToastCountdown";

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
    jest.useFakeTimers();
});

afterEach(() => {
    act(() => root.unmount());
    host.remove();
    jest.useRealTimers();
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: false });
});

it("actualiza el módulo local al recuperar foco y desaparece en la medianoche del 4 de enero", () => {
    const now = new Date(2027, 0, 3, 17, 0, 0, 0);
    jest.setSystemTime(now);
    act(() => root.render(<ToastCountdown />));
    expect(host.querySelector(".toast-countdown-home")).not.toBeNull();
    expect(host.textContent).toContain("El mundo brinda por el Profesor");
    expect(host.querySelector(".toast-now")).toBeNull();
    expect(host.querySelector("[role=timer]")?.getAttribute("aria-live")).toBe("off");

    jest.setSystemTime(new Date(2027, 0, 3, 21, 0, 0, 0));
    act(() => window.dispatchEvent(new Event("focus")));
    expect(host.querySelector(".toast-now")?.textContent).toBe("¡El Profesor!");

    act(() => jest.advanceTimersByTime(3 * 60 * 60 * 1000));
    expect(host.querySelector(".toast-countdown-home")).toBeNull();
});

it("oculta Inicio antes del año documentado y conserva 2003 como próximo objetivo compacto", () => {
    jest.setSystemTime(new Date(2002, 0, 1, 12, 0, 0, 0));
    act(() => root.render(<ToastCountdown />));
    expect(host.querySelector(".toast-countdown-home")).toBeNull();

    act(() => root.render(<ToastCountdown mode="compact" />));
    expect(host.textContent).toContain("3 de enero de 2003, 21:00 hora local");
});

it("el contador compacto muestra el siguiente brindis aunque la portada esté fuera de ventana", () => {
    jest.setSystemTime(new Date(2027, 0, 4, 0, 0, 0, 0));
    act(() => root.render(<ToastCountdown mode="compact" />));
    expect(host.textContent).toContain("3 de enero de 2028");
    expect(host.textContent).toContain("21:00 hora local");
});
