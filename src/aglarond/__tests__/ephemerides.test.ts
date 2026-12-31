import { describe, expect, it } from "@jest/globals";
import { fullYearDate } from "../../Utils";
import { defaults, getCalendar, selectedDay, setShireScheme } from "../calendar";
import {
    civilEfemerides,
    communityCommemorations,
    CommemorationOccurrence,
    dailyCivilCommemorationsForDate,
    dailyStoryForDate,
    occurrencesForCivilYear,
    storyEfemerides,
    yearsElapsedForCivilEvent,
} from "../ephemerides";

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
        expect(communityCommemorations.filter((event) => event.category === "community").map((event) => event.id)).toEqual([
            "professor-toast",
            "tolkien-reading-day",
            "hobbit-day",
        ]);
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
        expect(hobbitDay?.originYear).toBe(1978);
    });

    it("omite las conmemoraciones modernas antes de su primera edición documentada", () => {
        const beforeOrigins = occurrencesForCivilYear(2002, defaults(), "es")
            .filter((item): item is CommemorationOccurrence => item.kind === "community");
        const firstReadingDay = occurrencesForCivilYear(2003, defaults(), "es")
            .find((item): item is CommemorationOccurrence => item.kind === "community" && item.event.id === "tolkien-reading-day");
        const beforeHobbitDay = occurrencesForCivilYear(1977, defaults(), "es")
            .find((item): item is CommemorationOccurrence => item.kind === "community" && item.event.id === "hobbit-day");
        const firstHobbitDay = occurrencesForCivilYear(1978, defaults(), "es")
            .find((item): item is CommemorationOccurrence => item.kind === "community" && item.event.id === "hobbit-day");

        expect(beforeOrigins.some((item) => item.event.id === "tolkien-reading-day")).toBe(false);
        expect(firstReadingDay && civilParts(firstReadingDay.date)).toEqual([2003, 2, 25]);
        expect(firstReadingDay?.yearsElapsed).toBe(0);
        expect(beforeHobbitDay).toBeUndefined();
        expect(firstHobbitDay && civilParts(firstHobbitDay.date)).toEqual([1978, 8, 22]);
        expect(firstHobbitDay?.yearsElapsed).toBe(0);
    });

    it("clasifica fechas civiles y calcula aniversarios desde su año de origen", () => {
        const occurrences2027 = occurrencesForCivilYear(2027, defaults(), "es")
            .filter((item): item is CommemorationOccurrence => item.kind === "community");
        const hobbit = occurrences2027.find((item) => item.event.id === "publication-hobbit");
        const silmarillion = occurrences2027.find((item) => item.event.id === "publication-silmarillion");
        const birth = occurrences2027.find((item) => item.event.id === "tolkien-birthday");
        const death = occurrences2027.find((item) => item.event.id === "tolkien-death");

        expect(hobbit?.event.category).toBe("publication");
        expect(hobbit?.yearsElapsed).toBe(90);
        expect(silmarillion?.event.category).toBe("publication");
        expect(silmarillion?.yearsElapsed).toBe(50);
        expect(birth?.event.category).toBe("tolkien-life");
        expect(birth?.yearsElapsed).toBe(135);
        expect(death?.yearsElapsed).toBe(54);

        const unpublished = civilEfemerides.find((event) => event.id === "publication-hobbit")!;
        expect(yearsElapsedForCivilEvent(unpublished, 1936)).toBeUndefined();
        expect(yearsElapsedForCivilEvent(unpublished, 1937)).toBe(0);
        expect(occurrencesForCivilYear(1936, defaults(), "es").some(
            (item) => item.kind === "community" && item.event.id === "publication-hobbit"
        )).toBe(false);
    });

    it("registra el brindis en horario local y conserva sus dos fuentes", () => {
        const toast = civilEfemerides.find((event) => event.id === "professor-toast")!;
        expect(toast.originYear).toBe(2003);
        expect(toast.localTime).toEqual({ hour: 21, minute: 0 });
        expect(toast.description).toContain("¡El Profesor!");
        expect(toast.source).toContain("documentado desde 2003");
        expect(toast.sourceHref).toBe("https://www.tolkiensociety.org/society/events/toast/");
        expect(toast.additionalSources?.find((source) => source.label.includes("convocatoria internacional"))?.href).toBe(
            "https://www.theonering.net/torwp/2002/11/29/26059-tolkiens-eleventy-one-birthday-party-2/"
        );
        expect(toast.additionalSources?.find((source) => source.label.includes("2010"))?.href).toBe(
            "https://www.theonering.net/torwp/2010/01/02/34816-tolkien-birthday-toast-jan-3-2010/"
        );
    });

    it("ancla el brindis a la primera celebración documentada de 2003", () => {
        const beforeFirstToast = occurrencesForCivilYear(2002, defaults(), "es")
            .find((item): item is CommemorationOccurrence => item.kind === "community" && item.event.id === "professor-toast");
        const firstToast = occurrencesForCivilYear(2003, defaults(), "es")
            .find((item): item is CommemorationOccurrence => item.kind === "community" && item.event.id === "professor-toast");

        expect(beforeFirstToast).toBeUndefined();
        expect(firstToast?.yearsElapsed).toBe(0);
    });

    it("mantiene como fichas independientes el natalicio y el brindis del 3 de enero", () => {
        const jan3 = occurrencesForCivilYear(2027, defaults(), "es")
            .filter((item) => item.kind === "community" && item.date.getMonth() === 0 && item.date.getDate() === 3);
        expect(jan3.map((item) => item.event.id)).toContain("tolkien-birthday");
        expect(jan3.map((item) => item.event.id)).toContain("professor-toast");
        expect(jan3).toHaveLength(2);
    });

    it("mantiene las efemérides civiles fijas frente a sincronización, reglas y hemisferio", () => {
        const schemes = [
            defaults(),
            setShireScheme(defaults(), 0),
            setShireScheme(defaults(), 3),
            { ...defaults(), traditional: true },
        ];
        const ids = ["tolkien-birthday", "tolkien-death", "tolkien-reading-day", "hobbit-day"];
        const projections = schemes.map((options) => ids.map((id) => {
            const item = occurrencesForCivilYear(2027, options, "es")
                .find((candidate) => candidate.kind === "community" && candidate.event.id === id);
            return item && civilParts(item.date);
        }));
        expect(projections.every((projection) => JSON.stringify(projection) === JSON.stringify(projections[0]))).toBe(true);
        expect(projections[0]).toEqual([
            [2027, 0, 3],
            [2027, 8, 2],
            [2027, 2, 25],
            [2027, 8, 22],
        ]);
    });

    it("registra las primeras publicaciones con IDs únicos y reconoce la edición en tres volúmenes", () => {
        const publications = civilEfemerides.filter((event) => event.category === "publication");
        expect(publications).toHaveLength(9);
        expect(new Set(publications.map((event) => event.id)).size).toBe(publications.length);
        const firstPublished = Object.fromEntries(publications.map((event) => [
            event.id,
            [event.originYear, event.month + 1, event.day],
        ]));
        expect(firstPublished).toEqual({
            "publication-children-of-hurin": [2007, 4, 17],
            "publication-beren-and-luthien": [2017, 6, 1],
            "publication-fellowship": [1954, 7, 29],
            "publication-fall-of-gondolin": [2018, 8, 30],
            "publication-silmarillion": [1977, 9, 15],
            "publication-hobbit": [1937, 9, 21],
            "publication-unfinished-tales": [1980, 10, 2],
            "publication-return-of-the-king": [1955, 10, 20],
            "publication-two-towers": [1954, 11, 11],
        });
        expect(publications.find((event) => event.id === "publication-hobbit")?.originYear).toBe(1937);
        expect(publications.find((event) => event.id === "publication-return-of-the-king")?.description)
            .toContain("publicada originalmente en tres volúmenes");
        expect(publications.find((event) => event.id === "publication-fellowship")?.description)
            .toContain("publicó originalmente en tres volúmenes");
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

    it("agrupa todas las efemérides civiles de la siguiente fecha elegible al cruzar el año", () => {
        for (const date of [fullYearDate(2026, 11, 31), fullYearDate(2027, 0, 1)]) {
            const result = dailyCivilCommemorationsForDate(date);
            expect(result.onDate).toHaveLength(0);
            expect(result.next.map((item) => civilParts(item.date))).toEqual([[2027, 0, 3], [2027, 0, 3]]);
            expect(result.next.map((item) => item.event.id)).toEqual(expect.arrayContaining([
                "tolkien-birthday",
                "professor-toast",
            ]));
        }
    });

    it("muestra juntos los eventos del 3 de enero y no incluye el brindis antes de 2003", () => {
        const birthday = dailyCivilCommemorationsForDate(fullYearDate(2027, 0, 3));
        expect(birthday.onDate.map((item) => item.event.id)).toEqual(expect.arrayContaining([
            "tolkien-birthday",
            "professor-toast",
        ]));
        expect(birthday.onDate).toHaveLength(2);

        const beforeToast = dailyCivilCommemorationsForDate(fullYearDate(2002, 0, 2));
        expect(beforeToast.next.map((item) => item.event.id)).toEqual(["tolkien-birthday"]);
        expect(civilParts(beforeToast.next[0].date)).toEqual([2002, 0, 3]);

        const beforeOriginYearEnd = dailyCivilCommemorationsForDate(fullYearDate(2002, 11, 31));
        expect(beforeOriginYearEnd.next.map((item) => civilParts(item.date))).toEqual([[2003, 0, 3], [2003, 0, 3]]);
        expect(beforeOriginYearEnd.next.map((item) => item.event.id)).toEqual(expect.arrayContaining([
            "tolkien-birthday",
            "professor-toast",
        ]));
    });

    it("jumps directly to the first documented occurrence for a year before every origin", () => {
        const result = dailyCivilCommemorationsForDate(fullYearDate(1800, 11, 31));
        expect(result.onDate).toHaveLength(0);
        expect(result.next.map((item) => item.event.id)).toEqual(["tolkien-birthday"]);
        expect(civilParts(result.next[0].date)).toEqual([1892, 0, 3]);
    });

    it("finds Tolkien Reading Day after February 29 in a leap year", () => {
        const result = dailyCivilCommemorationsForDate(fullYearDate(2028, 1, 29));
        expect(result.onDate).toHaveLength(0);
        expect(result.next).toHaveLength(1);
        expect(result.next[0].event.id).toBe("tolkien-reading-day");
        expect(civilParts(result.next[0].date)).toEqual([2028, 2, 25]);
    });

    it("uses the supplied Date's local civil parts rather than its UTC date", () => {
        const instant = new Date("2003-01-03T01:00:00.000Z");
        const result = dailyCivilCommemorationsForDate(instant);
        const localDay = civilParts(instant);
        const utcDay = [instant.getUTCFullYear(), instant.getUTCMonth(), instant.getUTCDate()];
        if (localDay.some((part, index) => part !== utcDay[index])) {
            expect(result.onDate).toHaveLength(0);
            expect(civilParts(result.next[0].date)).toEqual([2003, 0, 3]);
            expect(result.next.map((item) => item.event.id)).toEqual(expect.arrayContaining([
                "tolkien-birthday",
                "professor-toast",
            ]));
        } else {
            expect(result.onDate.map((item) => item.event.id)).toEqual(expect.arrayContaining([
                "tolkien-birthday",
                "professor-toast",
            ]));
        }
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
