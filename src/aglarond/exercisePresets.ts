/** Reproducible editorial starting states. Calendar calculations remain in the original engine. */
export interface ExercisePreset {
    id: string;
    view: string;
    returnSegment: string;
    date?: string;
    shireSyncScheme?: number;
    calendarRules?: number;
    event?: "elf-new-year" | "rethe-8" | "rethe-24";
    timeOfDay?: 0 | 1 | 2;
}

export const exercisePresets: Record<string, ExercisePreset> = {
    "comarca-2025": { id: "comarca-2025", view: "comarca-anual", returnSegment: "guia-4", date: "2025-07-01" },
    "comarca-2024": { id: "comarca-2024", view: "comarca-anual", returnSegment: "guia-4", date: "2024-07-01" },
    "comienzo-dia": { id: "comienzo-dia", view: "simulacion", returnSegment: "guia-7", calendarRules: 2, event: "elf-new-year", timeOfDay: 1 },
    "yule-23": { id: "yule-23", view: "comparador", returnSegment: "guia-8", date: "2026-01-01", shireSyncScheme: 1 },
    "yule-25": { id: "yule-25", view: "comparador", returnSegment: "guia-8", date: "2026-01-01", shireSyncScheme: 2 },
    "elfico-2020": { id: "elfico-2020", view: "nuevo-elfico", returnSegment: "guia-9", calendarRules: 2, event: "elf-new-year", timeOfDay: 1 },
    "elfico-beda": { id: "elfico-beda", view: "nuevo-elfico", returnSegment: "guia-9", calendarRules: 6, event: "elf-new-year", timeOfDay: 1 },
    "luna-rethe-8": { id: "luna-rethe-8", view: "simulacion", returnSegment: "cuaderno-10", calendarRules: 2, event: "rethe-8", timeOfDay: 1 },
    "luna-rethe-24": { id: "luna-rethe-24", view: "simulacion", returnSegment: "cuaderno-10", calendarRules: 2, event: "rethe-24", timeOfDay: 1 },
};

export function workshopRoute(route: string): { view: string; returnSegment?: string; preset?: ExercisePreset } {
    const [page, view = "comparador", returnSegment, presetId] = route.replace(/^#/, "").split("/");
    const validReturn = /^(guia-[1-9]|cuaderno-1[0-2])$/.test(returnSegment || "") ? returnSegment : undefined;
    const candidate = presetId ? exercisePresets[presetId] : undefined;
    return {
        view: page === "taller" ? view : "comparador",
        returnSegment: validReturn,
        preset: candidate && candidate.view === view && candidate.returnSegment === validReturn ? candidate : undefined,
    };
}

export function presetDate(value?: string): Date | undefined {
    if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
    const [year, month, day] = value.split("-").map(Number);
    const date = new Date(year, month - 1, day);
    return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day ? date : undefined;
}
