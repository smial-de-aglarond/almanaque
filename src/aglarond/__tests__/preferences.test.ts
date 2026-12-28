import { it, expect } from "@jest/globals";
import { RivendellRulesEnum } from "../../RivendellReckoning";
import { fullYearDate } from "../../Utils";
import { defaults } from "../calendar";
import {
    GENERAL_PREFERENCES_STORAGE_KEY,
    GENERAL_PREFERENCES_VERSION,
    GeneralPreferences,
    loadGeneralPreferences,
    resetGeneralPreferences,
    saveGeneralPreferences,
} from "../preferences";
import { SHIRE_SYNC_STORAGE_KEY } from "../syncPreference";

class MemoryStorage {
    private values = new Map<string, string>();

    constructor(initial: Record<string, string> = {}) {
        Object.entries(initial).forEach(([key, value]) => this.values.set(key, value));
    }

    getItem(key: string): string | null {
        return this.values.get(key) ?? null;
    }

    setItem(key: string, value: string): void {
        this.values.set(key, value);
    }
}

function freshPreferences(): GeneralPreferences {
    return {
        options: defaults(),
        names: "es",
        system: "shire",
        compare: false,
        second: "rivendell",
        yearView: false,
        vertical: false,
        secondYearView: false,
        secondVertical: false,
    };
}

it("migra el ID de sincronización de Fase 1 al esquema versionado sin cambiarlo", () => {
    const storage = new MemoryStorage({
        [SHIRE_SYNC_STORAGE_KEY]: "north-solstice",
    });

    const loaded = loadGeneralPreferences(storage);
    const serialized = JSON.parse(storage.getItem(GENERAL_PREFERENCES_STORAGE_KEY)!);

    expect(loaded.options.shireSync).toBe(0);
    expect(serialized).toMatchObject({
        version: GENERAL_PREFERENCES_VERSION,
        shireSync: "north-solstice",
    });
    expect(storage.getItem(SHIRE_SYNC_STORAGE_KEY)).toBe("north-solstice");
});

it("migra índices numéricos heredados a identificadores estables", () => {
    const storage = new MemoryStorage({
        [SHIRE_SYNC_STORAGE_KEY]: "3",
    });

    expect(loadGeneralPreferences(storage).options.shireSync).toBe(3);
    expect(storage.getItem(SHIRE_SYNC_STORAGE_KEY)).toBe("south-solstice");
    expect(
        JSON.parse(storage.getItem(GENERAL_PREFERENCES_STORAGE_KEY)!).shireSync
    ).toBe("south-solstice");
});

it("guarda y restaura las preferencias válidas del esquema versionado", () => {
    const storage = new MemoryStorage();
    const preferences: GeneralPreferences = {
        options: {
            ...defaults(),
            shireSync: 3,
            rivendellSync: 2,
            traditional: true,
            rivendellRules: RivendellRulesEnum.REFORMED,
        },
        names: "sindarin",
        system: "new",
        compare: true,
        second: "kings",
        yearView: true,
        vertical: true,
        secondYearView: true,
        secondVertical: true,
    };

    saveGeneralPreferences(preferences, storage);

    const serialized = JSON.parse(storage.getItem(GENERAL_PREFERENCES_STORAGE_KEY)!);
    expect(serialized).toMatchObject({
        version: GENERAL_PREFERENCES_VERSION,
        shireSync: "south-solstice",
        rivendellSync: "yestare-april-6",
        shireRules: "traditional",
        rivendellRules: RivendellRulesEnum.REFORMED,
        names: "sindarin",
        system: "new",
        compare: true,
        second: "kings",
        yearView: true,
        orientation: "vertical",
        secondYearView: true,
        secondOrientation: "vertical",
    });
    const loaded = loadGeneralPreferences(storage);
    expect(loaded).toMatchObject({
        names: preferences.names,
        system: preferences.system,
        compare: preferences.compare,
        second: preferences.second,
        yearView: preferences.yearView,
        vertical: preferences.vertical,
        secondYearView: preferences.secondYearView,
        secondVertical: preferences.secondVertical,
        options: {
            shireSync: 3,
            rivendellSync: 2,
            traditional: true,
            rivendellRules: RivendellRulesEnum.REFORMED,
        },
    });
});

it("normaliza Quenya a Originales al guardar y al cargar", () => {
    const storage = new MemoryStorage();
    const preferences = { ...freshPreferences(), names: "quenya" as const };

    saveGeneralPreferences(preferences, storage);

    expect(JSON.parse(storage.getItem(GENERAL_PREFERENCES_STORAGE_KEY)!).names).toBe(
        "original"
    );
    expect(loadGeneralPreferences(storage).names).toBe("original");
});

it("persiste la nomenclatura recomendada del Apéndice D sin migrar preferencias anteriores", () => {
    const storage = new MemoryStorage();
    const preferences = { ...freshPreferences(), names: "appendixD" as const };

    saveGeneralPreferences(preferences, storage);

    expect(JSON.parse(storage.getItem(GENERAL_PREFERENCES_STORAGE_KEY)!).names).toBe("appendixD");
    expect(loadGeneralPreferences(storage).names).toBe("appendixD");

    const prior = new MemoryStorage({
        [GENERAL_PREFERENCES_STORAGE_KEY]: JSON.stringify({
            version: GENERAL_PREFERENCES_VERSION,
            shireSync: "appendix-d",
            rivendellSync: "enderi-september-22",
            names: "es",
        }),
    });
    expect(loadGeneralPreferences(prior).names).toBe("es");
});

it("recupera valores desconocidos y JSON corrupto con valores seguros", () => {
    const legacy = new MemoryStorage({
        [SHIRE_SYNC_STORAGE_KEY]: "north-solstice",
        [GENERAL_PREFERENCES_STORAGE_KEY]: "{bad json",
    });
    expect(loadGeneralPreferences(legacy)).toMatchObject({
        options: { shireSync: 0, traditional: false },
        names: "es",
        system: "shire",
        compare: false,
        second: "rivendell",
    });

    const unknown = new MemoryStorage({
        [SHIRE_SYNC_STORAGE_KEY]: "appendix-d",
        [GENERAL_PREFERENCES_STORAGE_KEY]: JSON.stringify({
            version: GENERAL_PREFERENCES_VERSION,
            shireSync: "not-a-model",
            rivendellSync: "unknown",
            shireRules: "unknown",
            rivendellRules: "unknown",
            names: "elvish",
            system: "unknown",
            compare: "yes",
            second: "unknown",
            yearView: "yes",
            orientation: "diagonal",
            secondYearView: null,
            secondOrientation: "diagonal",
        }),
    });
    expect(loadGeneralPreferences(unknown)).toMatchObject({
        options: { shireSync: 1, rivendellSync: 0, traditional: false },
        names: "es",
        system: "shire",
        compare: false,
        second: "rivendell",
        yearView: false,
        vertical: false,
        secondYearView: false,
        secondVertical: false,
    });
});

it("rechaza una nomenclatura corrupta aunque se convierta implícitamente a un nombre válido", () => {
    const storage = new MemoryStorage({
        [GENERAL_PREFERENCES_STORAGE_KEY]: JSON.stringify({
            version: GENERAL_PREFERENCES_VERSION,
            shireSync: "appendix-d",
            rivendellSync: "enderi-september-22",
            names: ["bree"],
        }),
    });

    expect(loadGeneralPreferences(storage).names).toBe("es");
});

it("ignora un esquema de versión desconocida y conserva el modelo heredado válido", () => {
    const storage = new MemoryStorage({
        [SHIRE_SYNC_STORAGE_KEY]: "christmas-new-year",
        [GENERAL_PREFERENCES_STORAGE_KEY]: JSON.stringify({
            version: GENERAL_PREFERENCES_VERSION + 1,
            shireSync: "appendix-d",
            system: "new",
        }),
    });

    expect(loadGeneralPreferences(storage)).toMatchObject({
        options: { shireSync: 2 },
        names: "es",
        system: "shire",
    });
});

it("persiste orígenes civiles personalizados con año cero y años negativos", () => {
    const storage = new MemoryStorage();
    const preferences = freshPreferences();
    preferences.options = {
        ...preferences.options,
        shireSync: -1,
        shireEpoch: fullYearDate(0, 1, 29),
        rivendellSync: -1,
        rivendellEpoch: fullYearDate(-44, 2, 15),
    };

    saveGeneralPreferences(preferences, storage);

    expect(JSON.parse(storage.getItem(GENERAL_PREFERENCES_STORAGE_KEY)!)).toMatchObject({
        shireSync: "custom",
        shireOrigin: { year: 0, month: 1, day: 29 },
        rivendellSync: "custom",
        rivendellOrigin: { year: -44, month: 2, day: 15 },
    });
    const loaded = loadGeneralPreferences(storage);
    expect(loaded.options.shireEpoch).toEqual(fullYearDate(0, 1, 29));
    expect(loaded.options.rivendellEpoch).toEqual(fullYearDate(-44, 2, 15));
    expect(loaded.options.shireSync).toBe(-1);
    expect(loaded.options.rivendellSync).toBe(-1);
});

it.each([
    [{ year: 2026, month: 1, day: 30 }, "February 30"],
    [{ year: 2026, month: 12, day: 1 }, "month outside range"],
    [{ year: 275001, month: 0, day: 1 }, "year outside Date range"],
    [{ year: 0, month: 1, day: 29.5 }, "fractional day"],
])("rejects an invalid custom civil origin: %s (%s)", (shireOrigin) => {
    const storage = new MemoryStorage({
        [SHIRE_SYNC_STORAGE_KEY]: "appendix-d",
        [GENERAL_PREFERENCES_STORAGE_KEY]: JSON.stringify({
            version: GENERAL_PREFERENCES_VERSION,
            shireSync: "custom",
            shireOrigin,
            rivendellSync: "enderi-september-22",
        }),
    });

    const loaded = loadGeneralPreferences(storage);
    expect(loaded.options.shireSync).toBe(1);
    expect(loaded.options.shireEpoch).toEqual(fullYearDate(0, 11, 23));
});

it("recupera valores predeterminados y no lanza errores si el almacenamiento está bloqueado", () => {
    const blocked = {
        getItem: () => {
            throw new Error("blocked");
        },
        setItem: () => {
            throw new Error("blocked");
        },
    };

    expect(loadGeneralPreferences(blocked)).toMatchObject({
        options: { shireSync: 1 },
        names: "es",
        system: "shire",
    });
    expect(() => saveGeneralPreferences(freshPreferences(), blocked)).not.toThrow();
    expect(resetGeneralPreferences(blocked).options.shireSync).toBe(1);
});

it("restablece la configuración persistente a los valores de Fase 1", () => {
    const storage = new MemoryStorage();
    const changed = freshPreferences();
    changed.options = { ...changed.options, shireSync: 0, traditional: true };
    changed.names = "bree";
    changed.system = "kings";
    changed.compare = true;
    changed.second = "new";
    changed.yearView = true;
    changed.vertical = true;
    saveGeneralPreferences(changed, storage);

    const reset = resetGeneralPreferences(storage);

    expect(reset).toMatchObject(freshPreferences());
    expect(loadGeneralPreferences(storage)).toMatchObject(freshPreferences());
    expect(storage.getItem(SHIRE_SYNC_STORAGE_KEY)).toBe("appendix-d");
});

it("guarda un modelo válido y no convierte índices arbitrarios en orígenes personalizados", () => {
    const storage = new MemoryStorage();
    const preferences = freshPreferences();
    preferences.options = {
        ...preferences.options,
        shireSync: 99,
        rivendellSync: -8,
    };

    saveGeneralPreferences(preferences, storage);

    expect(JSON.parse(storage.getItem(GENERAL_PREFERENCES_STORAGE_KEY)!)).toMatchObject({
        shireSync: "appendix-d",
        rivendellSync: "enderi-september-22",
    });
    expect(loadGeneralPreferences(storage).options).toMatchObject({
        shireSync: 1,
        rivendellSync: 0,
    });

    const invalidCustomStorage = new MemoryStorage();
    const invalidCustom = freshPreferences();
    invalidCustom.options = {
        ...invalidCustom.options,
        shireSync: -1,
        shireEpoch: new Date(Number.NaN),
        rivendellSync: -1,
        rivendellEpoch: new Date(Number.NaN),
    };
    saveGeneralPreferences(invalidCustom, invalidCustomStorage);
    expect(
        JSON.parse(invalidCustomStorage.getItem(GENERAL_PREFERENCES_STORAGE_KEY)!)
    ).toMatchObject({
        shireSync: "appendix-d",
        rivendellSync: "enderi-september-22",
    });
});
