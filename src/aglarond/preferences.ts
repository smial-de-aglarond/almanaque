import { fullYearDate } from "../Utils";
import { RivendellRulesEnum } from "../RivendellReckoning";
import {
    Names,
    Options,
    System,
    defaults,
    setRivendellScheme,
    setShireScheme,
    systems,
} from "./calendar";
import {
    SHIRE_SYNC_STORAGE_KEY,
    ShireSyncModelId,
    loadShireSync,
    saveShireSync,
    shireSyncModelIndices,
} from "./syncPreference";

export const GENERAL_PREFERENCES_STORAGE_KEY = "aglarond.preferences";
export const GENERAL_PREFERENCES_VERSION = 2;

const shireIds: readonly ShireSyncModelId[] = [
    "north-solstice",
    "appendix-d",
    "christmas-new-year",
    "south-solstice",
];

const rivendellIds = [
    "enderi-september-22",
    "yestare-march-25-reformed",
    "yestare-april-6",
    "boris-seventh-age",
    "enderi-march-25-southern",
] as const;

type CivilDateParts = { year: number; month: number; day: number };
type PanelOrientation = "horizontal" | "vertical";

export interface GeneralPreferences {
    options: Options;
    names: Names;
    system: System;
    compare: boolean;
    second: System;
    yearView: boolean;
    vertical: boolean;
    secondYearView: boolean;
    secondVertical: boolean;
}

interface StoredPreferencesV2 {
    version: 2;
    shireSync: string;
    shireOrigin?: CivilDateParts;
    rivendellSync: string;
    rivendellOrigin?: CivilDateParts;
    shireRules: "gregorian" | "traditional";
    rivendellRules: RivendellRulesEnum;
    names: Names;
    system: System;
    compare: boolean;
    second: System;
    yearView: boolean;
    orientation: PanelOrientation;
    secondYearView: boolean;
    secondOrientation: PanelOrientation;
}

type PreferenceStorage = Pick<Storage, "getItem" | "setItem">;

function storageOrThrow(storage?: PreferenceStorage): PreferenceStorage {
    if (storage) return storage;
    if (typeof window === "undefined") {
        throw new Error("El almacenamiento del navegador no está disponible.");
    }
    return window.localStorage;
}

function validCivilDate(value: unknown): Date | undefined {
    if (!value || typeof value !== "object") return undefined;
    const { year, month, day } = value as Partial<CivilDateParts>;
    if (
        !Number.isInteger(year)
        || !Number.isInteger(month)
        || !Number.isInteger(day)
        || (year as number) < -275000
        || (year as number) > 275000
        || (month as number) < 0
        || (month as number) > 11
        || (day as number) < 1
        || (day as number) > 31
    ) return undefined;

    const date = fullYearDate(year as number, month as number, day as number);
    return Number.isFinite(date.getTime())
        && date.getFullYear() === year
        && date.getMonth() === month
        && date.getDate() === day
        ? date
        : undefined;
}

function civilParts(date: Date): CivilDateParts {
    return {
        year: date.getFullYear(),
        month: date.getMonth(),
        day: date.getDate(),
    };
}

function validOriginParts(value: unknown): CivilDateParts | undefined {
    if (!(value instanceof Date) || !Number.isFinite(value.getTime())) {
        return undefined;
    }
    const parts = civilParts(value);
    return validCivilDate(parts) ? parts : undefined;
}

function defaultPreferences(shireSyncIndex = 1): GeneralPreferences {
    return {
        options: setShireScheme(defaults(), shireSyncIndex),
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

/** Return the current defaults without reading or writing browser storage. */
export function defaultGeneralPreferences(): GeneralPreferences {
    return defaultPreferences();
}

function validSystem(value: unknown): value is System {
    return typeof value === "string"
        && systems.some((system) => system.id === value);
}

function validNames(value: unknown): value is Names {
    return typeof value === "string"
        && ["es", "original", "quenya", "sindarin", "english", "bree", "appendixD"].includes(value);
}

function normalizeNames(value: Names): Names {
    // These legacy choices produce identical labels in all five calendars.
    return value === "quenya" ? "original" : value;
}

function indexFromId(value: unknown, ids: readonly string[]): number | undefined {
    return typeof value === "string" ? ids.indexOf(value) >= 0 ? ids.indexOf(value) : undefined : undefined;
}

function serializePreferences(preferences: GeneralPreferences): StoredPreferencesV2 {
    const { options } = preferences;
    const shireIndex = Number.isInteger(options.shireSync)
        && options.shireSync >= 0
        && options.shireSync < shireIds.length
        ? options.shireSync
        : undefined;
    const rivendellIndex = Number.isInteger(options.rivendellSync)
        && options.rivendellSync >= 0
        && options.rivendellSync < rivendellIds.length
        ? options.rivendellSync
        : undefined;
    const shireOrigin = options.shireSync === -1
        ? validOriginParts(options.shireEpoch)
        : undefined;
    const rivendellOrigin = options.rivendellSync === -1
        ? validOriginParts(options.rivendellEpoch)
        : undefined;

    return {
        version: GENERAL_PREFERENCES_VERSION,
        shireSync: shireOrigin
            ? "custom"
            : shireIds[shireIndex ?? 1],
        ...(shireOrigin ? { shireOrigin } : {}),
        rivendellSync: rivendellOrigin
            ? "custom"
            : rivendellIds[rivendellIndex ?? 0],
        ...(rivendellOrigin ? { rivendellOrigin } : {}),
        shireRules: options.traditional ? "traditional" : "gregorian",
        rivendellRules: options.rivendellRules,
        names: normalizeNames(preferences.names),
        system: preferences.system,
        compare: preferences.compare,
        second: preferences.second,
        yearView: preferences.yearView,
        orientation: preferences.vertical ? "vertical" : "horizontal",
        secondYearView: preferences.secondYearView,
        secondOrientation: preferences.secondVertical ? "vertical" : "horizontal",
    };
}

function decodePreferences(
    value: unknown,
    legacyShireIndex: number
): GeneralPreferences | undefined {
    if (!value || typeof value !== "object") return undefined;
    const stored = value as Partial<StoredPreferencesV2>;
    if (stored.version !== GENERAL_PREFERENCES_VERSION) return undefined;

    const base = defaultPreferences(legacyShireIndex);
    let options = defaults();

    const storedShireIndex = indexFromId(stored.shireSync, shireIds);
    const customShireOrigin = stored.shireSync === "custom"
        ? validCivilDate(stored.shireOrigin)
        : undefined;
    if (storedShireIndex !== undefined) {
        options = setShireScheme(options, storedShireIndex);
    } else if (customShireOrigin) {
        options = {
            ...options,
            shireSync: -1,
            shireEpoch: customShireOrigin,
        };
    } else {
        options = setShireScheme(options, legacyShireIndex);
    }

    const storedRivendellIndex = indexFromId(stored.rivendellSync, rivendellIds);
    const customRivendellOrigin = stored.rivendellSync === "custom"
        ? validCivilDate(stored.rivendellOrigin)
        : undefined;
    if (storedRivendellIndex !== undefined) {
        options = setRivendellScheme(options, storedRivendellIndex);
    } else if (customRivendellOrigin) {
        options = {
            ...options,
            rivendellSync: -1,
            rivendellEpoch: customRivendellOrigin,
        };
    }

    options = {
        ...options,
        traditional: stored.shireRules === "traditional"
            ? true
            : stored.shireRules === "gregorian" ? false : base.options.traditional,
        rivendellRules:
            stored.rivendellRules === RivendellRulesEnum.TRADITIONAL
            || stored.rivendellRules === RivendellRulesEnum.REFORMED
                ? stored.rivendellRules
                : options.rivendellRules,
    };

    return {
        options,
        names: validNames(stored.names) ? normalizeNames(stored.names) : base.names,
        system: validSystem(stored.system) ? stored.system : base.system,
        compare: typeof stored.compare === "boolean" ? stored.compare : base.compare,
        second: validSystem(stored.second) ? stored.second : base.second,
        yearView: typeof stored.yearView === "boolean" ? stored.yearView : base.yearView,
        vertical: stored.orientation === "vertical"
            ? true
            : stored.orientation === "horizontal" ? false : base.vertical,
        secondYearView: typeof stored.secondYearView === "boolean"
            ? stored.secondYearView : base.secondYearView,
        secondVertical: stored.secondOrientation === "vertical"
            ? true
            : stored.secondOrientation === "horizontal" ? false : base.secondVertical,
    };
}

export function loadGeneralPreferences(
    storage?: PreferenceStorage
): GeneralPreferences {
    try {
        const target = storageOrThrow(storage);
        const legacyValue = target.getItem(SHIRE_SYNC_STORAGE_KEY);
        const legacyShireIndex = loadShireSync(target);
        const serialized = target.getItem(GENERAL_PREFERENCES_STORAGE_KEY);

        if (serialized !== null) {
            try {
                return decodePreferences(JSON.parse(serialized), legacyShireIndex)
                    || defaultPreferences(legacyShireIndex);
            } catch {
                return defaultPreferences(legacyShireIndex);
            }
        }

        const migrated = defaultPreferences(legacyShireIndex);
        if (legacyValue !== null) saveGeneralPreferences(migrated, target);
        return migrated;
    } catch {
        return defaultPreferences();
    }
}

export function saveGeneralPreferences(
    preferences: GeneralPreferences,
    storage?: PreferenceStorage
): void {
    try {
        const target = storageOrThrow(storage);
        target.setItem(
            GENERAL_PREFERENCES_STORAGE_KEY,
            JSON.stringify(serializePreferences(preferences))
        );
        saveShireSync(preferences.options.shireSync, target);
    } catch {
        // Calendar controls stay usable when browser storage is blocked.
    }
}

export function resetGeneralPreferences(
    storage?: PreferenceStorage
): GeneralPreferences {
    const reset = defaultPreferences();
    saveGeneralPreferences(reset, storage);
    return reset;
}

export const preferenceModelIds = {
    shire: shireIds,
    rivendell: rivendellIds,
    shireSyncModelIndices,
};
