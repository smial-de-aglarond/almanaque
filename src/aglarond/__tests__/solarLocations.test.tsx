/** @jest-environment jsdom */
import React from "react";
import { act } from "react-dom/test-utils";
import { createRoot, Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { defaults } from "../calendar";
import { DayStartExperience } from "../DayStartExperience";
import {
    cityById,
    cityForTimeZone,
    clearSavedSolarCity,
    DAY_START_CITY_STORAGE_KEY,
    loadSavedSolarCity,
    MAX_GEOLOCATION_ACCURACY_METERS,
    nearestReferenceCity,
    normalizeCitySearch,
    saveSolarCity,
    searchSolarCities,
} from "../solarLocations";

let host: HTMLDivElement;
let root: Root;
let originalGeo: PropertyDescriptor | undefined;

beforeEach(() => {
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
    originalGeo = Object.getOwnPropertyDescriptor(navigator, "geolocation");
    localStorage.clear();
});

afterEach(() => {
    act(() => root.unmount());
    host.remove();
    if (originalGeo) Object.defineProperty(navigator, "geolocation", originalGeo);
    else Reflect.deleteProperty(navigator, "geolocation");
    localStorage.clear();
});

function clickButton(label: string) {
    const button = Array.from(host.querySelectorAll<HTMLButtonElement>("button"))
        .find((item) => item.textContent?.includes(label));
    if (!button) throw new Error(`No se encontró el botón ${label}`);
    act(() => button.click());
}

function chooseCity(id: string) {
    const select = host.querySelector<HTMLSelectElement>("#day-start-city-select");
    if (!select) throw new Error("No se encontró el selector de ciudad");
    act(() => {
        Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value")?.set?.call(select, id);
        select.dispatchEvent(new Event("change", { bubbles: true }));
    });
}

function mount(timeZoneProvider: () => string) {
    act(() => root.render(<DayStartExperience
        today={{ year: 2026, month: 11, day: 28 }}
        manual={false}
        options={defaults()}
        names="appendixD"
        nowProvider={() => new Date("2026-12-28T12:00:00.000Z")}
        timeZoneProvider={timeZoneProvider}
    />));
}

function successfulPosition(latitude: number, longitude: number, accuracy: number): GeolocationPosition {
    return { coords: { latitude, longitude, accuracy } as GeolocationCoordinates, timestamp: Date.now() } as GeolocationPosition;
}

describe("catálogo y preferencias de referencia solar", () => {
    it("resuelve zonas y alias sin confundir una zona con una ubicación personal", () => {
        expect(cityForTimeZone("America/Denver")?.id).toBe("denver");
        expect(cityForTimeZone("US/Mountain")?.id).toBe("denver");
        expect(cityForTimeZone("America/Juarez")?.id).toBe("ciudad-juarez");
        expect(cityForTimeZone("America/Mexico_City")?.id).toBe("ciudad-de-mexico");
        expect(cityForTimeZone("America/Buenos_Aires")?.id).toBe("buenos-aires");
        expect(cityForTimeZone("Pacific/Chatham")).toBeUndefined();
        expect(cityForTimeZone("Etc/UTC")).toBeUndefined();
    });

    it("busca aliases por texto sin distinguir acentos ni mayúsculas", () => {
        expect(normalizeCitySearch("  CIUDAD JUÁREZ ")).toBe("ciudad juarez");
        expect(searchSolarCities("CDMX").map((city) => city.id)).toContain("ciudad-de-mexico");
        expect(searchSolarCities("Sao Paulo").map((city) => city.id)).toContain("sao-paulo");
        expect(searchSolarCities("Tokyo").map((city) => city.id)).toContain("tokyo");
    });

    it("rechaza coordenadas imprecisas, inválidas o lejos de una ciudad del catálogo", () => {
        expect(nearestReferenceCity(19.4326, -99.1332, MAX_GEOLOCATION_ACCURACY_METERS + 1)).toEqual({ ok: false, reason: "imprecise" });
        expect(nearestReferenceCity(91, -99, 10)).toEqual({ ok: false, reason: "invalid" });
        expect(nearestReferenceCity(-20, -140, 10)).toEqual({ ok: false, reason: "no-nearby-city" });
        const match = nearestReferenceCity(-34.6037, -58.3816, 15);
        expect(match.ok && match.city.id).toBe("buenos-aires");
    });

    it("guarda solo el identificador de la ciudad pública y recupera valores válidos", () => {
        expect(saveSolarCity("buenos-aires")).toBe(true);
        expect(localStorage.getItem(DAY_START_CITY_STORAGE_KEY)).toBe("buenos-aires");
        expect(loadSavedSolarCity()?.id).toBe("buenos-aires");
        expect(localStorage.getItem(DAY_START_CITY_STORAGE_KEY)).not.toContain("-34.6037");
        expect(localStorage.getItem(DAY_START_CITY_STORAGE_KEY)).not.toContain("-58.3816");
        expect(saveSolarCity("id-invalido")).toBe(false);
        localStorage.setItem(DAY_START_CITY_STORAGE_KEY, "ubicacion-personal");
        expect(loadSavedSolarCity()).toBeUndefined();
        expect(clearSavedSolarCity()).toBe(true);
        expect(localStorage.getItem(DAY_START_CITY_STORAGE_KEY)).toBeNull();
    });

    it("tolera almacenamiento local bloqueado", () => {
        const blockedRead = { getItem: () => { throw new Error("denied"); } };
        const blockedWrite = { setItem: () => { throw new Error("denied"); } };
        const blockedRemove = { removeItem: () => { throw new Error("denied"); } };
        expect(loadSavedSolarCity(blockedRead)).toBeUndefined();
        expect(saveSolarCity("buenos-aires", blockedWrite)).toBe(false);
        expect(clearSavedSolarCity(blockedRemove)).toBe(false);
    });

    it("al activar usa una ciudad aproximada de zona conocida sin pedir geolocalización", () => {
        const geolocationRequest = jest.fn();
        Object.defineProperty(navigator, "geolocation", {
            configurable: true,
            value: { getCurrentPosition: geolocationRequest },
        });
        mount(() => "America/Denver");
        expect(host.textContent).toContain("Referencia solar: Denver, Colorado (aproximada).");
        expect(host.textContent).toContain("Detectamos la zona horaria (America/Denver)");
        expect(host.textContent).toContain("no identifica tu ubicación real");
        expect(geolocationRequest).not.toHaveBeenCalled();
    });

    it("para una zona sin referencia no sustituye silenciosamente con Ciudad de México", () => {
        mount(() => "Pacific/Chatham");
        expect(host.textContent).toContain("No hay una referencia automática fiable");
        expect(host.textContent).not.toContain("Referencia solar: Ciudad de México");
        expect(host.querySelector("#day-start-city-select")).toBeNull();
        clickButton("Elegir otra ciudad");
        expect(host.querySelector("#day-start-city-select")).not.toBeNull();
    });

    it("vuelve a resolver una zona inicialmente desconocida al recuperar el foco", () => {
        let timeZone = "Pacific/Chatham";
        mount(() => timeZone);
        expect(host.textContent).toContain("No hay una referencia automática fiable");
        timeZone = "America/Mexico_City";
        act(() => window.dispatchEvent(new Event("focus")));
        expect(host.textContent).toContain("Referencia solar: Ciudad de México (aproximada)");
        expect(host.textContent).toContain("Detectamos la zona horaria (America/Mexico_City)");
    });

    it("carga la ciudad confirmada en la siguiente activación y permite recuperar la sugerencia automática", () => {
        saveSolarCity("buenos-aires");
        mount(() => "America/Denver");
        expect(host.textContent).toContain("Referencia solar: Buenos Aires, Argentina");
        expect(host.textContent).toContain("Esta ciudad está guardada en este dispositivo");
        clickButton("Recuperar referencia automática");
        expect(host.textContent).toContain("Referencia solar: Denver, Colorado (aproximada)");
        expect(localStorage.getItem(DAY_START_CITY_STORAGE_KEY)).toBeNull();
    });

    it("si no puede borrar la preferencia, deja clara la limitación y permite reintentar", () => {
        saveSolarCity("buenos-aires");
        const removeItem = jest.spyOn(Storage.prototype, "removeItem").mockImplementation(() => { throw new Error("denied"); });
        try {
            mount(() => "America/Denver");
            expect(host.textContent).toContain("Referencia solar: Buenos Aires, Argentina");
            clickButton("Recuperar referencia automática");
            expect(host.textContent).toContain("Se usa la sugerencia de zona horaria durante esta sesión");
            expect(host.textContent).toContain("podría reaparecer al recargar");
            expect(host.querySelector(".day-start-place-line")?.textContent).toContain("Denver, Colorado");
            expect(localStorage.getItem(DAY_START_CITY_STORAGE_KEY)).toBe("buenos-aires");
            expect(Array.from(host.querySelectorAll("button")).some((button) => button.textContent?.includes("Recuperar referencia automática"))).toBe(true);
        } finally {
            removeItem.mockRestore();
        }
    });

    it("pide ubicación solo al pulsar, propone un punto público y guarda únicamente la ciudad confirmada", () => {
        let success: PositionCallback | undefined;
        const geolocationRequest = jest.fn((onSuccess: PositionCallback) => { success = onSuccess; });
        Object.defineProperty(navigator, "geolocation", {
            configurable: true,
            value: { getCurrentPosition: geolocationRequest },
        });
        mount(() => "America/Ciudad_Juarez");
        expect(geolocationRequest).not.toHaveBeenCalled();
        clickButton("Detectar mi ciudad");
        expect(geolocationRequest).toHaveBeenCalledTimes(1);
        act(() => success?.(successfulPosition(-34.6037, -58.3816, 900)));
        expect(host.textContent).toContain("Referencia pública cercana: Buenos Aires, Argentina");
        expect(host.textContent).toContain("las coordenadas originales del dispositivo se descartan");
        expect(host.querySelector(".day-start-place-line")?.textContent).toContain("Ciudad Juárez");
        clickButton("Confirmar ciudad y guardar");
        expect(host.querySelector(".day-start-place-line")?.textContent).toContain("Buenos Aires, Argentina");
        expect(localStorage.getItem(DAY_START_CITY_STORAGE_KEY)).toBe("buenos-aires");
        expect(localStorage.getItem(DAY_START_CITY_STORAGE_KEY)).not.toContain("-34.6037");
        expect(host.textContent).not.toContain("-58.3816");
    });

    it("si storage está bloqueado, usa la ciudad solo en sesión y ofrece volver a la referencia automática", () => {
        const setItem = jest.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("denied"); });
        try {
            mount(() => "America/Denver");
            clickButton("Elegir otra ciudad");
            chooseCity("buenos-aires");
            clickButton("Confirmar ciudad");
            expect(host.textContent).toContain("Se usará Buenos Aires, Argentina durante esta sesión");
            expect(host.querySelector(".day-start-reference-summary")?.textContent).toContain("(temporal)");
            expect(host.querySelector(".day-start-reference-summary")?.textContent).not.toContain("guardada");
            expect(Array.from(host.querySelectorAll("button")).some((button) => button.textContent?.includes("Recuperar referencia automática"))).toBe(true);
        } finally {
            setItem.mockRestore();
        }
    });

    it("descarta una respuesta geográfica tardía si el lector elige y confirma otra ciudad", () => {
        let success: PositionCallback | undefined;
        Object.defineProperty(navigator, "geolocation", {
            configurable: true,
            value: { getCurrentPosition: (onSuccess: PositionCallback) => { success = onSuccess; } },
        });
        mount(() => "America/Denver");
        clickButton("Detectar mi ciudad");
        clickButton("Elegir otra ciudad");
        chooseCity("monterrey");
        clickButton("Confirmar ciudad");
        act(() => success?.(successfulPosition(19.4326, -99.1332, 10)));
        expect(host.querySelector(".day-start-place-line")?.textContent).toContain("Monterrey, Nuevo León");
        expect(host.querySelector(".day-start-place-line")?.textContent).not.toContain("Ciudad de México");
        expect(localStorage.getItem(DAY_START_CITY_STORAGE_KEY)).toBe("monterrey");
    });

    it("descarta respuestas tardías después de cancelar la elección o cerrar la experiencia", () => {
        let success: PositionCallback | undefined;
        Object.defineProperty(navigator, "geolocation", {
            configurable: true,
            value: { getCurrentPosition: (onSuccess: PositionCallback) => { success = onSuccess; } },
        });
        mount(() => "America/Denver");
        clickButton("Detectar mi ciudad");
        clickButton("Elegir otra ciudad");
        clickButton("Cancelar");
        act(() => success?.(successfulPosition(-34.6037, -58.3816, 900)));
        expect(host.querySelector(".day-start-place-line")?.textContent).toContain("Denver, Colorado");

        clickButton("Detectar mi ciudad");
        clickButton("Ocultar ventana al cielo");
        act(() => success?.(successfulPosition(-34.6037, -58.3816, 900)));
        expect(host.querySelector(".day-start-content")).toBeNull();
        expect(localStorage.getItem(DAY_START_CITY_STORAGE_KEY)).toBeNull();
    });

    it("permite coordenadas manuales solo en memoria y no reemplaza la ciudad guardada", () => {
        saveSolarCity("buenos-aires");
        mount(() => "America/Denver");
        clickButton("Elegir otra ciudad");
        clickButton("Introducir coordenadas solo esta sesión");
        const inputs = Array.from(host.querySelectorAll<HTMLInputElement>(".day-start-coordinates input"));
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
        act(() => {
            setter?.call(inputs[0], "1.87");
            inputs[0].dispatchEvent(new Event("input", { bubbles: true }));
            setter?.call(inputs[1], "-157.4");
            inputs[1].dispatchEvent(new Event("input", { bubbles: true }));
        });
        clickButton("Usar temporalmente");
        expect(host.querySelector(".day-start-place-line")?.textContent).toContain("(temporal)");
        expect(host.textContent).toContain("no se guarda ni se comparte");
        expect(Array.from(host.querySelectorAll("button")).some((button) => button.textContent?.includes("Recuperar referencia automática"))).toBe(true);
        expect(localStorage.getItem(DAY_START_CITY_STORAGE_KEY)).toBe("buenos-aires");
        expect(localStorage.getItem(DAY_START_CITY_STORAGE_KEY)).not.toContain("1.87");
        expect(localStorage.getItem(DAY_START_CITY_STORAGE_KEY)).not.toContain("-157.4");
    });
});
