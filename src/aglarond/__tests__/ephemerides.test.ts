import { describe, expect, it } from "@jest/globals";
import { fullYearDate } from "../../Utils";
import { defaults, getCalendar, selectedDay, setShireScheme } from "../calendar";
import { communityCommemorations, dailyStoryForDate, occurrencesForCivilYear, storyEfemerides } from "../ephemerides";

const storyOccurrence = (id: string, year: number, options = defaults()) =>
    occurrencesForCivilYear(year, options, "es").find(
        (item) => item.kind === "story" && item.event.id === id
    );

const civilParts = (date: Date) => [date.getFullYear(), date.getMonth(), date.getDate()];

describe("efemérides y proyecciones civiles", () => {
    it("distingue las fechas internas de las equivalencias de los tres modelos de Comarca", () => {
        const appendix = defaults();
        const north = setShireScheme(defaults(), 0);
        const south = setShireScheme(defaults(), 3);

        expect(civilParts(storyOccurrence("ring-destroyed", 2026, appendix)!.date)).toEqual([2026, 2, 18]);
        expect(civilParts(storyOccurrence("ring-destroyed", 2026, north)!.date)).toEqual([2026, 2, 16]);
        expect(civilParts(storyOccurrence("ring-destroyed", 2026, south)!.date)).toEqual([2026, 8, 15]);

        expect(storyEfemerides.find((event) => event.id === "ring-destroyed")?.internalDate)
            .toBe("25 de Rethe de 1419, Cómputo de la Comarca");
    });

    it("proyecta Halimath 22 con el modelo activo y mantiene aparte el Día del Hobbit", () => {
        expect(civilParts(storyOccurrence("bilbo-birthday", 2026)!.date)).toEqual([2026, 8, 14]);
        expect(civilParts(storyOccurrence("bilbo-birthday", 2026, setShireScheme(defaults(), 0))!.date)).toEqual([2026, 8, 12]);
        expect(civilParts(storyOccurrence("bilbo-birthday", 2026, setShireScheme(defaults(), 3))!.date)).toEqual([2026, 2, 14]);

        const modern = occurrencesForCivilYear(2026, defaults(), "es").find(
            (item) => item.kind === "community" && item.event.id === "hobbit-day"
        );
        expect(modern && civilParts(modern.date)).toEqual([2026, 8, 22]);
        expect(communityCommemorations.map((event) => event.day)).toEqual([25, 22]);
    });

    it("identifica el encuentro histórico de Celeborn y Thranduil sin convertirlo en un Yestarë universal", () => {
        expect(civilParts(storyOccurrence("elvish-new-year-3019", 2026)!.date)).toEqual([2026, 2, 29]);
        const meeting = storyEfemerides.find((event) => event.id === "elvish-new-year-3019");
        expect(meeting?.title).toBe("Encuentro de Celeborn y Thranduil");
        expect(meeting?.internalDate).toBe("6 de Astron de 1419, Cómputo de la Comarca");
        expect(meeting?.source).toContain("Apéndice B");
        expect(meeting?.note).toContain("Yestarë de cada año");
        expect(meeting?.dateEvidence).toBe("explicit");
        expect(storyEfemerides).toHaveLength(10);
    });

    it("distingue la fecha interna de Cormallen de su proyección civil moderna", () => {
        const cormallen = storyEfemerides.find((event) => event.id === "cormallen");
        expect(civilParts(storyOccurrence("cormallen", 2026)!.date)).toEqual([2026, 2, 31]);
        expect(cormallen?.internalDate).toBe("8 de Astron de 1419, Cómputo de la Comarca");
        expect(cormallen?.source).toContain("día 14 del Año Nuevo de Gondor");
        expect(cormallen?.note).toContain("proyección moderna");
        expect(cormallen?.dateEvidence).toBe("explicit");
    });

    it("usa el Apéndice B como respaldo explícito de la coronación y la partida de los Puertos Grises", () => {
        const coronation = storyEfemerides.find((event) => event.id === "elessar-coronation");
        const greyHavens = storyEfemerides.find((event) => event.id === "grey-havens");
        expect(coronation?.internalDate).toBe("1 de Thrimidge de 1419, Cómputo de la Comarca");
        expect(coronation?.source).toContain("Apéndice B, T. E. 3019");
        expect(coronation?.dateEvidence).toBe("explicit");
        expect(greyHavens?.source).toContain("Apéndice B, T. E. 3021");
        expect(greyHavens?.source).toContain("29 de septiembre");
        expect(greyHavens?.dateEvidence).toBe("explicit");
        expect(greyHavens?.note).toContain("no se infiere de la narración");
    });

    it("usa la página verificada de American Tolkien Society para el Día del Hobbit", () => {
        const hobbitDay = communityCommemorations.find((event) => event.id === "hobbit-day");
        expect(hobbitDay?.sourceHref).toBe("https://americantolkiensociety.org/hobbit_day_and_tolkien_week");
    });

    it("maneja el año bisiesto 2028 y mantiene separadas las fechas civiles fijas", () => {
        const occurrences = occurrencesForCivilYear(2028, defaults(), "es");
        expect(occurrences.every((item) => item.date.getFullYear() === 2028)).toBe(true);
        expect(occurrences.some((item) => item.kind === "story" && item.date.getMonth() === 1 && item.date.getDate() === 29)).toBe(false);
        const reading = occurrences.find((item) => item.kind === "community" && item.event.id === "tolkien-reading-day");
        const hobbit = occurrences.find((item) => item.kind === "community" && item.event.id === "hobbit-day");
        expect(reading && civilParts(reading.date)).toEqual([2028, 2, 25]);
        expect(hobbit && civilParts(hobbit.date)).toEqual([2028, 8, 22]);

        const shire = getCalendar(fullYearDate(2028, 5, 23), "shire", defaults());
        expect(selectedDay(shire, fullYearDate(2028, 5, 23)).day).toBe("Overlithe");
    });

    it("indica ausencia diaria y calcula la siguiente fecha del catálogo, incluso al cambiar de año", () => {
        const empty = dailyStoryForDate(fullYearDate(2026, 0, 1), defaults(), "es");
        expect(empty.onDate).toHaveLength(0);
        expect(empty.next).toBeDefined();
        expect(empty.next!.date.getTime()).toBeGreaterThan(fullYearDate(2026, 0, 1).getTime());

        const yearEnd = dailyStoryForDate(fullYearDate(2026, 11, 31), defaults(), "es");
        expect(yearEnd.onDate).toHaveLength(0);
        expect(yearEnd.next).toBeDefined();
        expect(yearEnd.next!.date.getFullYear()).toBe(2027);
    });

    it("solo anuncia una efeméride narrativa el día proyectado del modelo activo", () => {
        const date = fullYearDate(2026, 2, 18);
        expect(dailyStoryForDate(date, defaults(), "es").onDate.map((event) => event.event.id)).toContain("ring-destroyed");
        expect(dailyStoryForDate(date, setShireScheme(defaults(), 0), "es").onDate).toHaveLength(0);
    });

    it("usa el calendario original para producir fechas y no cambia la fecha consultada", () => {
        const date = fullYearDate(2026, 2, 18);
        const occurrence = storyOccurrence("ring-destroyed", 2026)!;
        expect(civilParts(date)).toEqual([2026, 2, 18]);
        expect(civilParts(occurrence.date)).toEqual([2026, 2, 18]);
    });
});
