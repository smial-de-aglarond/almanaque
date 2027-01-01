/**
 * Adaptador de presentación de la edición de Aglarond.
 * Los cálculos y los datos originales son de Paul Sarando, EPL-1.0.
 * No modifica las claves ni las funciones del motor.
 */
import { Calendar, CalendarDate, fullYearDate, datesMatch } from "../Utils";
import {
    ShireMonths,
    ShireWeekdays,
    ShireRegionEnum,
    makeShireCalendarDates,
} from "../ShireReckoning";
import {
    GondorMonths,
    GondorWeekdays,
    GondorHolidays,
    GondorReckoningEnum,
    GondorLeapYearRuleEnum,
    makeGondorCalendarDates,
} from "../GondorReckoning";
import {
    RivendellMonths,
    RivendellWeekdays,
    RivendellHolidays,
    RivendellRulesEnum,
    makeRivendellCalendarDates,
} from "../RivendellReckoning";
import { appendixDName, translateEnglishName } from "./editorial/names";

export type System = "shire" | "rivendell" | "stewards" | "new" | "kings";
export type Names =
    | "es"
    | "original"
    | "quenya"
    | "sindarin"
    | "english"
    | "bree"
    | "appendixD";
export const systems: {
    id: System;
    name: string;
    short: string;
    description: string;
}[] = [
    {
        id: "shire",
        name: "Cómputo de la Comarca",
        short: "La Comarca",
        description:
            "Doce meses de treinta días, y un lugar especial para celebrar entre ellos.",
    },
    {
        id: "rivendell",
        name: "Cómputo de Rivendel",
        short: "Rivendel",
        description:
            "Seis estaciones y una semana de seis días en el calendario de Imladris.",
    },
    {
        id: "stewards",
        name: "Cómputo de los Senescales",
        short: "Los Senescales",
        description:
            "El calendario revisado de Gondor, con días fuera de los meses.",
    },
    {
        id: "new",
        name: "Nuevo Cómputo",
        short: "Nuevo Cómputo",
        description:
            "El año del Reino Restaurado comienza en primavera, con Víressë.",
    },
    {
        id: "kings",
        name: "Cómputo de los Reyes",
        short: "Los Reyes",
        description:
            "La tradición de Númenor y Gondor, con dos meses de treinta y un días.",
    },
];

export function searchGlossary(
    query: string,
    category: GlossaryCategory | "Todas" = "Todas"
): GlossaryTerm[] {
    const normalize = (value: string) =>
        value
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, " ")
            .trim();
    const needle = normalize(query);
    const singularNeedles = new Set([needle]);
    // Accept ordinary English and Spanish plurals without changing the stored
    // term. For forms ending in -es, test both common singular spellings.
    if (needle.endsWith("s") && needle.length > 1) {
        singularNeedles.add(needle.slice(0, -1));
    }
    if (needle.endsWith("es") && needle.length > 2) {
        singularNeedles.add(needle.slice(0, -2));
    }
    return glossary.filter((term) => {
        if (category !== "Todas" && !term.categories.includes(category)) {
            return false;
        }
        const searchable = normalize(
            [term.original, term.label, term.forms, term.note, ...(term.aliases || [])].join(" ")
        );
        return !needle || [...singularNeedles].some((candidate) => searchable.includes(candidate));
    });
}

export interface Options {
    shireSync: number;
    rivendellSync: number;
    shireEpoch: Date;
    rivendellEpoch: Date;
    traditional: boolean;
    rivendellRules: RivendellRulesEnum;
}
export const defaults = (): Options => ({
    shireSync: 1,
    rivendellSync: 0,
    shireEpoch: fullYearDate(0, 11, 23),
    rivendellEpoch: fullYearDate(1, 2, 22),
    traditional: false,
    rivendellRules: RivendellRulesEnum.TRADITIONAL,
});
export const shireSchemes = [
    "Solsticio de verano del hemisferio norte",
    "Referencia del Apéndice D (aproximada)",
    "Año Nuevo hobbit el 25 de diciembre",
    "Adaptación estacional austral",
];
export const shireSchemeDescriptions = [
    "Esta sincronización aproxima el Día de Año Medio de la Comarca al solsticio de verano del calendario gregoriano moderno. Es especialmente útil para quienes desean relacionar las festividades hobbits con las estaciones del hemisferio norte.",
    "Esta sincronización parte de la correspondencia aproximada que Tolkien establece entre nuestro 1 de enero y el noveno día del primer mes de la Comarca. Permite utilizar una referencia común independientemente del país del lector. No representa una fecha histórica exacta en nuestro mundo.",
    "Esta sincronización coloca el Año Nuevo hobbit el 25 de diciembre como una convención alternativa de inicio invernal.",
    "Esta alternativa aproxima las festividades de la Comarca a las estaciones del hemisferio sur. Modifica sus equivalencias gregorianas, pero no las fechas internas de los acontecimientos narrados por Tolkien. Se elige voluntariamente; no se activa por ubicación, país o zona horaria.",
];
export const rivendellSchemes = [
    "Enderi cerca del 22 de septiembre",
    "Yestarë el 25 de marzo · reforma moderna",
    "Yestarë cerca del 6 de Astron",
    "Propuesta de Boris Shapiro",
    "Enderi cerca del 25 de marzo · hemisferio sur",
];

export function setShireScheme(o: Options, index: number): Options {
    const epochs = [
        fullYearDate(0, 11, 21),
        fullYearDate(0, 11, 23),
        fullYearDate(0, 11, 25),
        fullYearDate(0, 5, 22),
    ];
    const next = { ...o, shireSync: index, shireEpoch: epochs[index] };
    if (o.rivendellSync === 2) {
        next.rivendellEpoch = new Date(next.shireEpoch);
        next.rivendellEpoch.setDate(next.rivendellEpoch.getDate() + 94);
    }
    return next;
}
export function setRivendellScheme(o: Options, index: number): Options {
    const epochs = [
        fullYearDate(1, 2, 22),
        fullYearDate(1, 2, 25),
        new Date(o.shireEpoch),
        fullYearDate(1, 2, 27),
        fullYearDate(0, 8, 22),
    ];
    if (index === 2) epochs[2].setDate(epochs[2].getDate() + 94);
    return {
        ...o,
        rivendellSync: index,
        rivendellEpoch: epochs[index],
        rivendellRules:
            index === 1
                ? RivendellRulesEnum.REFORMED
                : RivendellRulesEnum.TRADITIONAL,
    };
}
export function getCalendar(date: Date, system: System, o: Options): Calendar {
    if (system === "shire")
        return makeShireCalendarDates(
            date,
            o.shireEpoch,
            o.traditional
                ? GondorLeapYearRuleEnum.TRADITIONAL
                : GondorLeapYearRuleEnum.GREGORIAN
        );
    if (system === "rivendell")
        return makeRivendellCalendarDates(
            date,
            o.rivendellEpoch,
            o.rivendellRules
        );
    const reckoning = {
        kings: GondorReckoningEnum.KINGS,
        stewards: GondorReckoningEnum.STEWARDS,
        new: GondorReckoningEnum.NEW,
    }[system];
    return makeGondorCalendarDates(
        date,
        o.shireEpoch,
        reckoning,
        o.traditional
            ? GondorLeapYearRuleEnum.TRADITIONAL
            : GondorLeapYearRuleEnum.GREGORIAN
    );
}
export const selectedDay = (cal: Calendar, date: Date) =>
    cal.dates.find((d) => datesMatch(d.gregorian, date))!;
export const dateKey = (date: Date) =>
    `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
export const civilDate = (date: Date, short = false) => {
    const astronomicalYear = date.getFullYear();
    const monthAndDay = new Intl.DateTimeFormat("es-MX", {
        day: "numeric",
        month: short ? "short" : "long",
    }).format(date);
    // JavaScript includes year 0; historical labels do not.
    const yearLabel = astronomicalYear <= 0
        ? `${1 - astronomicalYear} a. C.`
        : String(astronomicalYear);
    if (short && astronomicalYear > 0) return monthAndDay;
    return short ? `${monthAndDay} ${yearLabel}` : `${monthAndDay} de ${yearLabel}`;
};
export const civilMonths = Array.from({ length: 12 }, (_, i) =>
    new Intl.DateTimeFormat("es-MX", { month: "long" }).format(
        fullYearDate(2000, i, 1)
    )
);

export const spanishMonths = ShireMonths.map((m) =>
    translateEnglishName(m.tolkien)
);
export const spanishWeek = ShireWeekdays.map((w) =>
    translateEnglishName(w.tolkien)
);
const spanishConjunction = (name: string): string =>
    name.replace(/\s+or\s+/gi, " o ");
export const days: Record<
    string,
    { es: string; note: string; origin: string }
> = {
    "1 Yule": {
        es: "Yule 1",
        note: "El último día del año hobbit. Pertenece a la semana, pero no a un mes.",
        origin: "Apéndice D, nota 2, Kindle p. 726",
    },
    "2 Yule": {
        es: "Yule 2",
        note: "El primer día del año hobbit. Pertenece a la semana, pero no a un mes.",
        origin: "Apéndice D, nota 2, Kindle p. 726",
    },
    "1 Lithe": {
        es: "Lithe 1",
        note: "Uno de los días de celebración entre Antelithe y Postlithe. Forma parte de la semana.",
        origin: "Apéndice D, nota 1, Kindle p. 726",
    },
    "2 Lithe": {
        es: "Lithe 2",
        note: "Un día de celebración entre Antelithe y Postlithe. En los años bisiestos de la Comarca, se celebra después de Sobrelithe. Forma parte de la semana.",
        origin: "Apéndice D, nota 1, Kindle p. 726",
    },
    "Midyear's Day": {
        es: "Día de Año Medio",
        note: "En la Comarca, después de su reforma, no pertenece a ningún mes ni a ninguna semana.",
        origin: "Apéndice D, nota 1, Kindle p. 726",
    },
    Overlithe: {
        es: "Sobrelithe",
        note: "El día adicional de los años bisiestos hobbits. Después de la reforma de la Comarca queda fuera de los meses y de la semana, a diferencia de Yule y Lithe, que están fuera de los meses pero conservan día semanal.",
        origin: "Apéndice D, nota 1, Kindle p. 726",
    },
    Yestarë: {
        es: "Primer día",
        note: "El primer día del año, fuera de los meses o estaciones ordinarios.",
        origin: "Apéndice D, pp. Kindle 605–606",
    },
    Mettarë: {
        es: "Último día",
        note: "El último día del año, fuera de los meses o estaciones ordinarios.",
        origin: "Apéndice D, pp. Kindle 605–606",
    },
    Enderë: {
        es: "Día medio",
        note: "En Imladris, los Enderi son tres días colocados en medio del loa; cada doce años se duplican a seis. No deben confundirse con el yén, que abarca 144 loa.",
        origin: "Apéndice D, pp. Kindle 605–606",
    },
    Loëndë: {
        es: "Día de Año Medio",
        note: "El día de año medio de Gondor; su posición estacional cambia en el Nuevo Cómputo.",
        origin: "Apéndice D, pp. Kindle 605–608",
    },
    Tuilérë: {
        es: "Día de primavera",
        note: "Día de primavera fuera de los meses en el cómputo de los Senescales.",
        origin: "Apéndice D, p. Kindle 608",
    },
    Yáviérë: {
        es: "Día de otoño",
        note: "Día de otoño fuera de los meses en el cómputo de los Senescales.",
        origin: "Apéndice D, p. Kindle 608",
    },
    Cormarë: {
        es: "Día del Anillo",
        note: "Día del Anillo: el día adicional que el motor sitúa junto a la fiesta dedicada a Frodo.",
        origin: "Apéndice D, p. Kindle 613; ubicación según el motor",
    },
    "Reformed Enderë": {
        es: "Día medio bisiesto",
        note: "Día adicional de las reglas reformadas modernas de Rivendel; no es una reforma de Tolkien.",
        origin: "Propuesta interpretativa de Paul Sarando",
    },
};
export function monthName(
    system: System,
    index: number,
    names: Names = "es"
): string {
    if (system === "shire") {
        const month = ShireMonths[index];
        return names === "appendixD"
            ? appendixDName(month.shire)
            : names === "es"
            ? spanishMonths[index]
            : ShireMonths[index][
                  names === "bree"
                      ? ShireRegionEnum.BREE
                      : names === "english"
                      ? ShireRegionEnum.TOLKIEN
                      : ShireRegionEnum.SHIRE
              ];
    }
    const key =
        names === "sindarin"
            ? "sindarin"
            : names === "english"
            ? "english"
            : "quenya";
    const month =
        system === "rivendell"
            ? RivendellMonths[index]
            : GondorMonths[(index + (system === "new" ? 3 : 0)) % 12];
    return names === "es" || names === "appendixD"
        ? translateEnglishName(month.english)
        : month[key];
}
export function weekdayNames(system: System, names: Names = "es"): string[] {
    if (system === "shire")
        return names === "appendixD"
            ? ShireWeekdays.map((w) => appendixDName(w.shire))
            : names === "es"
            ? spanishWeek
            : ShireWeekdays.map(
                  (w) =>
                      w[
                          names === "bree"
                              ? ShireRegionEnum.BREE
                              : names === "english"
                              ? ShireRegionEnum.TOLKIEN
                              : ShireRegionEnum.SHIRE
                      ]
              );
    const key =
        names === "sindarin"
            ? "sindarin"
            : names === "english"
            ? "english"
            : "quenya";
    return (system === "rivendell" ? RivendellWeekdays : GondorWeekdays).map(
        (w) => (names === "es" || names === "appendixD"
            ? translateEnglishName(w.english)
            : names === "english" ? w[key] : spanishConjunction(w[key]))
    );
}
export function dayLabel(
    d: CalendarDate,
    system: System,
    names: Names = "es"
): string {
    if (typeof d.day === "number") {
        const month = monthName(system, d.month, names);
        return (names === "es" || names === "appendixD") && month.startsWith("Mes ")
            ? `${d.day} del ${month.toLocaleLowerCase("es-MX")}`
            : `${d.day} de ${month}`;
    }
    if (system === "shire") {
        if (names === "bree" && "region" in d)
            return (d as any).region?.bree || d.day;
        return names === "es" || names === "appendixD"
            ? days[d.day]?.es || d.day
            : d.day;
    }
    const holiday = (
        system === "rivendell" ? RivendellHolidays : GondorHolidays
    )[d.day];
    if (!holiday)
        return names === "es" || names === "appendixD"
            ? days[d.day]?.es || d.day
            : d.day;
    if (names === "es" || names === "appendixD")
        return translateEnglishName(holiday.english);
    return holiday[
        names === "english"
            ? "english"
            : names === "sindarin"
            ? "sindarin"
            : "quenya"
    ];
}
export function dateFromFields(
    day: string,
    month: string,
    year: string
): Date | null {
    if (!day.trim() || !month.trim() || !year.trim()) return null;
    const [d, m, y] = [Number(day), Number(month), Number(year)];
    if (![d, m, y].every(Number.isInteger)) return null;
    const result = fullYearDate(y, m, d);
    return Number.isFinite(result.getTime())
        && result.getDate() === d
        && result.getMonth() === m
        && result.getFullYear() === y
        ? result
        : null;
}

export interface GlossaryTerm {
    original: string;
    label: string;
    forms: string;
    source: string;
    sourceUrl?: string;
    sourceLinkLabel?: string;
    note: string;
    categories: GlossaryCategory[];
    aliases?: string[];
    positions?: { calendar: string; day: number }[];
}
export type GlossaryCategory =
    | "Comarca y Bree"
    | "Rivendel"
    | "Gondor"
    | "Festividades"
    | "Conceptos cronológicos";
const appendixDShireSource =
    "Apéndice D, tabla de meses y días, edición revisada en español de 2024 (ISBN digital 978-84-450-7793-1) y edición ilustrada de 2025 (ISBN 978-84-450-1958-0); traducción de Luis Domènech y Matilde Horne, revisión coordinada por Martin Simonson y realizada por Mónica Sanz Rodríguez.";
const modernSindarinHolidays = new Set([
    "Yestarë", "Enderë", "Mettarë", "Loëndë", "Tuilérë", "Yáviérë", "Cormarë",
]);
const elaranHolidayProposalSource = "https://www.reddit.com/r/sindarin/comments/ctho78/names_for_holidays_new_years_dayeve_midyears_day/";
export const glossary: GlossaryTerm[] = [
    {
        original: "Shire Reckoning",
        label: "Cómputo de la Comarca",
        forms: "Shire nombra la región de la Comarca; Shire Reckoning, su sistema de calendario",
        source: "Apéndice D, pp. Kindle 604, 608 y 610",
        note: "La Comarca es la región habitada por los hobbits; su cómputo es el sistema calendárico que usan allí. No es simplemente nuestro calendario con otros nombres.",
        categories: ["Comarca y Bree"],
        aliases: ["Shire", "Shire Reckoning", "Hobbit calendar", "calendario hobbit"],
    },
    {
        original: "Rivendell Reckoning",
        label: "Cómputo de Rivendel",
        forms: "Imladris es el nombre sindarin del lugar; el Cómputo de Rivendel es su sistema de calendario",
        source: "Apéndice D, pp. Kindle 605–606 y 610",
        note: "Imladris es el lugar llamado Rivendel en español. El Cómputo de Rivendel describe cómo se cuenta el tiempo allí: su loa se divide en seis estaciones y sus semanas tienen seis días. No es un calendario gregoriano con otros nombres.",
        categories: ["Rivendel"],
        aliases: ["Imladris", "Rivendell", "Rivendell Reckoning", "calendario élfico"],
    },
    {
        original: "Stewards’ Reckoning",
        label: "Cómputo de los Senescales",
        forms: "—",
        source: "Apéndice D, apartado del Cómputo de los Senescales, Kindle p. 608",
        note: "Revisión del cómputo de Gondor bajo Mardil, el primer Senescal Regente. Entró en vigor en T. E. 2060, después de una corrección especial de dos días en 2059. Reorganiza el año y sus días festivos.",
        categories: ["Gondor"],
        aliases: ["Stewards Reckoning", "Cómputo de los Senescales", "calendario de los Senescales"],
    },
    {
        original: "Kings’ Reckoning",
        label: "Cómputo de los Reyes",
        forms: "—",
        source: "Apéndice D, apartado del Cómputo de los Reyes, Kindle pp. 605–608",
        note: "Cómputo histórico de Númenor y Gondor, anterior a la revisión de los Senescales. En un año ordinario tiene diez meses de treinta días y dos de treinta y uno (Nárië y Cermië), además de tres jornadas fuera de los meses. La edición consultada también emplea la forma «Cómputo del Rey».",
        categories: ["Gondor"],
        aliases: ["Kings Reckoning", "Cómputo del Rey", "Cómputo de los Reyes"],
    },
    {
        original: "New Reckoning",
        label: "Nuevo Cómputo",
        forms: "—",
        source: "Apéndice D, apartado del Nuevo Cómputo, Kindle p. 613 y nota 8, p. 733",
        note: "Cómputo del Reino Restaurado después de la caída de Sauron. Su año comienza en primavera y el nuevo inicio recuerda ese acontecimiento; desplaza el comienzo respecto de las tradiciones anteriores. Véase también la nota 8 sobre Yestarë.",
        categories: ["Gondor", "Conceptos cronológicos"],
        aliases: ["New Reckoning", "cómputo del Reino Restaurado"],
    },
    {
        original: "T. E.",
        label: "Tercera Edad",
        forms: "Abreviatura cronológica: T. E. · por ejemplo, T. E. 3019",
        source: "Apéndice B, encabezados de la cronología",
        note: "Abreviatura de Tercera Edad, uno de los períodos de la cronología interna de la Tierra Media. En una ficha como T. E. 3019, el año pertenece a esa cronología narrativa, no al calendario gregoriano.",
        categories: ["Conceptos cronológicos"],
        aliases: ["TE", "T E", "Tercera Edad", "T. E. 3019", "TE 3019"],
    },
    {
        original: "S. E.",
        label: "Segunda Edad",
        forms: "Abreviatura cronológica: S. E.",
        source: "Apéndice B, encabezados de la cronología",
        note: "Abreviatura de Segunda Edad, uno de los períodos de la cronología interna de la Tierra Media. Su número de año pertenece al relato y no al calendario gregoriano.",
        categories: ["Conceptos cronológicos"],
        aliases: ["SE", "S E", "Segunda Edad"],
    },
    {
        original: "C. E.",
        label: "Cuarta Edad",
        forms: "Abreviatura cronológica: C. E.",
        source: "Apéndice B, encabezados de la cronología",
        note: "Abreviatura de Cuarta Edad, el período de la cronología interna posterior a la Guerra del Anillo. Su número de año pertenece al relato y no al calendario gregoriano.",
        categories: ["Conceptos cronológicos"],
        aliases: ["CE", "C E", "Cuarta Edad"],
    },
    {
        original: "C. C.",
        label: "Cómputo de la Comarca",
        forms: "Abreviatura cronológica: C. C. · por ejemplo, C. C. 1419",
        source: "Apéndice B, entrada de T. E. 3019; Apéndice D, Cómputo de la Comarca",
        note: "Abreviatura de Cómputo de la Comarca. Distingue el año hobbit 1419 del año de la Tercera Edad 3019 con el que se relaciona en la cronología.",
        categories: ["Comarca y Bree", "Conceptos cronológicos"],
        aliases: ["CC", "C C", "Cómputo de la Comarca", "C. C. 1419"],
    },
    {
        original: "S. R.",
        label: "Cómputo de la Comarca (forma inglesa)",
        forms: "Abreviatura inglesa: S. R. · Shire Reckoning",
        source: "Apéndice D, nomenclatura de la Comarca; forma inglesa en fuentes bibliográficas",
        note: "S. R. abrevia Shire Reckoning en referencias en inglés. En español, esta edición usa C. C. para Cómputo de la Comarca. Ambas formas nombran el mismo cómputo; no son dos calendarios distintos.",
        categories: ["Comarca y Bree", "Conceptos cronológicos"],
        aliases: ["SR", "S R", "Shire Reckoning", "C. C.", "C.C.", "Cómputo de la Comarca"],
    },
    {
        original: "a. C.",
        label: "antes de Cristo",
        forms: "Rótulo de fecha gregoriana: a. C.",
        source: "Convención de escritura de fechas gregorianas empleada por la interfaz",
        note: "La interfaz añade a. C. a las equivalencias gregorianas anteriores a nuestra era. Es una etiqueta de nuestro calendario, no parte de la cronología interna de Tolkien; el año astronómico cero se muestra como 1 a. C.",
        categories: ["Conceptos cronológicos"],
        aliases: ["AC", "a C", "antes de Cristo", "años antes de Cristo", "a. C. 3954"],
    },
    {
        original: "Traditional Rivendell rules",
        label: "Reglas tradicionales de Rivendel",
        forms: "Descripción de Imladris en el Apéndice D",
        source: "Apéndice D, apartado del calendario de Imladris, Kindle pp. 605–606",
        note: "Las reglas tradicionales describen el año élfico de Imladris: el loa se organiza en seis estaciones y su calendario añade los Enderi en el centro del año; en el ciclo de doce años se duplican, salvo la excepción indicada por Tolkien al cerrar un ciclo de 432 años. Es la regla de la obra, no una adaptación moderna.",
        categories: ["Rivendel", "Conceptos cronológicos"],
        aliases: ["regla tradicional", "reglas tradicionales", "cómputo tradicional de Rivendel", "Imladris traditional calendar"],
    },
    {
        original: "Reformed Rivendell rules",
        label: "Reglas reformadas de Rivendel",
        forms: "Alternativa moderna de consulta · un día medio bisiesto reformado",
        source: "Regla de consulta propuesta en el motor de Paul Sarando; el análisis original sobre la deriva está en inglés.",
        sourceUrl: "https://github.com/psarando/shire-reckoning/blob/main/Rivendell_Drift.md",
        sourceLinkLabel: "Análisis original de la deriva de Rivendel (inglés)",
        note: "Es una alternativa moderna del motor, no una regla escrita por Tolkien. Usa la secuencia de años bisiestos gregorianos para alinear el loa de la consulta y muestra un «Día medio bisiesto» reformado; no sustituye los Enderi ni la excepción tradicional de 432 años.",
        categories: ["Rivendel", "Conceptos cronológicos"],
        aliases: ["regla reformada", "reglas reformadas", "Enderë reformado", "Reformed Enderë", "día medio bisiesto", "Paul Sarando"],
    },
    {
        original: "yén",
        label: "yén",
        forms: "Quenya: yén",
        source: "Apéndice D, apartado del calendario de Imladris, Kindle p. 605",
        note: "Un yén equivale a 144 loa, es decir, 144 años solares. El loa es el año solar élfico y se divide en seis estaciones. El yén es una unidad distinta: no es una estación ni un ciclo de intercalación de doce años; los Enderi se incorporan conforme a ese ciclo, con la excepción indicada por Tolkien.",
        categories: ["Rivendel", "Conceptos cronológicos"],
        aliases: ["yen", "yéni", "yén", "yén solar", "años élficos"],
    },
    {
        original: "loa",
        label: "loa",
        forms: "Quenya: loa",
        source: "Apéndice D, apartado del calendario de Imladris, Kindle p. 605",
        note: "Año solar de los Eldar, articulado mediante las estaciones. Es una unidad distinta del yén, que abarca 144 años solares.",
        categories: ["Rivendel", "Conceptos cronológicos"],
        aliases: ["loa", "loar", "años solares élficos"],
    },
    {
        original: "Mean Solar Year",
        label: "Duración media del año solar",
        forms: "365 días, 5 horas, 48 minutos y 46 segundos",
        source: "Apéndice D, segunda nota numerada 2 (duración del año solar), Kindle p. 727",
        note: "Valor medio que el texto usa para explicar los ajustes de calendario: es una aproximación expresada con precisión en horas, no una constante exacta universal para toda definición astronómica del año. En el ejemplar Kindle esta nota tiene el mismo número que una nota distinta sobre Yule; se identifica aquí por su tema.",
        categories: ["Conceptos cronológicos"],
        aliases: ["año solar", "año medio", "duración del año", "365 días", "365.2422 días", "nota 2 año solar"],
    },
    {
        original: "Gregorian synchronization",
        label: "Referencia del Apéndice D: 9 de Postyule / Afteryule",
        forms: "Edición en español: Postyule · forma inglesa: Afteryule",
        source: `${appendixDShireSource} La equivalencia con el 1 de enero es una sincronización moderna de consulta, no una fecha histórica fijada por Tolkien.`,
        note: "La tabla visual del Apéndice D en las dos ediciones revisadas consultadas confirma Postyule como nombre en español de Afteryule. Por separado, la sincronización moderna usada aquí relaciona aproximadamente el día 9 de ese mes con el 1 de enero gregoriano. Esto no convierte Postyule en enero gregoriano ni afirma que ambos calendarios sean idénticos.",
        categories: ["Comarca y Bree", "Conceptos cronológicos"],
        aliases: ["9 de Afteryule", "9 Postyule (rótulo previo de Aglarond)", "Postyule", "1 de enero", "9 del primer mes", "sincronización de enero"],
    },
    ...Object.entries(days).map(([original, t]) => ({
        original:
            (RivendellHolidays[original] || GondorHolidays[original])?.english
            || original,
        label: t.es,
        forms: (() => {
            const holiday = RivendellHolidays[original] || GondorHolidays[original];
            return holiday
                ? `Quenya: ${original} · sindarin: ${spanishConjunction(holiday.sindarin)}`
                : original;
        })(),
        source: modernSindarinHolidays.has(original)
            ? `${t.origin} · nombre quenya del Apéndice D; la forma sindarin es una propuesta moderna de Elaran, no atestiguada por Tolkien.`
            : `${t.origin} · equivalencia editorial de la etiqueta inglesa`,
        sourceUrl: modernSindarinHolidays.has(original) ? elaranHolidayProposalSource : undefined,
        note: `${t.note}${modernSindarinHolidays.has(original) ? " Tolkien no proporcionó equivalentes sindarin atestiguados para estas festividades. En su respuesta pública, Elaran propone cognados sindarin directos; son una propuesta lingüística moderna, no formas de Tolkien." : ""}`,
        categories: ["Festividades"] as GlossaryCategory[],
        aliases: [
            original,
            original.replace(/ë/g, "e").replace(/é/g, "e"),
            ...(original === "Enderë" ? ["Enderi", "Endere", "Enderë", "Enderi"] : []),
            ...(original === "1 Yule" ? ["Yule primero", "primer Yule"] : []),
            ...(original === "2 Yule" ? ["Yule segundo", "segundo Yule"] : []),
        ],
    })),
    ...ShireMonths.map((m, i) => ({
        original: m.shire,
        label: appendixDName(m.shire),
        forms: `Forma inglesa de referencia: ${m.shire} · nombre narrativo: ${m.tolkien} (${translateEnglishName(m.tolkien)}) · Bree: ${m.bree}`,
        source: appendixDShireSource,
        note: `${["Primer", "Segundo", "Tercer", "Cuarto", "Quinto", "Sexto", "Séptimo", "Octavo", "Noveno", "Décimo", "Undécimo", "Duodécimo"][i]} mes, de treinta días, del Cómputo de la Comarca. La tabla de la edición en español ofrece «${appendixDName(m.shire)}»; la forma inglesa de referencia es «${m.shire}». Los rótulos narrativos como ${m.tolkien} facilitan la lectura, pero no convierten el mes hobbit en un mes gregoriano. En Bree se usa «${m.bree}».`,
        categories: ["Comarca y Bree"] as GlossaryCategory[],
        aliases: [m.tolkien, translateEnglishName(m.tolkien), appendixDName(m.shire), m.shire, m.bree, `${m.shire} (mes hobbit)`, `${m.bree} (Bree)`],
    })),
    ...ShireWeekdays.map((w, i) => ({
        original: w.shire,
        label: appendixDName(w.shire),
        forms: `Forma inglesa de referencia: ${w.shire} · nombre narrativo: ${w.tolkien} (${translateEnglishName(w.tolkien)}) · Bree: ${w.bree}`,
        source: appendixDShireSource,
        note: `Día ${i + 1} de la semana de siete días en la Comarca y Bree. La tabla de la edición en español emplea «${appendixDName(w.shire)}»; la forma inglesa de referencia es «${w.shire}». No promete coincidir con el día de la semana gregoriano de la fecha convertida.`,
        categories: ["Comarca y Bree"] as GlossaryCategory[],
        aliases: [w.tolkien, translateEnglishName(w.tolkien), appendixDName(w.shire), w.shire, w.bree, `${w.shire} (Comarca)`, `${w.bree} (Bree)`, ...(w.shire === "Hevensday" ? ["Dimier"] : [])],
    })),
    ...RivendellMonths.map((m, i) => ({
        original: m.english,
        label: translateEnglishName(m.english),
        forms: `Quenya: ${m.quenya} · sindarin: ${m.sindarin}`,
        source: "Apéndice D, apartados del calendario de Imladris, Kindle pp. 605–606 y 610 · equivalencia editorial",
        note:
            i === 5
                ? "Movimiento traduce Stirring: la naturaleza vuelve a ponerse en movimiento al acercarse la primavera."
                : i === 2
                  ? `Estación ${i + 1} de seis dentro del loa de Imladris. Otoño se acompaña aquí con la glosa «época de frutos» para orientar la lectura de Yávië; se conservan los nombres quenya ${m.quenya} y sindarin ${m.sindarin}.`
                  : i === 3
                    ? `Estación ${i + 1} de seis dentro del loa de Imladris. Marchitamiento también puede leerse como declinación del año; es una glosa descriptiva, no un nombre propio. Se conservan los nombres quenya ${m.quenya} y sindarin ${m.sindarin}.`
                    : `Estación ${i + 1} de seis dentro del loa de Imladris. La etiqueta en español es una ayuda de interfaz; se conservan los nombres quenya ${m.quenya} y sindarin ${m.sindarin}.`,
        categories: ["Rivendel"] as GlossaryCategory[],
        aliases: [m.english, m.quenya, m.sindarin, m.quenya.normalize("NFD").replace(/[\u0300-\u036f]/g, ""), m.sindarin.normalize("NFD").replace(/[\u0300-\u036f]/g, "")],
    })),
    ...GondorMonths.map((m, i) => ({
        original: m.english,
        label: translateEnglishName(m.english),
        forms: `Quenya: ${m.quenya} · sindarin: ${m.sindarin}`,
        source: "Apéndice D, apartados de los calendarios de Gondor y tabla de nombres quenya/sindarin (edición digital revisada de 2024, ISBN 978-84-450-7793-1; edición ilustrada de 2025, ISBN 978-84-450-1958-0).",
        note: `Mes ${i + 1} en la secuencia de nombres de Gondor. ${i === 5 || i === 6 ? "En el Cómputo de los Reyes tiene treinta y un días; en los Senescales, treinta." : "Tiene treinta días en los cómputos de los Reyes y los Senescales."} El rótulo en español vierte la etiqueta inglesa descriptiva para facilitar la consulta; no sustituye los nombres quenya ${m.quenya} o sindarin ${m.sindarin}.`,
        categories: ["Gondor"] as GlossaryCategory[],
        aliases: [m.english, ...(m.english === "Wet Month" ? ["Wet Month", "Mes lluvioso", "Mes húmedo"] : []), m.quenya, m.sindarin, m.quenya.normalize("NFD").replace(/[\u0300-\u036f]/g, ""), m.sindarin.normalize("NFD").replace(/[\u0300-\u036f]/g, "")],
    })),
    ...[
        ...RivendellWeekdays,
        ...GondorWeekdays.filter(
            (w) => !RivendellWeekdays.some((r) => r.english === w.english)
        ),
    ].map((w) => {
        const rivendellPosition = RivendellWeekdays.findIndex(
            (item) => item.english === w.english
        );
        const gondorPosition = GondorWeekdays.findIndex(
            (item) => item.english === w.english
        );
        const positions = [
            ...(rivendellPosition >= 0
                ? [{ calendar: "Rivendel", day: rivendellPosition + 1 }]
                : []),
            ...(gondorPosition >= 0
                ? [{ calendar: "Gondor", day: gondorPosition + 1 }]
                : []),
        ];
        return {
        original: w.english,
        label: translateEnglishName(w.english),
        forms: `Quenya: ${spanishConjunction(w.quenya)} · sindarin: ${spanishConjunction(w.sindarin)}`,
        source: "Apéndice D, apartado de las semanas élficas y de Gondor, Kindle p. 610 · equivalencia editorial",
        note: `Las semanas de Imladris y Gondor se describen por separado; algunos nombres coinciden y otros ocupan posiciones distintas. Se conservan los nombres quenya ${spanishConjunction(w.quenya)} y sindarin ${spanishConjunction(w.sindarin)}; el español es un rótulo de consulta.${w.english === "Two Trees Day" ? " Aldúya es el cuarto día de Rivendel; no es el Aldëa de Gondor." : ""}${w.english === "White Tree's Day" ? " Aldëa es el cuarto día de Gondor y se distingue de Aldúya, el día de los Dos Árboles de Rivendel." : ""}${w.english === "Sea Day" ? " Eärenya es el sexto día de Gondor, no una jornada intercalaria." : ""}`,
        categories: [
            ...(RivendellWeekdays.some((r) => r.english === w.english) ? ["Rivendel" as const] : []),
            ...(GondorWeekdays.some((g) => g.english === w.english) ? ["Gondor" as const] : []),
        ],
        positions,
        aliases: [w.english, w.quenya, spanishConjunction(w.quenya), w.sindarin, spanishConjunction(w.sindarin), w.quenya.normalize("NFD").replace(/[\u0300-\u036f]/g, ""), w.sindarin.normalize("NFD").replace(/[\u0300-\u036f]/g, "")],
    };
    }),
];
