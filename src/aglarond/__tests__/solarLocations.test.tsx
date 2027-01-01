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
    DAY_START_REFERENCE_STORAGE_KEY,
    loadSavedSolarCity,
    loadSavedSolarReference,
    MAX_GEOLOCATION_ACCURACY_METERS,
    nearestReferenceCity,
    nearestWorldReferenceCity,
    normalizeCitySearch,
    roundSolarCoordinate,
    saveCustomSolarReference,
    saveSolarReference,
    saveSolarCity,
    searchSolarCityChoices,
    searchSolarCityChoicesAsync,
    searchSolarCities,
    WorldSolarCity,
} from "../solarLocations";

const mockWorldCatalogRows: WorldSolarCity[] = [
    { id: "geonames:3526617", name: "Xalapa de Enríquez", asciiName: "Xalapa de Enriquez", admin1: "Veracruz", countryCode: "MX", latitude: 19.527222, longitude: -96.922778, timeZone: "America/Mexico_City" },
];
jest.mock("../solarWorldCatalog.generated", () => ({ loadWorldSolarCities: async () => mockWorldCatalogRows }));

let host: HTMLDivElement;
let root: Root;
let originalGeo: PropertyDescriptor | undefined;
let oldActEnvironment: unknown;

beforeEach(() => {
    oldActEnvironment = (globalThis as any).IS_REACT_ACT_ENVIRONMENT;
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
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
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: oldActEnvironment });
});

function clickButton(label: string) {
    const button = Array.from(host.querySelectorAll<HTMLButtonElement>("button"))
        .find((item) => item.textContent?.includes(label));
    if (!button) throw new Error(`No se encontró el botón ${label}`);
    act(() => button.click());
}

async function chooseCity(id: string) {
    const search = host.querySelector<HTMLInputElement>("#day-start-city-search");
    if (!search) throw new Error("No se encontró la búsqueda de ciudades");
    const query = id === "buenos-aires" ? "Buenos Aires" : id === "monterrey" ? "Monterrey" : id;
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
    act(() => {
        setter?.call(search, query);
        search.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await act(async () => {
        await import("../solarWorldCatalog.generated");
        await Promise.resolve();
        await Promise.resolve();
    });
    const select = host.querySelector<HTMLSelectElement>("#day-start-city-select");
    if (!select) throw new Error("No se encontró el selector de ciudad");
    act(() => {
        Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value")?.set?.call(select, id);
        select.dispatchEvent(new Event("change", { bubbles: true }));
    });
}

function setInputValue(selector: string, value: string) {
    const input = host.querySelector<HTMLInputElement>(selector);
    if (!input) throw new Error(`No se encontró el campo ${selector}`);
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
    act(() => {
        setter?.call(input, value);
        input.dispatchEvent(new Event("input", { bubbles: true }));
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

    it("busca el catálogo mundial sin acentos, distingue homónimos y evita coincidencias dentro de palabras", () => {
        const world: WorldSolarCity[] = [
            { id: "geonames:1", name: "Cáceres", asciiName: "Caceres", admin1: "Extremadura", countryCode: "ES", latitude: 39.4753, longitude: -6.3724, timeZone: "Europe/Madrid" },
            { id: "geonames:2", name: "Cáceres", asciiName: "Caceres", admin1: "Minas Gerais", countryCode: "BR", latitude: -19.77, longitude: -43.85, timeZone: "America/Sao_Paulo" },
            { id: "geonames:3", name: "Camarma de Esteruelas", asciiName: "Camarma de Esteruelas", admin1: "Madrid", countryCode: "ES", latitude: 40.55, longitude: -3.37, timeZone: "Europe/Madrid" },
            { id: "geonames:4", name: "Las Palmas de Gran Canaria", asciiName: "Las Palmas de Gran Canaria", admin1: "Canary Islands", countryCode: "ES", latitude: 28.1, longitude: -15.4, timeZone: "Atlantic/Canary" },
        ];
        const caceres = searchSolarCityChoices("caceres", world);
        expect(caceres.map((city) => city.label)).toContain("Cáceres, Extremadura, España");
        expect(caceres.map((city) => city.label)).toContain("Cáceres, Minas Gerais, Brasil");
        expect(searchSolarCityChoices("teruel", world)).toHaveLength(0);
        expect(searchSolarCityChoices("canarias", world).some((city) => city.label.startsWith("Las Palmas de Gran Canaria"))).toBe(true);
        expect(searchSolarCityChoices("caceres", world, 1)).toHaveLength(1);
    });

    it("acepta búsquedas compuestas por localidad y región y conserva localidades distintas cercanas a una referencia curada", async () => {
        const xalapa: WorldSolarCity = {
            id: "geonames:3526617", name: "Xalapa de Enríquez", asciiName: "Xalapa de Enriquez", admin1: "Veracruz", countryCode: "MX",
            latitude: 19.527222, longitude: -96.922778, timeZone: "America/Mexico_City",
        };
        expect(searchSolarCityChoices("Xalapa, Veracruz", [xalapa])).toEqual([
            expect.objectContaining({ id: "geonames:3526617", label: "Xalapa de Enríquez, Veracruz, México" }),
        ]);
        expect(searchSolarCityChoices("Veracruz Xalapa", [xalapa])).toEqual([
            expect.objectContaining({ id: "geonames:3526617", label: "Xalapa de Enríquez, Veracruz, México" }),
        ]);
        expect(await searchSolarCityChoicesAsync("Xalapa Veracruz", [xalapa])).toEqual(
            searchSolarCityChoices("Xalapa Veracruz", [xalapa])
        );

        const nearbyDistinctTown: WorldSolarCity = {
            id: "geonames:900001", name: "Tlalnepantla de Baz", asciiName: "Tlalnepantla de Baz", admin1: "Estado de México", countryCode: "MX",
            latitude: 19.5401, longitude: -99.1947, timeZone: "America/Mexico_City",
        };
        expect(searchSolarCityChoices("Tlalnepantla Estado de Mexico", [nearbyDistinctTown]).map((city) => city.id))
            .toContain("geonames:900001");

        const duplicateCuratedCity: WorldSolarCity = {
            id: "geonames:900002", name: "Ciudad de México", asciiName: "Mexico City", admin1: "Distrito Federal", countryCode: "MX",
            latitude: 19.4326, longitude: -99.1332, timeZone: "America/Mexico_City",
        };
        expect(searchSolarCityChoices("Ciudad de Mexico", [duplicateCuratedCity]).map((city) => city.id))
            .not.toContain("geonames:900002");
    });

    it("conserva los homónimos globales aunque exista una coincidencia curada exacta", async () => {
        const world: WorldSolarCity[] = [
            { id: "geonames:santiago-cl", name: "Santiago", asciiName: "Santiago", admin1: "Santiago Metropolitan", countryCode: "CL", latitude: -33.4489, longitude: -70.6693, timeZone: "America/Santiago" },
            { id: "geonames:santiago-es", name: "Santiago", asciiName: "Santiago", admin1: "Galicia", countryCode: "ES", latitude: 42.8782, longitude: -8.5448, timeZone: "Europe/Madrid" },
            { id: "geonames:buenos-aires-ar", name: "Buenos Aires", asciiName: "Buenos Aires", admin1: "Buenos Aires", countryCode: "AR", latitude: -34.6037, longitude: -58.3816, timeZone: "America/Argentina/Buenos_Aires" },
            { id: "geonames:buenos-aires-br", name: "Buenos Aires", asciiName: "Buenos Aires", admin1: "Rio Grande do Sul", countryCode: "BR", latitude: -30.12, longitude: -51.54, timeZone: "America/Sao_Paulo" },
        ];

        for (const query of ["Santiago", "Buenos Aires"]) {
            const syncChoices = searchSolarCityChoices(query, world);
            const asyncChoices = await searchSolarCityChoicesAsync(query, world);
            expect(syncChoices.map((city) => city.label)).toEqual(asyncChoices?.map((city) => city.label));
            expect(syncChoices).toHaveLength(2);
        }
        expect(searchSolarCityChoices("Santiago", world).map((city) => city.label)).toEqual(expect.arrayContaining([
            "Santiago, Chile",
            expect.stringContaining("Santiago, Galicia"),
        ]));
        expect(searchSolarCityChoices("Buenos Aires", world).map((city) => city.label)).toEqual(expect.arrayContaining([
            "Buenos Aires, Argentina",
            expect.stringContaining("Buenos Aires, Rio Grande do Sul"),
        ]));
    });

    it("permite buscar por país y muestra sus localidades de referencia", async () => {
        const portugal: WorldSolarCity[] = [
            { id: "geonames:lisboa", name: "Lisboa", asciiName: "Lisboa", admin1: "Lisboa", countryCode: "PT", latitude: 38.7223, longitude: -9.1393, timeZone: "Europe/Lisbon", population: 500_000 },
            { id: "geonames:porto", name: "Porto", asciiName: "Porto", admin1: "Porto", countryCode: "PT", latitude: 41.1579, longitude: -8.6291, timeZone: "Europe/Lisbon", population: 200_000 },
            { id: "geonames:portugal-cove", name: "Portugal Cove-St. Philip's", asciiName: "Portugal Cove-St. Philip's", admin1: "Newfoundland and Labrador", countryCode: "CA", latitude: 47.622, longitude: -52.84, timeZone: "America/St_Johns", population: 10_000 },
            ...Array.from({ length: 14 }, (_, index): WorldSolarCity => ({
                id: `geonames:portugal-small-${index}`, name: `Aldeia ${index}`, asciiName: `Aldeia ${index}`, admin1: "Lisboa", countryCode: "PT",
                latitude: 39 + index / 100, longitude: -9 + index / 100, timeZone: "Europe/Lisbon", population: 100 + index,
            })),
        ];
        const choices = searchSolarCityChoices("Portugal", portugal);
        expect(choices.map((city) => city.label)).toEqual(expect.arrayContaining([
            expect.stringContaining("Lisboa"),
            expect.stringContaining("Porto"),
        ]));
        expect(choices.slice(0, 2).map((city) => city.label)).toEqual(expect.arrayContaining([expect.stringContaining("Lisboa"), expect.stringContaining("Porto")]));
        expect(await searchSolarCityChoicesAsync("Portugal", portugal)).toEqual(choices);
    });

    it("resuelve búsquedas globales sin bloquear el hilo y cancela consultas obsoletas", async () => {
        const xalapa: WorldSolarCity = {
            id: "geonames:3526617", name: "Xalapa de Enríquez", asciiName: "Xalapa de Enriquez", admin1: "Veracruz", countryCode: "MX",
            latitude: 19.527222, longitude: -96.922778, timeZone: "America/Mexico_City",
        };
        const world = Array.from({ length: 6_002 }, (_, index) => ({ ...xalapa, id: `geonames:${index}`, name: `Ciudad ${index}` }));
        world[6_001] = xalapa;
        let cancelled = false;
        const pending = searchSolarCityChoicesAsync("xalapa", world, 12, () => cancelled);
        cancelled = true;
        expect(await pending).toBeUndefined();
        expect(await searchSolarCityChoicesAsync("xalapa", [xalapa])).toEqual([
            expect.objectContaining({ id: "geonames:3526617", label: "Xalapa de Enríquez, Veracruz, México" }),
        ]);
    });

    it("busca Xalapa fuera de la lista destacada y conserva los umbrales geográficos", () => {
        const xalapa: WorldSolarCity = {
            id: "geonames:3526617", name: "Xalapa de Enríquez", asciiName: "Xalapa de Enriquez", admin1: "Veracruz", countryCode: "MX",
            latitude: 19.527222, longitude: -96.922778, timeZone: "America/Mexico_City",
        };
        expect(searchSolarCityChoices("xalapa", [xalapa]).map((city) => city.id)).toContain("geonames:3526617");
        const nearby = nearestWorldReferenceCity(19.5273, -96.9227, 20, [xalapa]);
        expect(nearby.ok && nearby.city.label).toBe("Xalapa de Enríquez, Veracruz, México");
        expect(nearestWorldReferenceCity(19.5273, -96.9227, MAX_GEOLOCATION_ACCURACY_METERS + 1, [xalapa])).toEqual({ ok: false, reason: "imprecise" });
        expect(nearestWorldReferenceCity(-20, -140, 10, [xalapa])).toEqual({ ok: false, reason: "no-nearby-city" });
    });

    it("detecta la localidad mundial más cercana antes que una referencia curada más distante", () => {
        const laPlata: WorldSolarCity = {
            id: "geonames:3432043", name: "La Plata", asciiName: "La Plata", admin1: "Buenos Aires", countryCode: "AR",
            latitude: -34.92126, longitude: -57.95442, timeZone: "America/Argentina/Buenos_Aires",
        };
        const result = nearestWorldReferenceCity(-34.92126, -57.95442, 10, [laPlata]);
        expect(result).toMatchObject({ ok: true, city: { id: "geonames:3432043", label: "La Plata, Buenos Aires, Argentina" }, distanceKm: 0 });
    });

    it("versiona preferencias personales, redondea coordenadas y valida el nombre, rango y zona", () => {
        expect(roundSolarCoordinate(19.527222)).toBe(19.5);
        expect(roundSolarCoordinate(-96.922778)).toBe(-96.9);
        expect(roundSolarCoordinate(-0.01)).toBe(0);
        expect(saveCustomSolarReference({ latitude: 19.527222, longitude: -96.922778, timeZone: "America/Mexico_City", name: " Xalapa\n<script>" })).toBe(true);
        const raw = localStorage.getItem(DAY_START_REFERENCE_STORAGE_KEY) || "";
        expect(raw).toContain("Xalapa <script>");
        expect(raw).toContain("19.5");
        expect(raw).toContain("-96.9");
        expect(raw).not.toContain("19.527222");
        expect(raw).not.toContain("-96.922778");
        expect(loadSavedSolarReference()?.place).toMatchObject({ id: "coordenadas-personalizadas", label: "Xalapa <script>", latitude: 19.5, longitude: -96.9, timeZone: "America/Mexico_City" });
        expect(saveCustomSolarReference({ latitude: 91, longitude: 0, timeZone: "UTC" })).toBe(false);
        expect(saveCustomSolarReference({ latitude: 0, longitude: 0, timeZone: "Not/A_Zone" })).toBe(false);
    });

    it("al guardar una localidad mundial elimina un ID v1 anterior para que no reaparezca tras corrupción", () => {
        localStorage.setItem(DAY_START_CITY_STORAGE_KEY, "buenos-aires");
        const city: WorldSolarCity = {
            id: "geonames:3526617", name: "Xalapa de Enríquez", asciiName: "Xalapa de Enriquez", admin1: "Veracruz", countryCode: "MX",
            latitude: 19.5272, longitude: -96.9228, timeZone: "America/Mexico_City",
        };
        const saved = searchSolarCityChoices("xalapa", [city])[0];
        expect(saved).toBeDefined();
        expect(saveSolarReference(saved!)).toBe(true);
        expect(localStorage.getItem(DAY_START_CITY_STORAGE_KEY)).toBeNull();
        expect(loadSavedSolarReference()?.place.id).toBe("geonames:3526617");
        localStorage.setItem(DAY_START_REFERENCE_STORAGE_KEY, "{corrupto");
        expect(loadSavedSolarReference()).toBeUndefined();
    });

    it("migra el ID v1, conserva su respaldo ante v2 corrupto y limpia ambas claves", () => {
        localStorage.setItem(DAY_START_CITY_STORAGE_KEY, "buenos-aires");
        expect(loadSavedSolarReference()?.place.id).toBe("buenos-aires");
        expect(localStorage.getItem(DAY_START_REFERENCE_STORAGE_KEY)).toContain("buenos-aires");
        localStorage.setItem(DAY_START_REFERENCE_STORAGE_KEY, "{corrupto");
        expect(loadSavedSolarReference()?.place.id).toBe("buenos-aires");
        expect(clearSavedSolarCity()).toBe(true);
        expect(localStorage.getItem(DAY_START_REFERENCE_STORAGE_KEY)).toBeNull();
        expect(localStorage.getItem(DAY_START_CITY_STORAGE_KEY)).toBeNull();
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
        localStorage.removeItem(DAY_START_REFERENCE_STORAGE_KEY);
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

    it("carga bajo demanda el catálogo y muestra Xalapa al buscarla en el selector", async () => {
        mount(() => "America/Denver");
        expect(host.querySelector("#day-start-city-search")).toBeNull();
        clickButton("Elegir otra ciudad");
        setInputValue("#day-start-city-search", "Xalapa");
        await act(async () => {
            await import("../solarWorldCatalog.generated");
            for (let attempt = 0; attempt < 100; attempt += 1) {
                const options = Array.from(host.querySelectorAll<HTMLOptionElement>("#day-start-city-select option"));
                if (options.some((option) => option.textContent?.includes("Xalapa de Enríquez"))) break;
                await new Promise((resolve) => setTimeout(resolve, 20));
            }
        });
        const option = Array.from(host.querySelectorAll<HTMLOptionElement>("#day-start-city-select option"))
            .find((item) => item.textContent?.includes("Xalapa de Enríquez"));
        expect(option?.textContent).toContain("Veracruz, México");
        expect(option?.value).toBe("geonames:3526617");
    }, 15_000);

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
        expect(host.textContent).toContain("Esta ciudad se guarda como referencia pública en el almacenamiento local de este dispositivo");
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

    it("pide ubicación solo al pulsar, propone un punto público y guarda únicamente la ciudad confirmada", async () => {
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
        await act(async () => {
            await import("../solarWorldCatalog.generated");
            await Promise.resolve();
            await Promise.resolve();
        });
        expect(host.textContent).toContain("Referencia pública cercana: Buenos Aires, Argentina");
        expect(host.textContent).toContain("las coordenadas originales del dispositivo se descartan");
        expect(host.querySelector(".day-start-place-line")?.textContent).toContain("Ciudad Juárez");
        clickButton("Confirmar ciudad y guardar");
        expect(host.querySelector(".day-start-place-line")?.textContent).toContain("Buenos Aires, Argentina");
        expect(localStorage.getItem(DAY_START_CITY_STORAGE_KEY)).toBe("buenos-aires");
        expect(localStorage.getItem(DAY_START_CITY_STORAGE_KEY)).not.toContain("-34.6037");
        expect(host.textContent).not.toContain("-58.3816");
    });

    it("si storage está bloqueado, usa la ciudad solo en sesión y ofrece volver a la referencia automática", async () => {
        const setItem = jest.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("denied"); });
        try {
            mount(() => "America/Denver");
            clickButton("Elegir otra ciudad");
            await chooseCity("buenos-aires");
            clickButton("Confirmar ciudad");
            expect(host.textContent).toContain("Se usará Buenos Aires, Argentina durante esta sesión");
            expect(host.querySelector(".day-start-reference-summary")?.textContent).toContain("(temporal)");
            expect(host.querySelector(".day-start-reference-summary")?.textContent).not.toContain("guardada");
            expect(Array.from(host.querySelectorAll("button")).some((button) => button.textContent?.includes("Recuperar referencia automática"))).toBe(true);
        } finally {
            setItem.mockRestore();
        }
    });

    it("descarta una respuesta geográfica tardía si el lector elige y confirma otra ciudad", async () => {
        let success: PositionCallback | undefined;
        Object.defineProperty(navigator, "geolocation", {
            configurable: true,
            value: { getCurrentPosition: (onSuccess: PositionCallback) => { success = onSuccess; } },
        });
        mount(() => "America/Denver");
        clickButton("Detectar mi ciudad");
        clickButton("Elegir otra ciudad");
        await chooseCity("monterrey");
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

    it("permite coordenadas manuales solo esta sesión y no reemplaza la preferencia guardada", () => {
        saveSolarCity("buenos-aires");
        mount(() => "America/Denver");
        clickButton("Elegir otra ciudad");
        clickButton("Introducir o fijar coordenadas");
        const latitudeInput = host.querySelector<HTMLInputElement>("#day-start-custom-latitude")!;
        const longitudeInput = host.querySelector<HTMLInputElement>("#day-start-custom-longitude")!;
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
        act(() => {
            setter?.call(latitudeInput, "1.87");
            latitudeInput.dispatchEvent(new Event("input", { bubbles: true }));
            setter?.call(longitudeInput, "-157.4");
            longitudeInput.dispatchEvent(new Event("input", { bubbles: true }));
        });
        clickButton("Usar solo esta sesión");
        expect(host.querySelector(".day-start-place-line")?.textContent).toContain("(temporal)");
        expect(host.textContent).toContain("no se ha guardado");
        expect(Array.from(host.querySelectorAll("button")).some((button) => button.textContent?.includes("Recuperar referencia automática"))).toBe(true);
        expect(localStorage.getItem(DAY_START_CITY_STORAGE_KEY)).toBe("buenos-aires");
        expect(localStorage.getItem(DAY_START_CITY_STORAGE_KEY)).not.toContain("1.87");
        expect(localStorage.getItem(DAY_START_CITY_STORAGE_KEY)).not.toContain("-157.4");
        expect(localStorage.getItem(DAY_START_REFERENCE_STORAGE_KEY)).toContain("buenos-aires");
    });

    it("guarda coordenadas introducidas tras confirmación, las recupera al recargar y permite editarlas o borrarlas", async () => {
        mount(() => "America/Denver");
        clickButton("Elegir otra ciudad");
        clickButton("Introducir o fijar coordenadas");
        setInputValue("#day-start-custom-name", "Mi observatorio");
        setInputValue("#day-start-custom-latitude", "31.6904");
        setInputValue("#day-start-custom-longitude", "-106.4245");
        setInputValue("#day-start-custom-timezone", "America/Denver");
        clickButton("Guardar referencia solar");
        expect(host.querySelector(".day-start-place-line")?.textContent).toContain("Mi observatorio");
        const stored = JSON.parse(localStorage.getItem(DAY_START_REFERENCE_STORAGE_KEY) || "{}") as Record<string, unknown>;
        expect(stored).toMatchObject({ version: 2, kind: "custom", name: "Mi observatorio", latitude: 31.7, longitude: -106.4, timeZone: "America/Denver" });
        expect(localStorage.getItem(DAY_START_CITY_STORAGE_KEY)).toBeNull();

        act(() => root.unmount());
        host.innerHTML = "";
        root = createRoot(host);
        mount(() => "America/Argentina/Buenos_Aires");
        expect(host.querySelector(".day-start-place-line")?.textContent).toContain("Mi observatorio (confirmada)");
        expect(host.querySelector(".day-start-place-line")?.textContent).toContain("America/Denver");
        clickButton("Editar referencia personalizada");
        expect(host.querySelector<HTMLInputElement>("#day-start-custom-name")?.value).toBe("Mi observatorio");
        setInputValue("#day-start-custom-name", "Observatorio nuevo");
        clickButton("Guardar referencia solar");
        expect(loadSavedSolarReference()?.place.label).toBe("Observatorio nuevo");
        clickButton("Eliminar referencia guardada");
        expect(localStorage.getItem(DAY_START_REFERENCE_STORAGE_KEY)).toBeNull();
        expect(host.querySelector(".day-start-place-line")?.textContent).toContain("Buenos Aires, Argentina");
    });

    it("ofrece guardar coordenadas redondeadas al no encontrar localidad mundial cercana", async () => {
        let success: PositionCallback | undefined;
        Object.defineProperty(navigator, "geolocation", {
            configurable: true,
            value: { getCurrentPosition: (onSuccess: PositionCallback) => { success = onSuccess; } },
        });
        mount(() => "Pacific/Honolulu");
        clickButton("Detectar mi ciudad");
        act(() => success?.(successfulPosition(4.1234, -131.9876, 20)));
        await act(async () => {
            for (let attempt = 0; attempt < 100 && !host.querySelector("#day-start-custom-latitude"); attempt += 1) {
                await new Promise((resolve) => setTimeout(resolve, 50));
            }
        });
        expect(host.textContent).toContain("No se identificó una ciudad");
        expect(localStorage.getItem(DAY_START_REFERENCE_STORAGE_KEY)).toBeNull();
        expect(host.querySelector<HTMLInputElement>("#day-start-custom-latitude")?.value).toBe("4.1");
        expect(host.querySelector<HTMLInputElement>("#day-start-custom-longitude")?.value).toBe("-132");
        expect(host.textContent).not.toContain("4.1234");
        expect(host.textContent).not.toContain("-131.9876");
        setInputValue("#day-start-custom-name", "Mi referencia");
        clickButton("Guardar referencia solar");
        const stored = localStorage.getItem(DAY_START_REFERENCE_STORAGE_KEY) || "";
        expect(stored).toContain("Mi referencia");
        expect(stored).toContain("4.1");
        expect(stored).toContain("-132");
        expect(stored).not.toContain("4.1234");
        expect(stored).not.toContain("-131.9876");
        expect(stored).toContain("Pacific/Honolulu");
        expect(window.location.href).not.toContain("4.1");
    }, 15_000);
});
