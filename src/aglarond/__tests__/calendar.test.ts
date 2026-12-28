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
        "Alineación del día 9 del primer mes hobbit"
    );
    expect(searchGlossary("Afteryule").map((term) => term.label)).toContain(
        "enero"
    );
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
});

it("distingue Afteryule como nombre de motor de la sincronización gregoriana", () => {
    const sync = glossary.find((term) => term.label === "Alineación del día 9 del primer mes hobbit")!;
    expect(sync.forms).toContain("Afteryule");
    expect(sync.note).toContain("«Postyule» no aparece en las búsquedas de texto de esta edición Kindle");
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
