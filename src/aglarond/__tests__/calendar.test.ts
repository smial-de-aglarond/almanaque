import { it, expect } from "@jest/globals";
import { fullYearDate, toDaysElapsed } from "../../Utils";
import { RivendellRulesEnum } from "../../RivendellReckoning";
import { ShireMonths, ShireWeekdays } from "../../ShireReckoning";
import {
    GondorMonths,
    GondorWeekdays,
    GondorHolidays,
} from "../../GondorReckoning";
import {
    RivendellMonths,
    RivendellWeekdays,
    RivendellHolidays,
} from "../../RivendellReckoning";
import { englishNames } from "../editorial/names";
import {
    glossary,
    defaults,
    getCalendar,
    selectedDay,
    dateFromFields,
    setRivendellScheme,
    setShireScheme,
    monthName,
    dayLabel,
    weekdayNames,
    searchGlossary,
    systems,
    shireSchemes,
    rivendellSchemes,
} from "../calendar";
import {
    DEFAULT_SHIRE_SYNC_ID,
    SHIRE_SYNC_STORAGE_KEY,
    loadShireSync,
    restoreDefaultShireSync,
    saveShireSync,
} from "../syncPreference";

// Referencias observadas en la aplicación de Paul durante la auditoría.
it("conserva Sobrelithe el 21 de junio de 2016 y Año Medio en 2017", () => {
    const leap = fullYearDate(2016, 5, 21),
        common = fullYearDate(2017, 5, 21),
        northernSolstice = setShireScheme(defaults(), 0);
    expect(selectedDay(getCalendar(leap, "shire", northernSolstice), leap).day).toBe(
        "Overlithe"
    );
    expect(
        selectedDay(getCalendar(common, "shire", northernSolstice), common).day
    ).toBe("Midyear's Day");
    expect(
        dayLabel(
            selectedDay(getCalendar(leap, "shire", northernSolstice), leap),
            "shire"
        )
    ).toBe("Sobrelithe");
});

it("usa la Referencia del Apéndice D por defecto y conserva sus anclajes de 2025–2026", () => {
    const options = defaults();
    expect(options.shireSync).toBe(1);
    expect(options.shireEpoch).toEqual(fullYearDate(0, 11, 23));

    const yuleSecond = fullYearDate(2025, 11, 23);
    expect(
        dayLabel(selectedDay(getCalendar(yuleSecond, "shire", options), yuleSecond), "shire", "english")
    ).toBe("2 Yule");

    const januaryFirst = fullYearDate(2026, 0, 1);
    const afteryuleNinth = selectedDay(
        getCalendar(januaryFirst, "shire", options),
        januaryFirst
    );
    expect(afteryuleNinth.day).toBe(9);
    expect(ShireMonths[afteryuleNinth.month].shire).toBe("Afteryule");

    const rethe25Reference = fullYearDate(2026, 2, 18);
    expect(
        selectedDay(getCalendar(rethe25Reference, "shire", options), rethe25Reference)
    ).toMatchObject({ day: 25, month: 2 });
    const rethe25North = fullYearDate(2026, 2, 16);
    expect(
        selectedDay(
            getCalendar(rethe25North, "shire", setShireScheme(options, 0)),
            rethe25North
        )
    ).toMatchObject({ day: 25, month: 2 });
});

it("usa reglas gregorianas y conserva Año Medio y Sobrelithe en 2028", () => {
    const options = defaults();
    const findInternalDay = (year: number, name: string) => {
        for (let month = 0; month < 12; month++) {
            const dayCount = new Date(year, month + 1, 0).getDate();
            for (let day = 1; day <= dayCount; day++) {
                const civil = fullYearDate(year, month, day);
                if (selectedDay(getCalendar(civil, "shire", options), civil).day === name) {
                    return civil;
                }
            }
        }
        return undefined;
    };

    const midyear = findInternalDay(2028, "Midyear's Day");
    const overlithe = findInternalDay(2028, "Overlithe");
    const secondLithe = findInternalDay(2028, "2 Lithe");
    expect(midyear).toBeDefined();
    expect(overlithe).toBeDefined();
    expect(secondLithe).toBeDefined();
    expect(overlithe!.getTime() - midyear!.getTime()).toBe(24 * 60 * 60 * 1000);
    expect(secondLithe!.getTime() - overlithe!.getTime()).toBe(24 * 60 * 60 * 1000);
    expect(midyear).toEqual(fullYearDate(2028, 5, 22));
    expect(overlithe).toEqual(fullYearDate(2028, 5, 23));
    expect(secondLithe).toEqual(fullYearDate(2028, 5, 24));
    expect(selectedDay(getCalendar(midyear!, "shire", options), midyear!).day).toBe("Midyear's Day");
    expect(selectedDay(getCalendar(overlithe!, "shire", options), overlithe!).day).toBe("Overlithe");
});

it("persiste preferencias por identificador estable y restablece el valor predeterminado", () => {
    let value: string | null = null;
    const storage = {
        getItem: () => value,
        setItem: (_key: string, next: string) => { value = next; },
    };

    expect(loadShireSync(storage)).toBe(1);
    saveShireSync(0, storage);
    expect(value).toBe("north-solstice");
    expect(loadShireSync(storage)).toBe(0);
    saveShireSync(1, storage);
    expect(value).toBe(DEFAULT_SHIRE_SYNC_ID);
    expect(loadShireSync(storage)).toBe(1);

    value = "2"; // índice de la versión beta interrumpida: se migra a un ID estable.
    expect(loadShireSync(storage)).toBe(2);
    expect(value).toBe("christmas-new-year");
    value = "";
    expect(loadShireSync(storage)).toBe(1);
    value = "99";
    expect(loadShireSync(storage)).toBe(1);
    value = "not-a-model";
    expect(loadShireSync(storage)).toBe(1);

    const original = setShireScheme(defaults(), 0);
    expect(restoreDefaultShireSync(original)).toMatchObject({
        shireSync: 1,
        shireEpoch: fullYearDate(0, 11, 23),
        rivendellSync: original.rivendellSync,
        rivendellRules: original.rivendellRules,
        traditional: original.traditional,
    });
    expect(SHIRE_SYNC_STORAGE_KEY).toBe("aglarond.shire-sync");
});

it("tolera almacenamiento bloqueado y no persiste orígenes personalizados", () => {
    const blockedStorage = {
        getItem: () => { throw new Error("blocked"); },
        setItem: () => { throw new Error("blocked"); },
    };
    expect(loadShireSync(blockedStorage)).toBe(1);
    expect(() => saveShireSync(0, blockedStorage)).not.toThrow();

    let value: string | null = null;
    const storage = {
        getItem: () => value,
        setItem: (_key: string, next: string) => { value = next; },
    };
    saveShireSync(-1, storage);
    expect(value).toBeNull();
});
it("mantiene los días 37 y 34 de Rivendel de las consultas de referencia", () => {
    for (const [year, day] of [
        [2016, 37],
        [2017, 34],
    ]) {
        const date = fullYearDate(year, 5, 21);
        expect(
            selectedDay(getCalendar(date, "rivendell", defaults()), date).day
        ).toBe(day);
    }
});
it("conserva el Año Nuevo élfico del esquema de Segunda Edad", () => {
    const date = fullYearDate(6460, 2, 25);
    const o = {
        ...defaults(),
        traditional: true,
        shireEpoch: fullYearDate(0, 11, 23),
        rivendellEpoch: fullYearDate(-589, 2, 23),
    };
    const shire = getCalendar(date, "shire", o),
        rivendell = getCalendar(date, "rivendell", o);
    expect(shire.year).toBe(1419 + 1600 + 3441);
    expect(selectedDay(shire, date)).toMatchObject({ month: 3, day: 6 });
    expect(rivendell.year).toBe(7050);
    expect(selectedDay(rivendell, date).day).toBe("Yestarë");
});
it("vincula la reforma de Sarando y el origen del 25 de marzo", () => {
    const o = setRivendellScheme(defaults(), 1);
    expect(o.rivendellRules).toBe(RivendellRulesEnum.REFORMED);
    expect(o.rivendellEpoch.getMonth()).toBe(2);
    expect(o.rivendellEpoch.getDate()).toBe(25);
});
it("mantiene el vínculo con Astron al cambiar el origen hobbit", () => {
    const o = setShireScheme(setRivendellScheme(defaults(), 2), 3);
    expect(toDaysElapsed(o.shireEpoch, o.rivendellEpoch)).toBe(94);
    expect(o.rivendellRules).toBe(RivendellRulesEnum.TRADITIONAL);
    expect(monthName("new", 0)).toBe("Mes de los brotes");
    expect(monthName("new", 0, "quenya")).toBe("Víressë");
});

it("traduce los nombres narrativos ingleses de Comarca y conserva los originales", () => {
    expect(monthName("shire", 0, "es")).toBe("enero");
    expect(monthName("shire", 6, "es")).toBe("julio");
    expect(weekdayNames("shire", "es")).toEqual([
        "sábado",
        "domingo",
        "lunes",
        "martes",
        "miércoles",
        "jueves",
        "viernes",
    ]);
    expect(monthName("shire", 0, "english")).toBe("January");
    expect(monthName("shire", 0, "original")).toBe("Afteryule");
    expect(weekdayNames("shire", "original")[0]).toBe("Sterday");
});

it("presenta la nomenclatura documentada en español del Apéndice D sin alterar claves", () => {
    expect(monthName("shire", 0, "appendixD")).toBe("Postyule");
    expect(monthName("shire", 5, "appendixD")).toBe("Antelithe");
    expect(monthName("shire", 6, "appendixD")).toBe("Postlithe");
    expect(monthName("shire", 9, "appendixD")).toBe("Crudo Invierno");
    expect(monthName("shire", 11, "appendixD")).toBe("Anteyule");
    expect(weekdayNames("shire", "appendixD")).toEqual([
        "Dister", "Disol", "Dilún", "Dimar", "Dimer", "Dijov", "Dialt",
    ]);

    const civil = fullYearDate(2026, 0, 1);
    const calendar = getCalendar(civil, "shire", defaults());
    expect(selectedDay(calendar, civil)).toMatchObject({ month: 0, day: 9 });
    expect(ShireMonths[selectedDay(calendar, civil).month].shire).toBe("Afteryule");

    expect(monthName("new", 0, "appendixD")).toBe(monthName("new", 0, "es"));
    expect(weekdayNames("rivendell", "appendixD")).toEqual(weekdayNames("rivendell", "es"));
});

it("encuentra alias, variantes sin acento y plurales sin duplicar fichas", () => {
    const one = (label: string) => glossary.find((term) => term.label === label)!;
    const aliases: Array<[string, string]> = [
        ["Postyule", "Postyule"], ["Afteryule", "Postyule"], ["Postyules", "Postyule"],
        ["Anteyule", "Anteyule"], ["Foreyule", "Anteyule"], ["Anteyules", "Anteyule"],
        ["Antelithe", "Antelithe"], ["Forelithe", "Antelithe"], ["Antelithes", "Antelithe"],
        ["Dimer", "Dimer"], ["Dimier", "Dimer"], ["Hevensday", "Dimer"],
        ["Enderi", "Día medio"], ["Endere", "Día medio"],
        ["Sobrelithe", "Sobrelithe"], ["Sobrelithes", "Sobrelithe"],
    ];
    for (const [query, expectedLabel] of aliases) {
        const expected = one(expectedLabel);
        const found = searchGlossary(query).filter((term) => term === expected);
        expect(found).toHaveLength(1);
    }

    expect(one("Postyule").forms).toContain("Afteryule");
    expect(one("Dimer").forms).toContain("Hevensday");
    expect(one("Dimer").aliases).toContain("Dimier");
});

it("explica las abreviaturas cronológicas que aparecen en la interfaz", () => {
    expect(searchGlossary("S E").map((term) => term.label)).toContain("Segunda Edad");
    expect(searchGlossary("T E").map((term) => term.label)).toContain("Tercera Edad");
    expect(searchGlossary("C E").map((term) => term.label)).toContain("Cuarta Edad");
    expect(searchGlossary("C.C.").map((term) => term.label)).toContain("Cómputo de la Comarca");
    expect(searchGlossary("S R").map((term) => term.label)).toContain("Cómputo de la Comarca (forma inglesa)");
    expect(searchGlossary("a C").map((term) => term.label)).toContain("antes de Cristo");
    expect(searchGlossary("te 3019").map((term) => term.label)).toContain("Tercera Edad");
});

it("distingue los lugares de sus cómputos y amplía las glosas calendáricas", () => {
    const term = (label: string) => glossary.find((entry) => entry.label === label)!;
    expect(term("Cómputo de la Comarca").note).toContain("La Comarca es la región");
    expect(term("Cómputo de la Comarca").forms).toContain("Shire nombra la región");
    expect(term("Cómputo de Rivendel").note).toContain("Imladris es el lugar");
    expect(term("Cómputo de los Senescales").note).toContain("T. E. 2060");
    expect(term("Nuevo Cómputo").note).toContain("caída de Sauron");
    expect(term("Duración media del año solar").note).toContain("no una constante exacta universal");
    expect(term("Lithe 2").note).toContain("después de Sobrelithe");
    expect(searchGlossary("Mes humedo").map((entry) => entry.label)).toContain("Mes lluvioso");
    expect(term("otoño").note).toContain("época de frutos");
    expect(term("marchitamiento").note).toContain("declinación del año");
});

it("mantiene equivalentes Originales y Quenya en las cinco familias de calendarios", () => {
    for (const system of systems) {
        const monthCount = system.id === "shire" ? ShireMonths.length : system.id === "rivendell" ? RivendellMonths.length : GondorMonths.length;
        for (let index = 0; index < monthCount; index++) {
            expect(monthName(system.id, index, "original")).toBe(monthName(system.id, index, "quenya"));
        }
        expect(weekdayNames(system.id, "original")).toEqual(weekdayNames(system.id, "quenya"));
    }
});

it("cubre todas las etiquetas inglesas del motor, sin dejar glosas sin traducir", () => {
    const labels = [
        ...ShireMonths.map((m) => m.tolkien),
        ...ShireWeekdays.map((w) => w.tolkien),
        ...[
            ...RivendellMonths,
            ...RivendellWeekdays,
            ...GondorMonths,
            ...GondorWeekdays,
            ...Object.values(RivendellHolidays),
            ...Object.values(GondorHolidays),
        ].map((x) => x.english),
    ];
    expect(labels.filter((label) => !englishNames[label])).toEqual([]);
});

it("traduce estaciones, meses y días élficos manteniendo la rotación del Nuevo Cómputo", () => {
    expect(monthName("rivendell", 1, "es")).toBe("verano");
    expect(monthName("rivendell", 3, "es")).toBe("marchitamiento");
    expect(monthName("rivendell", 1, "quenya")).toBe("Lairë");
    expect(monthName("stewards", 0, "es")).toBe("Sol nuevo");
    expect(monthName("new", 3, "es")).toBe("Mes de la siega");
    expect(weekdayNames("rivendell", "es")).toHaveLength(6);
    expect(weekdayNames("rivendell", "es")[3]).toBe("Día de los Dos Árboles");
    expect(weekdayNames("stewards", "es")[3]).toBe("Día del Árbol Blanco");
});

it("localiza las fiestas sin cambiar su identidad o correspondencia", () => {
    const date = fullYearDate(2016, 5, 21);
    const northernSolstice = setShireScheme(defaults(), 0);
    const day = selectedDay(getCalendar(date, "stewards", northernSolstice), date);
    expect(day.day).toBe("Enderë");
    expect(dayLabel(day, "stewards", "english")).toBe("Middleday");
    expect(dayLabel(day, "stewards", "es")).toBe("Día medio");
    expect(dayLabel(day, "stewards", "quenya")).toBe("Enderë");
    expect(dayLabel(day, "stewards", "sindarin")).toBe("Enedhor");
    expect(day.gregorian).toEqual(date);
    expect(
        dayLabel(
            selectedDay(getCalendar(date, "new", northernSolstice), date),
            "new",
            "es"
        )
    ).toBe("8 del mes de la siega");
});

it("busca sinónimos, plurales y variantes con o sin acentos y filtra por categoría", () => {
    expect(searchGlossary("Postyule").map((term) => term.label)).toContain(
        "Referencia del Apéndice D: 9 de Postyule / Afteryule"
    );
    expect(searchGlossary("Afteryule").map((term) => term.label)).toContain("Postyule");
    expect(searchGlossary("enero").map((term) => term.label)).toContain("Postyule");
    for (const query of ["Enderi", "Enderë", "Endere"]) {
        expect(searchGlossary(query).map((term) => term.label)).toContain(
            "Día medio"
        );
    }
    expect(
        searchGlossary("Enderi", "Festividades").every((term) =>
            term.categories.includes("Festividades")
        )
    ).toBe(true);
});

it("define el yén como 144 loa y diferencia loa de los ciclos de Enderi", () => {
    const yen = glossary.find((term) => term.label === "yén")!;
    expect(yen.note).toContain("144 loa");
    expect(yen.note).toContain("no es una estación ni un ciclo de intercalación de doce años");
    expect(yen.note).not.toContain("seis yén");
});

it("registra por separado el orden semanal de Rivendel y Gondor", () => {
    const position = (english: string) => glossary.find((term) => term.original === english)?.positions;
    expect(position("Stars Day")).toEqual([
        { calendar: "Rivendel", day: 1 }, { calendar: "Gondor", day: 1 },
    ]);
    expect(position("Two Trees Day")).toEqual([{ calendar: "Rivendel", day: 4 }]);
    expect(position("White Tree's Day")).toEqual([{ calendar: "Gondor", day: 4 }]);
    expect(position("Heavens Day")).toEqual([
        { calendar: "Rivendel", day: 5 }, { calendar: "Gondor", day: 5 },
    ]);
    expect(position("Sea Day")).toEqual([{ calendar: "Gondor", day: 6 }]);
    expect(position("Valar or Powers Day")).toEqual([
        { calendar: "Rivendel", day: 6 }, { calendar: "Gondor", day: 7 },
    ]);
    expect(position("Sea Day")).toEqual([{ calendar: "Gondor", day: 6 }]);
    const aldúya = glossary.find((term) => term.original === "Two Trees Day")!;
    const aldëa = glossary.find((term) => term.original === "White Tree's Day")!;
    const eärenya = glossary.find((term) => term.original === "Sea Day")!;
    expect(aldúya.note).toContain("Aldúya es el cuarto día de Rivendel");
    expect(aldúya.note).toContain("no es el Aldëa de Gondor");
    expect(aldëa.note).toContain("Aldëa es el cuarto día de Gondor");
    expect(eärenya.note).toContain("sexto día de Gondor, no una jornada intercalaria");
    expect(weekdayNames("stewards", "original")[6]).toBe("Valanya o Tárion");
    expect(weekdayNames("stewards", "sindarin")[6]).toBe("Orbelain o Rodyn");
});

it("atribuye las formas sindarin modernas y conserva la glosa Wet Month como referencia", () => {
    for (const [original, sindarin] of [
        ["Yestarë", "Iestor"],
        ["Mettarë", "Methor"],
        ["Enderë", "Enedhor"],
        ["Loëndë", "Lawenedh"],
        ["Tuilérë", "Ethuilor"],
        ["Yáviérë", "Iavassor"],
        ["Cormarë", "Corvor"],
    ]) {
        const term = glossary.find((item) => item.forms.includes(`Quenya: ${original}`))!;
        expect(term.forms).toContain(sindarin);
        expect(term.note).toContain("propuesta lingüística moderna");
        expect(term.sourceUrl).toBe("https://www.reddit.com/r/sindarin/comments/ctho78/names_for_holidays_new_years_dayeve_midyears_day/");
        expect(term.source).toContain("no atestiguada por Tolkien");
        expect(term.note).not.toContain("forma sindarin de Tolkien");
    }
    const wet = glossary.find((term) => term.label === "Mes lluvioso")!;
    expect(wet.aliases).toContain("Wet Month");
    expect(searchGlossary("Wet Month")).toContain(wet);
});

it("distingue Afteryule como nombre de motor de la sincronización gregoriana", () => {
    const sync = glossary.find((term) => term.label === "Referencia del Apéndice D: 9 de Postyule / Afteryule")!;
    expect(sync.forms).toContain("Afteryule");
    expect(sync.note).toContain("confirma Postyule");
    expect(sync.note).toContain("1 de enero gregoriano");
});

it("consulta las cinco familias y conserva la fecha gregoriana de entrada", () => {
    expect(systems.map((system) => system.id)).toEqual([
        "shire", "rivendell", "stewards", "new", "kings",
    ]);
    const date = fullYearDate(2024, 2, 25);
    for (const system of systems) {
        const result = selectedDay(getCalendar(date, system.id, defaults()), date);
        expect(result.gregorian).toEqual(date);
    }
});

it("acepta todas las sincronizaciones existentes de Comarca y Rivendel", () => {
    for (const [index] of shireSchemes.entries()) {
        const options = setShireScheme(defaults(), index);
        expect(getCalendar(fullYearDate(2024, 2, 25), "shire", options).dates.length).toBeGreaterThan(300);
    }
    for (const [index] of rivendellSchemes.entries()) {
        const options = setRivendellScheme(defaults(), index);
        expect(getCalendar(fullYearDate(2024, 2, 25), "rivendell", options).dates.length).toBeGreaterThan(350);
    }
});

it("rechaza fechas civiles imposibles sin perder año cero ni años negativos", () => {
    expect(dateFromFields("29", "1", "1900")).toBeNull();
    expect(dateFromFields("31", "3", "2026")).toBeNull();
    expect(dateFromFields("", "2", "2026")).toBeNull();
    expect(dateFromFields("29", "1", "2000")?.getDate()).toBe(29);
    expect(dateFromFields("1", "0", "0")?.getFullYear()).toBe(0);
    expect(dateFromFields("1", "0", "-589")?.getFullYear()).toBe(-589);
});
