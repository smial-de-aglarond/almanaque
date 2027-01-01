/** @jest-environment jsdom */
import React from "react";
import { act } from "react-dom/test-utils";
import { createRoot, Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, jest } from "@jest/globals";
jest.mock("../assets/aglarond-textura-optimized.png", () => "texture");
jest.mock("../assets/sociedad-tolkiendili-blanco-optimized.png", () => "society");
jest.mock("../assets/favicon.ico", () => "favicon");
jest.mock("../TheoreticalContent", () => ({ __esModule: true, default: () => null }));
import App from "../App";

let host: HTMLDivElement;
let root: Root;
let originalHash: string;

beforeEach(() => {
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    originalHash = window.location.hash;
    window.history.replaceState(null, "", "#guia/1");
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
    window.requestAnimationFrame = (callback: FrameRequestCallback) => {
        callback(0);
        return 1;
    };
    HTMLElement.prototype.scrollIntoView = function () {};
});

afterEach(() => {
    act(() => root.unmount());
    host.remove();
    window.history.replaceState(null, "", originalHash || "#inicio");
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: false });
});

it("permite activar Saltar al contenido por teclado sin cambiar la ruta y enfoca el contenido", () => {
    act(() => root.render(<App />));
    const skip = host.querySelector<HTMLAnchorElement>(".skip-link");
    const main = host.querySelector<HTMLElement>("main#contenido");
    expect(skip).not.toBeNull();
    expect(main).not.toBeNull();

    skip?.focus();
    expect(document.activeElement).toBe(skip);
    act(() => skip?.click());

    expect(window.location.hash).toBe("#guia/1");
    expect(document.activeElement).toBe(main);
});

it("explica en Proyecto/Créditos la fuente, corte, transformaciones y licencia específica del catálogo GeoNames", () => {
    window.history.replaceState(null, "", "#proyecto");
    act(() => root.render(<App />));
    expect(host.textContent).toContain("Catálogo de localidades GeoNames");
    expect(host.textContent).toContain("corte del 31 de diciembre de 2026");
    expect(host.textContent).toContain("normalizaron al formato del Almanaque y se comprimieron");
    const sourceLink = host.querySelector<HTMLAnchorElement>('a[href="https://www.geonames.org/export/"]');
    const licenseLink = host.querySelector<HTMLAnchorElement>('a[href="https://creativecommons.org/licenses/by/4.0/"]');
    expect(sourceLink?.textContent).toContain("Fuente y atribución: GeoNames");
    expect(licenseLink?.textContent).toContain("CC BY 4.0");
    expect(host.textContent).toContain("no se extiende al resto de los contenidos o recursos del Almanaque");
    expect(host.textContent).toContain("Aviso de independencia y derechos");
    expect(host.textContent).toContain("Paul Sarando");
});
