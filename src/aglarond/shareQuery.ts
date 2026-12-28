import { fullYearDate } from "../Utils";
import { RivendellRulesEnum } from "../RivendellReckoning";
import { Names, Options, System, defaults, systems, setRivendellScheme, setShireScheme } from "./calendar";
import { GeneralPreferences } from "./preferences";
import { ShireSyncModelId, shireSyncModelIndices } from "./syncPreference";

/** Versioned, location-free state encoded by shareable Almanaque URLs. */
export interface CivilDateParts {
    year: number;
    /** Zero-based Gregorian month, matching Date and the calendar adapters. */
    month: number;
    day: number;
}

export interface ShareableCalendarState extends GeneralPreferences {
    /** Civil date components are serialized directly, never as a UTC instant. */
    date: CivilDateParts;
}

export const SHARE_QUERY_VERSION = 1;

const rivendellSyncIds = [
    "enderi-september-22",
    "yestare-march-25-reformed",
    "yestare-april-6",
    "boris-seventh-age",
    "enderi-march-25-southern",
] as const;

type RivendellSyncModelId = typeof rivendellSyncIds[number];
type SyncId = ShireSyncModelId | RivendellSyncModelId | "custom";

const names: readonly Names[] = ["es", "original", "quenya", "sindarin", "english", "bree", "appendixD"];
const systemsById = new Set<System>(systems.map((system) => system.id));
const shireSyncIds = Object.keys(shireSyncModelIndices) as ShireSyncModelId[];
const queryKeys = [
    "ag_v", "ag_y", "ag_m", "ag_d", "ag_system", "ag_compare", "ag_second",
    "ag_shire_sync", "ag_shire_origin", "ag_shire_rules", "ag_rivendell_sync",
    "ag_rivendell_origin", "ag_rivendell_rules", "ag_names", "ag_year_view",
    "ag_orientation", "ag_second_year_view", "ag_second_orientation",
] as const;

function isCivilDateParts(value: unknown): value is CivilDateParts {
    if (!value || typeof value !== "object") return false;
    const parts = value as Partial<CivilDateParts>;
    if (
        !Number.isInteger(parts.year) || (parts.year as number) < -275000 || (parts.year as number) > 275000
        || !Number.isInteger(parts.month) || (parts.month as number) < 0 || (parts.month as number) > 11
        || !Number.isInteger(parts.day) || (parts.day as number) < 1 || (parts.day as number) > 31
    ) return false;

    const date = fullYearDate(parts.year as number, parts.month as number, parts.day as number);
    return Number.isFinite(date.getTime())
        && date.getFullYear() === parts.year
        && date.getMonth() === parts.month
        && date.getDate() === parts.day;
}

function datePartsFromDate(date: Date): CivilDateParts | undefined {
    if (!(date instanceof Date) || !Number.isFinite(date.getTime())) return undefined;
    const parts = { year: date.getFullYear(), month: date.getMonth(), day: date.getDate() };
    return isCivilDateParts(parts) ? parts : undefined;
}

function joinDate(parts: CivilDateParts): string {
    return `${parts.year},${parts.month},${parts.day}`;
}

function parseDate(value: string | null): CivilDateParts | undefined {
    if (!value) return undefined;
    const match = /^(-?\d+),(\d{1,2}),(\d{1,2})$/.exec(value);
    if (!match) return undefined;
    const parts = { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
    return isCivilDateParts(parts) ? parts : undefined;
}

function modelIdForIndex(index: number, ids: readonly string[]): string | undefined {
    return Number.isInteger(index) && index >= 0 && index < ids.length ? ids[index] : undefined;
}

function indexForModelId(value: string | null, ids: readonly string[]): number | undefined {
    if (value === null) return undefined;
    const index = ids.indexOf(value);
    return index >= 0 ? index : undefined;
}

function validSystem(value: unknown): value is System {
    return typeof value === "string" && systemsById.has(value as System);
}

function validNames(value: unknown): value is Names {
    return typeof value === "string" && names.includes(value as Names);
}

function validRules(options: Options): boolean {
    return typeof options.traditional === "boolean"
        && (options.rivendellRules === RivendellRulesEnum.TRADITIONAL
            || options.rivendellRules === RivendellRulesEnum.REFORMED);
}

function encodeState(state: ShareableCalendarState): URLSearchParams | undefined {
    if (
        !state || !isCivilDateParts(state.date)
        || !validSystem(state.system) || !validSystem(state.second)
        || !validNames(state.names) || typeof state.compare !== "boolean"
        || typeof state.yearView !== "boolean" || typeof state.vertical !== "boolean"
        || typeof state.secondYearView !== "boolean" || typeof state.secondVertical !== "boolean"
        || !state.options || !validRules(state.options)
    ) return undefined;

    const shireSync = state.options.shireSync === -1
        ? "custom"
        : modelIdForIndex(state.options.shireSync, shireSyncIds);
    const rivendellSync = state.options.rivendellSync === -1
        ? "custom"
        : modelIdForIndex(state.options.rivendellSync, rivendellSyncIds);
    if (!shireSync || !rivendellSync) return undefined;

    const shireOrigin = shireSync === "custom" ? datePartsFromDate(state.options.shireEpoch) : undefined;
    const rivendellOrigin = rivendellSync === "custom" ? datePartsFromDate(state.options.rivendellEpoch) : undefined;
    if ((shireSync === "custom" && !shireOrigin) || (rivendellSync === "custom" && !rivendellOrigin)) {
        return undefined;
    }

    const params = new URLSearchParams();
    params.set("ag_v", String(SHARE_QUERY_VERSION));
    params.set("ag_y", String(state.date.year));
    params.set("ag_m", String(state.date.month));
    params.set("ag_d", String(state.date.day));
    params.set("ag_system", state.system);
    params.set("ag_compare", state.compare ? "1" : "0");
    params.set("ag_second", state.second);
    params.set("ag_shire_sync", shireSync);
    if (shireOrigin) params.set("ag_shire_origin", joinDate(shireOrigin));
    params.set("ag_shire_rules", state.options.traditional ? "traditional" : "gregorian");
    params.set("ag_rivendell_sync", rivendellSync);
    if (rivendellOrigin) params.set("ag_rivendell_origin", joinDate(rivendellOrigin));
    params.set("ag_rivendell_rules", state.options.rivendellRules);
    params.set("ag_names", state.names);
    params.set("ag_year_view", state.yearView ? "1" : "0");
    params.set("ag_orientation", state.vertical ? "vertical" : "horizontal");
    params.set("ag_second_year_view", state.secondYearView ? "1" : "0");
    params.set("ag_second_orientation", state.secondVertical ? "vertical" : "horizontal");
    return params;
}

function parseBoolean(value: string | null): boolean | undefined {
    if (value === "1") return true;
    if (value === "0") return false;
    return undefined;
}

function decodeState(params: URLSearchParams): ShareableCalendarState | undefined {
    if (params.get("ag_v") !== String(SHARE_QUERY_VERSION)) return undefined;
    const year = params.get("ag_y");
    const month = params.get("ag_m");
    const day = params.get("ag_d");
    if (year === null || !/^-?\d+$/.test(year) || month === null || !/^\d+$/.test(month) || day === null || !/^\d+$/.test(day)) {
        return undefined;
    }
    const civilDate = { year: Number(year), month: Number(month), day: Number(day) };
    if (!isCivilDateParts(civilDate)) return undefined;

    const system = params.get("ag_system");
    const second = params.get("ag_second");
    const namesValue = params.get("ag_names");
    const compare = parseBoolean(params.get("ag_compare"));
    const yearView = parseBoolean(params.get("ag_year_view"));
    const verticalValue = params.get("ag_orientation");
    const secondYearView = parseBoolean(params.get("ag_second_year_view"));
    const secondVerticalValue = params.get("ag_second_orientation");
    const shireSyncValue = params.get("ag_shire_sync");
    const rivendellSyncValue = params.get("ag_rivendell_sync");
    const shireRules = params.get("ag_shire_rules");
    const rivendellRules = params.get("ag_rivendell_rules");

    if (
        !validSystem(system) || !validSystem(second) || !validNames(namesValue)
        || compare === undefined || yearView === undefined || secondYearView === undefined
        || (verticalValue !== "vertical" && verticalValue !== "horizontal")
        || (secondVerticalValue !== "vertical" && secondVerticalValue !== "horizontal")
        || (shireRules !== "gregorian" && shireRules !== "traditional")
        || (rivendellRules !== RivendellRulesEnum.TRADITIONAL && rivendellRules !== RivendellRulesEnum.REFORMED)
    ) return undefined;

    let options = setRivendellScheme(setShireScheme(defaults(), 1), 0);

    if (shireSyncValue === "custom") {
        const origin = parseDate(params.get("ag_shire_origin"));
        if (!origin) return undefined;
        options = { ...options, shireSync: -1, shireEpoch: fullYearDate(origin.year, origin.month, origin.day) };
    } else {
        const index = indexForModelId(shireSyncValue, shireSyncIds);
        if (index === undefined || params.has("ag_shire_origin")) return undefined;
        options = setShireScheme(options, index);
    }

    if (rivendellSyncValue === "custom") {
        const origin = parseDate(params.get("ag_rivendell_origin"));
        if (!origin) return undefined;
        options = { ...options, rivendellSync: -1, rivendellEpoch: fullYearDate(origin.year, origin.month, origin.day) };
    } else {
        const index = indexForModelId(rivendellSyncValue, rivendellSyncIds);
        if (index === undefined || params.has("ag_rivendell_origin")) return undefined;
        options = setRivendellScheme(options, index);
    }

    options = {
        ...options,
        traditional: shireRules === "traditional",
        rivendellRules,
    };

    return {
        date: civilDate,
        options,
        names: namesValue,
        system,
        compare,
        second,
        yearView,
        vertical: verticalValue === "vertical",
        secondYearView,
        secondVertical: secondVerticalValue === "vertical",
    };
}

/** Build a share URL while preserving the app route and removing unrelated query data. */
export function createShareUrl(baseHref: string | URL, state: ShareableCalendarState): string | undefined {
    const params = encodeState(state);
    if (!params) return undefined;
    try {
        const url = baseHref instanceof URL ? new URL(baseHref.toString()) : new URL(baseHref);
        url.search = params.toString();
        return url.toString();
    } catch {
        return undefined;
    }
}

/** Decode a v1 share URL into manual civil date components and isolated view preferences. */
export function parseShareUrl(href: string | URL): ShareableCalendarState | undefined {
    try {
        const url = href instanceof URL ? href : new URL(href);
        return decodeState(url.searchParams);
    } catch {
        return undefined;
    }
}

/** Explicit marker consumed by the app when applying a decoded link. */
export const sharedQueryMode = "manual" as const;
