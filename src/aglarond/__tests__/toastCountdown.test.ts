import { expect, it } from "@jest/globals";
import { getToastCountdownState } from "../ToastCountdown";

function wallClockAt(instant: number, timeZone: string): Date {
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hourCycle: "h23",
    }).formatToParts(new Date(instant));
    const value = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((part) => part.type === type)?.value);
    return new Date(value("year"), value("month") - 1, value("day"), value("hour"), value("minute"), value("second"));
}

it("muestra el módulo desde el inicio del 1 de enero y cuenta al brindis local", () => {
    process.env.TZ = "America/Ciudad_Juarez";
    const state = getToastCountdownState(new Date(2027, 0, 1, 0, 0, 0, 0));
    expect(state.activeWindow).toBe(true);
    expect(state.isToastTime).toBe(false);
    expect(state.target.getHours()).toBe(21);
    expect(state.remainingMs).toBe(2 * 86400000 + 21 * 3600000);
});

it("no anuncia el brindis antes de su primer año documentado y apunta a 2003", () => {
    process.env.TZ = "America/Ciudad_Juarez";
    const beforeOrigin = getToastCountdownState(new Date(2002, 0, 1, 0, 0, 0, 0));
    const beforeOriginToastTime = getToastCountdownState(new Date(2002, 0, 3, 21, 0, 0, 0));
    const originWindow = getToastCountdownState(new Date(2003, 0, 1, 0, 0, 0, 0));
    const firstToastEve = getToastCountdownState(new Date(2003, 0, 3, 20, 59, 59, 999));
    const firstToast = getToastCountdownState(new Date(2003, 0, 3, 21, 0, 0, 0));
    const afterFirstToastWindow = getToastCountdownState(new Date(2003, 0, 4, 0, 0, 0, 0));

    expect(beforeOrigin.activeWindow).toBe(false);
    expect(beforeOrigin.isToastTime).toBe(false);
    expect(beforeOrigin.target.getFullYear()).toBe(2003);
    expect(beforeOrigin.target.getMonth()).toBe(0);
    expect(beforeOrigin.target.getDate()).toBe(3);
    expect(beforeOrigin.target.getHours()).toBe(21);
    expect(beforeOriginToastTime.activeWindow).toBe(false);
    expect(beforeOriginToastTime.target.getFullYear()).toBe(2003);
    expect(originWindow.activeWindow).toBe(true);
    expect(originWindow.target.getFullYear()).toBe(2003);
    expect(firstToastEve.activeWindow).toBe(true);
    expect(firstToastEve.isToastTime).toBe(false);
    expect(firstToastEve.remainingMs).toBe(1);
    expect(firstToast.isToastTime).toBe(true);
    expect(firstToast.remainingMs).toBe(0);
    expect(afterFirstToastWindow.activeWindow).toBe(false);
    expect(afterFirstToastWindow.target.getFullYear()).toBe(2004);
});

it("pasa de cuenta regresiva a brindis y desaparece en la medianoche local del 4 de enero", () => {
    process.env.TZ = "America/Ciudad_Juarez";
    const before = getToastCountdownState(new Date(2027, 0, 3, 20, 59, 59, 999));
    const toast = getToastCountdownState(new Date(2027, 0, 3, 21, 0, 0, 0));
    const lastSecond = getToastCountdownState(new Date(2027, 0, 3, 23, 59, 59, 999));
    const nextDay = getToastCountdownState(new Date(2027, 0, 4, 0, 0, 0, 0));

    expect(before.activeWindow).toBe(true);
    expect(before.isToastTime).toBe(false);
    expect(before.remainingMs).toBe(1);
    expect(toast.activeWindow).toBe(true);
    expect(toast.isToastTime).toBe(true);
    expect(lastSecond.isToastTime).toBe(true);
    expect(nextDay.activeWindow).toBe(false);
    expect(nextDay.isToastTime).toBe(false);
    expect(nextDay.target.getFullYear()).toBe(2028);
    expect(nextDay.remainingMs).toBeGreaterThan(0);
});

it("usa la hora local del dispositivo sin fijar una zona horaria", () => {
    const instant = Date.UTC(2027, 0, 4, 0, 0, 0);

    const buenosAiresLocalClock = wallClockAt(instant, "America/Argentina/Buenos_Aires");
    const buenosAires = getToastCountdownState(buenosAiresLocalClock);
    expect(buenosAiresLocalClock.getHours()).toBe(21);
    expect(buenosAires.isToastTime).toBe(true);

    const juarezLocalClock = wallClockAt(instant, "America/Ciudad_Juarez");
    const ciudadJuarez = getToastCountdownState(juarezLocalClock);
    expect(juarezLocalClock.getHours()).toBe(17);
    expect(ciudadJuarez.isToastTime).toBe(false);
    expect(ciudadJuarez.activeWindow).toBe(true);
    expect(ciudadJuarez.remainingMs).toBe(4 * 3600000);
});

it("respeta el comienzo y el cierre del brindis en la hora local de España", () => {
    const previousZone = process.env.TZ;
    try {
        process.env.TZ = "Europe/Madrid";
        const before = getToastCountdownState(new Date(2027, 0, 3, 20, 59, 59, 999));
        const atToast = getToastCountdownState(new Date(2027, 0, 3, 21, 0, 0, 0));
        const nextDay = getToastCountdownState(new Date(2027, 0, 4, 0, 0, 0, 0));

        expect(before.activeWindow).toBe(true);
        expect(before.isToastTime).toBe(false);
        expect(before.remainingMs).toBe(1);
        expect(atToast.activeWindow).toBe(true);
        expect(atToast.isToastTime).toBe(true);
        expect(nextDay.activeWindow).toBe(false);
    } finally {
        if (previousZone === undefined) delete process.env.TZ;
        else process.env.TZ = previousZone;
    }
});

it("no produce una cuenta negativa y compacta apunta al siguiente brindis anual", () => {
    process.env.TZ = "America/Ciudad_Juarez";
    const after = getToastCountdownState(new Date(2027, 0, 3, 21, 0, 1, 0));
    expect(after.isToastTime).toBe(true);
    expect(after.remainingMs).toBeGreaterThan(0);
    expect(after.target.getFullYear()).toBe(2028);
});
