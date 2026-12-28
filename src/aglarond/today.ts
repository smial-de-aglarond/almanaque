import { useCallback, useEffect, useState } from "react";
export type DateQueryMode = "today" | "manual";

export interface CivilDateParts {
    year: number;
    month: number;
    day: number;
}

export interface DateTrackingState {
    today: CivilDateParts;
    query: CivilDateParts;
    mode: DateQueryMode;
}

export function civilDateParts(date: Date): CivilDateParts {
    return {
        year: date.getFullYear(),
        month: date.getMonth(),
        day: date.getDate(),
    };
}

export function civilDateFromParts(parts: CivilDateParts): Date {
    // setFullYear avoids Date's special 1900 offset for constructor years 0–99.
    const date = new Date(0);
    date.setFullYear(parts.year, parts.month, parts.day);
    date.setHours(0, 0, 0, 0);
    return date;
}

export function civilPartsKey(parts: CivilDateParts): string {
    return `${parts.year}-${parts.month}-${parts.day}`;
}

export function localCivilDate(instant: Date = new Date()): Date {
    const date = new Date(instant.getTime());
    date.setHours(0, 0, 0, 0);
    return date;
}

export function nextLocalMidnight(now: Date): Date {
    const next = new Date(now.getTime());
    next.setHours(0, 0, 0, 0);
    next.setDate(next.getDate() + 1);
    return next;
}

export function createDateTrackingState(now: Date): DateTrackingState {
    const today = civilDateParts(localCivilDate(now));
    return { today, query: today, mode: "today" };
}

export function selectManualDate(
    state: DateTrackingState,
    selected: Date | CivilDateParts
): DateTrackingState {
    return {
        ...state,
        query: selected instanceof Date ? civilDateParts(selected) : { ...selected },
        mode: "manual",
    };
}

export function updateLocalToday(
    state: DateTrackingState,
    now: Date | CivilDateParts
): DateTrackingState {
    const today = now instanceof Date
        ? civilDateParts(localCivilDate(now))
        : { ...now };
    if (civilPartsKey(today) === civilPartsKey(state.today)) return state;
    return {
        ...state,
        today,
        query: state.mode === "today" ? today : state.query,
    };
}

export function returnToToday(
    state: DateTrackingState,
    now: Date | CivilDateParts
): DateTrackingState {
    const today = now instanceof Date
        ? civilDateParts(localCivilDate(now))
        : { ...now };
    return { today, query: today, mode: "today" };
}

interface LocalTodaySnapshot {
    today: CivilDateParts;
    timeZone: string;
}

function localTimeZone(): string {
    try {
        return Intl.DateTimeFormat().resolvedOptions().timeZone || "local";
    } catch {
        return "local";
    }
}

export function useLocalToday(): {
    today: CivilDateParts;
    timeZone: string;
    refresh: () => CivilDateParts;
} {
    const [snapshot, setSnapshot] = useState<LocalTodaySnapshot>(() => ({
        today: civilDateParts(localCivilDate()),
        timeZone: localTimeZone(),
    }));

    const refresh = useCallback(() => {
        const next = civilDateParts(localCivilDate());
        const timeZone = localTimeZone();
        setSnapshot((current) =>
            civilPartsKey(current.today) === civilPartsKey(next)
                && current.timeZone === timeZone
                ? current
                : { today: next, timeZone }
        );
        return next;
    }, []);

    useEffect(() => {
        let midnightTimer: number | undefined;

        const scheduleMidnight = () => {
            if (midnightTimer !== undefined) window.clearTimeout(midnightTimer);
            const now = new Date();
            const nextMidnight = nextLocalMidnight(now);
            const delay = Math.max(1, nextMidnight.getTime() - now.getTime() + 20);
            midnightTimer = window.setTimeout(() => {
                refresh();
                scheduleMidnight();
            }, delay);
        };

        const recheck = () => {
            refresh();
            scheduleMidnight();
        };
        const onVisibilityChange = () => {
            if (document.visibilityState === "visible") recheck();
        };

        scheduleMidnight();
        const clockAndZoneWatchdog = window.setInterval(recheck, 60_000);
        window.addEventListener("focus", recheck);
        window.addEventListener("pageshow", recheck);
        document.addEventListener("visibilitychange", onVisibilityChange);

        return () => {
            if (midnightTimer !== undefined) window.clearTimeout(midnightTimer);
            window.clearInterval(clockAndZoneWatchdog);
            window.removeEventListener("focus", recheck);
            window.removeEventListener("pageshow", recheck);
            document.removeEventListener("visibilitychange", onVisibilityChange);
        };
    }, [refresh]);

    return { today: snapshot.today, timeZone: snapshot.timeZone, refresh };
}
