import { describe, expect, it } from "@jest/globals";
import {
    civilDateAt,
    formatClockAt,
    formatDateAt,
    solarEventHasOccurred,
    solarEventsForCivilDate,
} from "../solarTime";

const juarez = { latitude: 31.6904, longitude: -106.4245 };
const mexicoCity = { latitude: 19.4326, longitude: -99.1332 };
const buenosAires = { latitude: -34.6037, longitude: -58.3816 };

describe("estimaciones solares locales", () => {
    it("devuelve instantes en orden y horas locales razonables para Juárez y Buenos Aires", () => {
        const juarezEvents = solarEventsForCivilDate(
            { year: 2026, month: 5, day: 21 },
            juarez.latitude,
            juarez.longitude,
            "America/Ciudad_Juarez"
        );
        const buenosAiresEvents = solarEventsForCivilDate(
            { year: 2026, month: 2, day: 18 },
            buenosAires.latitude,
            buenosAires.longitude,
            "America/Argentina/Buenos_Aires"
        );

        expect(juarezEvents.condition).toBe("normal");
        expect(juarezEvents.sunrise).not.toBeNull();
        expect(juarezEvents.sunset).not.toBeNull();
        expect(juarezEvents.sunrise!.getTime()).toBeLessThan(juarezEvents.sunset!.getTime());
        expect(formatClockAt(juarezEvents.sunrise!, "America/Ciudad_Juarez")).toMatch(/^0[4-6]:/);
        expect(formatClockAt(juarezEvents.sunset!, "America/Ciudad_Juarez")).toMatch(/^1[8-9]:|^20:/);

        expect(buenosAiresEvents.condition).toBe("normal");
        expect(formatClockAt(buenosAiresEvents.sunrise!, "America/Argentina/Buenos_Aires")).toMatch(/^0[5-8]:/);
        expect(formatClockAt(buenosAiresEvents.sunset!, "America/Argentina/Buenos_Aires")).toMatch(/^1[7-9]:/);
        expect(buenosAiresEvents.sunset!.getTime()).toBeLessThan(new Date("2026-03-19T01:00:00Z").getTime());
    });

    it("invierte la duración estacional entre hemisferios y acepta el 29 de febrero", () => {
        const juarezJune = solarEventsForCivilDate({ year: 2026, month: 5, day: 21 }, juarez.latitude, juarez.longitude, "America/Ciudad_Juarez");
        const juarezDecember = solarEventsForCivilDate({ year: 2026, month: 11, day: 21 }, juarez.latitude, juarez.longitude, "America/Ciudad_Juarez");
        const buenosAiresJune = solarEventsForCivilDate({ year: 2026, month: 5, day: 21 }, buenosAires.latitude, buenosAires.longitude, "America/Argentina/Buenos_Aires");
        const buenosAiresDecember = solarEventsForCivilDate({ year: 2026, month: 11, day: 21 }, buenosAires.latitude, buenosAires.longitude, "America/Argentina/Buenos_Aires");
        const length = (sunrise: Date | null, sunset: Date | null) => sunset!.getTime() - sunrise!.getTime();

        expect(length(juarezJune.sunrise, juarezJune.sunset)).toBeGreaterThan(length(juarezDecember.sunrise, juarezDecember.sunset));
        expect(length(buenosAiresJune.sunrise, buenosAiresJune.sunset)).toBeLessThan(length(buenosAiresDecember.sunrise, buenosAiresDecember.sunset));

        const leapDay = solarEventsForCivilDate({ year: 2028, month: 1, day: 29 }, mexicoCity.latitude, mexicoCity.longitude, "America/Mexico_City");
        expect(leapDay.condition).toBe("normal");
        expect(leapDay.sunrise).not.toBeNull();
        expect(leapDay.sunset).not.toBeNull();
    });

    it("deja que Intl aplique la zona IANA y sus cambios de horario de verano", () => {
        const before = new Date("2026-03-08T08:59:00Z");
        const after = new Date("2026-03-08T09:00:00Z");
        expect(civilDateAt(before, "America/Ciudad_Juarez")).toEqual({ year: 2026, month: 2, day: 8 });
        expect(formatClockAt(before, "America/Ciudad_Juarez")).toMatch(/01:59/);
        expect(formatClockAt(after, "America/Ciudad_Juarez")).toMatch(/03:00/);
        expect(formatClockAt(after, "America/Mexico_City")).toMatch(/03:00/);
        expect(formatDateAt(new Date("2026-03-19T03:00:00Z"), "America/Argentina/Buenos_Aires")).toContain("19 de marzo de 2026");
    });

    it("coincide con minutos de salida y puesta publicados para Juárez y Buenos Aires", () => {
        // Independent rounded reference tables (accessed 2026-12-28):
        // timeanddate.com/sun/mexico/ciudad-juarez?month=6, row 21:
        // 06:01 / 20:14; and timeanddate.com/sun/argentina/buenos-aires?month=3,
        // row 18: 06:55 / 19:07. These tables also account for refraction.
        // A three-minute allowance covers table rounding and their more detailed
        // solar model versus this documented NOAA general-equation estimate.
        const cases = [
            {
                date: { year: 2026, month: 5, day: 21 },
                place: juarez,
                zone: "America/Ciudad_Juarez",
                expectedSunrise: 6 * 60 + 1,
                expectedSunset: 20 * 60 + 14,
            },
            {
                date: { year: 2026, month: 2, day: 18 },
                place: buenosAires,
                zone: "America/Argentina/Buenos_Aires",
                expectedSunrise: 6 * 60 + 55,
                expectedSunset: 19 * 60 + 7,
            },
        ];
        const clockMinutes = (instant: Date, zone: string) => {
            const [hour, minute] = formatClockAt(instant, zone).split(":").map(Number);
            return hour * 60 + minute;
        };

        for (const entry of cases) {
            const result = solarEventsForCivilDate(entry.date, entry.place.latitude, entry.place.longitude, entry.zone);
            expect(result.condition).toBe("normal");
            expect(result.sunrise).not.toBeNull();
            expect(result.sunset).not.toBeNull();
            expect(Math.abs(clockMinutes(result.sunrise!, entry.zone) - entry.expectedSunrise)).toBeLessThanOrEqual(3);
            expect(Math.abs(clockMinutes(result.sunset!, entry.zone) - entry.expectedSunset)).toBeLessThanOrEqual(3);
        }
    });

    it("mantiene salida y puesta dentro de la fecha civil local en zonas cercanas a la línea internacional", () => {
        const cases = [
            {
                name: "Apia",
                date: { year: 2026, month: 11, day: 28 },
                latitude: -13.833,
                longitude: -171.75,
                timeZone: "Pacific/Apia",
            },
            {
                name: "Kiritimati",
                date: { year: 2026, month: 11, day: 28 },
                latitude: 1.87,
                longitude: -157.4,
                timeZone: "Pacific/Kiritimati",
            },
            {
                name: "Ciudad Juárez",
                date: { year: 2026, month: 11, day: 28 },
                latitude: juarez.latitude,
                longitude: juarez.longitude,
                timeZone: "America/Ciudad_Juarez",
            },
            {
                name: "Buenos Aires",
                date: { year: 2026, month: 11, day: 28 },
                latitude: buenosAires.latitude,
                longitude: buenosAires.longitude,
                timeZone: "America/Argentina/Buenos_Aires",
            },
        ];

        for (const place of cases) {
            const result = solarEventsForCivilDate(
                place.date,
                place.latitude,
                place.longitude,
                place.timeZone
            );
            expect(result.condition).toBe("normal");
            expect(result.sunrise).not.toBeNull();
            expect(result.sunset).not.toBeNull();
            expect(civilDateAt(result.sunrise!, place.timeZone)).toEqual(place.date);
            expect(civilDateAt(result.sunset!, place.timeZone)).toEqual(place.date);
            expect(result.sunrise!.getTime()).toBeLessThan(result.sunset!.getTime());
        }
    });

    it("no crea transiciones al adaptar el filtrado local a latitudes altas", () => {
        const tromsø = { latitude: 69.6492, longitude: 18.9553 };
        expect(solarEventsForCivilDate(
            { year: 2026, month: 5, day: 21 }, tromsø.latitude, tromsø.longitude, "Europe/Oslo"
        )).toEqual({ sunrise: null, sunset: null, condition: "polar-day" });
        expect(solarEventsForCivilDate(
            { year: 2026, month: 11, day: 21 }, tromsø.latitude, tromsø.longitude, "Europe/Oslo"
        )).toEqual({ sunrise: null, sunset: null, condition: "polar-night" });
        expect(solarEventsForCivilDate(
            { year: 2026, month: 11, day: 21 }, tromsø.latitude, tromsø.longitude, "Not/A_Real_Zone"
        )).toEqual({ sunrise: null, sunset: null, condition: "invalid" });
    });

    it("no inventa eventos para día polar y rechaza coordenadas o fechas inválidas", () => {
        const polarDay = solarEventsForCivilDate({ year: 2026, month: 5, day: 21 }, 80, 0, "Etc/UTC");
        const polarNight = solarEventsForCivilDate({ year: 2026, month: 11, day: 21 }, 80, 0, "Etc/UTC");
        expect(polarDay).toEqual({ sunrise: null, sunset: null, condition: "polar-day" });
        expect(polarNight).toEqual({ sunrise: null, sunset: null, condition: "polar-night" });

        expect(solarEventsForCivilDate({ year: 2026, month: 1, day: 29 }, mexicoCity.latitude, mexicoCity.longitude, "America/Mexico_City").condition).toBe("invalid");
        expect(solarEventsForCivilDate({ year: 2026, month: 0, day: 1 }, 91, 0, "Etc/UTC").condition).toBe("invalid");
        expect(solarEventsForCivilDate({ year: 2026, month: 0, day: 1 }, 0, 181, "Etc/UTC").condition).toBe("invalid");
        expect(solarEventsForCivilDate({ year: 2200, month: 0, day: 1 }, 0, 0, "Etc/UTC").condition).toBe("invalid");
    });

    it("permite comparar los límites exactos sin redondear el instante solar", () => {
        const events = solarEventsForCivilDate({ year: 2026, month: 2, day: 18 }, buenosAires.latitude, buenosAires.longitude, "America/Argentina/Buenos_Aires");
        const sunset = events.sunset!;
        expect(solarEventHasOccurred(new Date(sunset.getTime() - 1), sunset)).toBe(false);
        expect(solarEventHasOccurred(sunset, sunset)).toBe(true);
        expect(solarEventHasOccurred(new Date(sunset.getTime() + 1), sunset)).toBe(true);
        expect(solarEventHasOccurred(new Date(sunset.getTime() + 1), null)).toBeUndefined();
    });
});
