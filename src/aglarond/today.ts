import { useCallback, useEffect, useState } from "react";
import { dateKey } from "./calendar";

export type DateQueryMode = "today" | "manual";

export interface DateTrackingState {
    today: Date;
    query: Date;
    mode: DateQueryMode;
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
    const today = localCivilDate(now);
    return { today, query: today, mode: "today" };
}

export function selectManualDate(
    state: DateTrackingState,
    selected: Date
): DateTrackingState {
    return { ...state, query: localCivilDate(selected), mode: "manual" };
}

export function updateLocalToday(
    state: DateTrackingState,
    now: Date
): DateTrackingState {
    const today = localCivilDate(now);
    if (dateKey(today) === dateKey(state.today)) return state;
    return {
        ...state,
        today,
        query: state.mode === "today" ? today : state.query,
    };
}

export function returnToToday(
    state: DateTrackingState,
    now: Date
): DateTrackingState {
    const today = localCivilDate(now);
    return { today, query: today, mode: "today" };
}

export function useLocalToday(): { today: Date; refresh: () => Date } {
    const [today, setToday] = useState(() => localCivilDate());

    const refresh = useCallback(() => {
        const next = localCivilDate();
        setToday((current) =>
            dateKey(current) === dateKey(next) ? current : next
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

    return { today, refresh };
}
