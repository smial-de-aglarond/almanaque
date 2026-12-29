import { describe, expect, it } from "@jest/globals";
import { buildSolarCycleTimeline, nextCivilMidnightAfter } from "../SolarCycleTimeline";
import { SolarEvents } from "../solarTime";

const normal = (sunrise: string, sunset: string): SolarEvents => ({
    sunrise: new Date(sunrise),
    sunset: new Date(sunset),
    condition: "normal",
});

describe("ciclo temporal solar", () => {
    it("ubica ocaso, medianoche y ahora según instantes reales, incluso después de medianoche", () => {
        const yesterday = normal("2026-12-27T07:19:00Z", "2026-12-27T16:42:00Z");
        const current = normal("2026-12-28T07:20:00Z", "2026-12-28T16:42:00Z");
        const tomorrow = normal("2026-12-29T07:20:00Z", "2026-12-29T16:43:00Z");
        const model = buildSolarCycleTimeline(new Date("2026-12-28T21:30:00Z"), "UTC", yesterday, current, tomorrow);

        expect(model).toBeDefined();
        expect(model?.start.toISOString()).toBe("2026-12-28T07:20:00.000Z");
        expect(model?.midnight.toISOString()).toBe("2026-12-29T00:00:00.000Z");
        expect(model?.nextSunrise.toISOString()).toBe("2026-12-29T07:20:00.000Z");
        expect(model?.isDaylight).toBe(false);
        expect(model?.nowPercent).toBeCloseTo(59.03, 1);
        expect(model?.sunsetPercent).toBeCloseTo(38.99, 1);
        expect(model?.midnightPercent).toBeCloseTo(69.44, 1);
    });

    it("usa il ciclo iniziato il giorno precedente quando la consultazione è prima dell'alba", () => {
        const yesterday = normal("2026-12-27T07:19:00Z", "2026-12-27T16:42:00Z");
        const current = normal("2026-12-28T07:20:00Z", "2026-12-28T16:42:00Z");
        const tomorrow = normal("2026-12-29T07:20:00Z", "2026-12-29T16:43:00Z");
        const model = buildSolarCycleTimeline(new Date("2026-12-28T03:00:00Z"), "UTC", yesterday, current, tomorrow);

        expect(model).toBeDefined();
        expect(model?.start.toISOString()).toBe("2026-12-27T07:19:00.000Z");
        expect(model?.sunset.toISOString()).toBe("2026-12-27T16:42:00.000Z");
        expect(model?.midnight.toISOString()).toBe("2026-12-28T00:00:00.000Z");
        expect(model?.nextSunrise.toISOString()).toBe("2026-12-28T07:20:00.000Z");
        expect(model?.isDaylight).toBe(false);
    });

    it("encuentra la medianoche y proporciones de una noche de 23 horas con el cambio DST de Denver", () => {
        const yesterday = normal("2027-03-12T13:20:00Z", "2027-03-13T00:30:00Z");
        const current = normal("2027-03-13T13:20:00Z", "2027-03-14T00:30:00Z");
        const tomorrow = normal("2027-03-14T12:20:00Z", "2027-03-15T00:30:00Z");
        const start = new Date("2027-03-13T13:20:00Z");
        const midnight = nextCivilMidnightAfter(start, "America/Denver");
        const model = buildSolarCycleTimeline(new Date("2027-03-14T01:00:00Z"), "America/Denver", yesterday, current, tomorrow);

        expect(midnight?.toISOString()).toBe("2027-03-14T07:00:00.000Z");
        expect(model?.midnight.toISOString()).toBe("2027-03-14T07:00:00.000Z");
        expect(model?.nextSunrise.toISOString()).toBe("2027-03-14T12:20:00.000Z");
        expect(model?.midnightPercent).toBeCloseTo((17 + 40 / 60) / 23 * 100, 5);
        expect(model?.nowPercent).toBeCloseTo((11 + 40 / 60) / 23 * 100, 5);
    });

    it("mantiene proporciones reales en el ciclo de 25 horas al atrasar el reloj en Denver", () => {
        const current = normal("2026-10-31T12:20:00Z", "2026-10-31T23:50:00Z");
        const tomorrow = normal("2026-11-01T13:20:00Z", "2026-11-02T00:50:00Z");
        const yesterday = normal("2026-10-30T12:20:00Z", "2026-10-30T23:50:00Z");
        const start = new Date("2026-10-31T12:20:00Z");
        const midnight = nextCivilMidnightAfter(start, "America/Denver");
        const model = buildSolarCycleTimeline(new Date("2026-11-01T04:00:00Z"), "America/Denver", yesterday, current, tomorrow);

        expect(midnight?.toISOString()).toBe("2026-11-01T06:00:00.000Z");
        expect(model?.nextSunrise.toISOString()).toBe("2026-11-01T13:20:00.000Z");
        expect(model?.midnightPercent).toBeCloseTo((17 + 40 / 60) / 25 * 100, 5);
        expect(model?.nowPercent).toBeCloseTo((15 + 40 / 60) / 25 * 100, 5);
    });

    it("no genera una escala en noche polar, con datos inválidos o eventos desordenados", () => {
        const polar: SolarEvents = { sunrise: null, sunset: null, condition: "polar-night" };
        const yesterday = normal("2026-12-27T07:19:00Z", "2026-12-27T16:42:00Z");
        const current = normal("2026-12-28T07:20:00Z", "2026-12-28T16:42:00Z");
        const tomorrow = normal("2026-12-29T07:20:00Z", "2026-12-29T16:43:00Z");
        expect(buildSolarCycleTimeline(new Date("2026-12-28T21:30:00Z"), "UTC", polar, polar, polar)).toBeUndefined();
        expect(buildSolarCycleTimeline(new Date("invalid"), "UTC", yesterday, current, tomorrow)).toBeUndefined();
        expect(buildSolarCycleTimeline(new Date("2026-12-28T21:30:00Z"), "UTC", yesterday, normal("2026-12-28T07:20:00Z", "2026-12-30T16:42:00Z"), tomorrow)).toBeUndefined();
    });
});
