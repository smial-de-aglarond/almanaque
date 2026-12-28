import { Options, setShireScheme } from "./calendar";

export const SHIRE_SYNC_STORAGE_KEY = "aglarond.shire-sync";

export const DEFAULT_SHIRE_SYNC_ID = "appendix-d" as const;

export const shireSyncModelIndices = {
    "north-solstice": 0,
    "appendix-d": 1,
    "christmas-new-year": 2,
    "south-solstice": 3,
} as const;

export type ShireSyncModelId = keyof typeof shireSyncModelIndices;

const idByIndex: readonly ShireSyncModelId[] = [
    "north-solstice",
    "appendix-d",
    "christmas-new-year",
    "south-solstice",
];

const indexById: Readonly<Record<ShireSyncModelId, number>> =
    shireSyncModelIndices;

const defaultIndex = indexById[DEFAULT_SHIRE_SYNC_ID];

type PreferenceStorage = Pick<Storage, "getItem" | "setItem">;

function getStorage(storage?: PreferenceStorage): PreferenceStorage {
    if (storage) return storage;
    if (typeof window === "undefined") {
        throw new Error("El almacenamiento del navegador no está disponible.");
    }
    return window.localStorage;
}

function getModelIndex(value: string): number | undefined {
    if (Object.prototype.hasOwnProperty.call(indexById, value)) {
        return indexById[value as ShireSyncModelId];
    }

    // Migrate numeric values written by the interrupted, unpublished beta.
    if (/^[0-3]$/.test(value)) return Number(value);
    return undefined;
}

export function loadShireSync(storage?: PreferenceStorage): number {
    try {
        const target = getStorage(storage);
        const value = target.getItem(SHIRE_SYNC_STORAGE_KEY);
        if (value === null) return defaultIndex;

        const index = getModelIndex(value);
        if (index === undefined) return defaultIndex;

        // Normalize legacy indices to stable IDs when storage permits it.
        if (value !== idByIndex[index]) {
            try {
                target.setItem(SHIRE_SYNC_STORAGE_KEY, idByIndex[index]);
            } catch {
                // A valid preference can still be used when writes are blocked.
            }
        }
        return index;
    } catch {
        return defaultIndex;
    }
}

export function saveShireSync(index: number, storage?: PreferenceStorage): void {
    const id = Number.isInteger(index) ? idByIndex[index] : undefined;
    if (!id) return; // Custom origins remain session-local in this phase.

    try {
        getStorage(storage).setItem(SHIRE_SYNC_STORAGE_KEY, id);
    } catch {
        // Restricted storage must not prevent calendar use.
    }
}

export function restoreDefaultShireSync(options: Options): Options {
    return setShireScheme(options, defaultIndex);
}
