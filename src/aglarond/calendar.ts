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
import { translateEnglishName } from "./editorial/names";

export type System = "shire" | "rivendell" | "stewards" | "new" | "kings";
export type Names =
    | "es"
    | "original"
    | "quenya"
    | "sindarin"
    | "english"
    | "bree";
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
    return glossary.filter((term) => {
        if (category !== "Todas" && !term.categories.includes(category)) {
            return false;
        }
        const searchable = normalize(
            [term.original, term.label, term.forms, term.note, ...(term.aliases || [])].join(" ")
        );
        return !needle || searchable.includes(needle);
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
        note: "Un día de celebración entre Antelithe y Postlithe. Forma parte de la semana.",
        origin: "Apéndice D, nota 1, Kindle p. 726",
    },
    "Midyear's Day": {
        es: "Día de Año Medio",
        note: "En la Comarca, después de su reforma, no pertenece a ningún mes ni a ninguna semana.",
        origin: "Apéndice D, nota 1, Kindle p. 726",
    },
    Overlithe: {
        es: "Sobrelithe",
        note: "El día adicional de los años bisiestos hobbits. Después de la reforma de la Comarca queda fuera de la semana.",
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
    if (system === "shire")
        return names === "es"
            ? spanishMonths[index]
            : ShireMonths[index][
                  names === "bree"
                      ? ShireRegionEnum.BREE
                      : names === "english"
                      ? ShireRegionEnum.TOLKIEN
                      : ShireRegionEnum.SHIRE
              ];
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
    return names === "es" ? translateEnglishName(month.english) : month[key];
}
export function weekdayNames(system: System, names: Names = "es"): string[] {
    if (system === "shire")
        return names === "es"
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
        (w) => (names === "es" ? translateEnglishName(w.english) : w[key])
    );
}
export function dayLabel(
    d: CalendarDate,
    system: System,
    names: Names = "es"
): string {
    if (typeof d.day === "number") {
        const month = monthName(system, d.month, names);
        return names === "es" && month.startsWith("Mes ")
            ? `${d.day} del ${month.toLocaleLowerCase("es-MX")}`
            : `${d.day} de ${month}`;
    }
    if (system === "shire") {
        if (names === "bree" && "region" in d)
            return (d as any).region?.bree || d.day;
        return names === "es" ? days[d.day]?.es || d.day : d.day;
    }
    const holiday = (
        system === "rivendell" ? RivendellHolidays : GondorHolidays
    )[d.day];
    if (!holiday) return names === "es" ? days[d.day]?.es || d.day : d.day;
    if (names === "es") return translateEnglishName(holiday.english);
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
export const glossary: GlossaryTerm[] = [
    {
        original: "Shire Reckoning",
        label: "Cómputo de la Comarca",
        forms: "Shire",
        source: "Apéndice D, pp. Kindle 604, 608 y 610",
        note: "La Comarca conserva su propio cómputo; no es simplemente nuestro calendario con otros nombres.",
        categories: ["Comarca y Bree"],
        aliases: ["Shire", "Shire Reckoning", "Hobbit calendar", "calendario hobbit"],
    },
    {
        original: "Rivendell Reckoning",
        label: "Cómputo de Rivendel",
        forms: "Imladris",
        source: "Apéndice D, pp. Kindle 605–606 y 610",
        note: "Cómputo de Imladris: su año solar, o loa, se divide en seis estaciones y sus semanas tienen seis días. No es un calendario gregoriano con otros nombres.",
        categories: ["Rivendel"],
        aliases: ["Imladris", "Rivendell", "Rivendell Reckoning", "calendario élfico"],
    },
    {
        original: "Stewards’ Reckoning",
        label: "Cómputo de los Senescales",
        forms: "—",
        source: "Apéndice D, apartado del Cómputo de los Senescales, Kindle p. 608",
        note: "Revisión del cómputo de Gondor bajo los Senescales. Reorganiza el año y sus días festivos; los detalles deben leerse dentro de la historia del reino.",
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
        note: "Cómputo del Reino Restaurado. Su primer día cae en primavera y desplaza el inicio del año respecto de las tradiciones anteriores; véase también la nota 8 sobre Yestarë.",
        categories: ["Gondor", "Conceptos cronológicos"],
        aliases: ["New Reckoning", "cómputo del Reino Restaurado"],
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
        note: "Valor medio que el texto usa para explicar los ajustes de calendario. En el ejemplar Kindle esta nota tiene el mismo número que una nota distinta sobre Yule; se identifica aquí por su tema.",
        categories: ["Conceptos cronológicos"],
        aliases: ["año solar", "año medio", "duración del año", "365 días", "365.2422 días", "nota 2 año solar"],
    },
    {
        original: "Gregorian synchronization",
        label: "Alineación del día 9 del primer mes hobbit",
        forms: "Nombre inglés del mes en el motor: Afteryule",
        source: "Apéndice D, calendario de la Comarca, Kindle p. 610; fecha gregoriana: esquema de sincronización del motor",
        note: "La sincronización fija el día 9 del primer mes hobbit (Afteryule en el nombre inglés del motor) como equivalente al 1 de enero gregoriano. Es un punto de partida moderno para relacionar calendarios, no una fecha que Tolkien establezca como hecho histórico. «Postyule» no aparece en las búsquedas de texto de esta edición Kindle y no se presenta como variante publicada.",
        categories: ["Comarca y Bree", "Conceptos cronológicos"],
        aliases: ["9 de Afteryule", "9 Postyule (rótulo previo de Aglarond)", "Postyule", "1 de enero", "9 del primer mes", "sincronización de enero"],
    },
    ...Object.entries(days).map(([original, t]) => ({
        original:
            (RivendellHolidays[original] || GondorHolidays[original])?.english
            || original,
        label: t.es,
        forms: [
            original,
            (RivendellHolidays[original] || GondorHolidays[original])?.sindarin,
        ]
            .filter(Boolean)
            .join(" · "),
        source: `${t.origin} · equivalencia editorial de la etiqueta inglesa`,
        note: t.note,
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
        original: m.tolkien,
        label: spanishMonths[i],
        forms: `Comarca: ${m.shire} · Bree: ${m.bree}`,
        source: `Apéndice D, apartado del calendario de la Comarca, Kindle pp. 604 y 610 · equivalencia editorial del nombre narrativo`,
        note: `${["Primer", "Segundo", "Tercer", "Cuarto", "Quinto", "Sexto", "Séptimo", "Octavo", "Noveno", "Décimo", "Undécimo", "Duodécimo"][i]} mes de treinta días del calendario de la Comarca. La etiqueta en español facilita la consulta; su posición hobbit no coincide necesariamente con las fechas del mes gregoriano homónimo. En Bree, este mes tiene el nombre ${m.bree}.`,
        categories: ["Comarca y Bree"] as GlossaryCategory[],
        aliases: [m.tolkien, m.shire, m.bree, `${m.shire} (mes hobbit)`, `${m.bree} (Bree)`],
    })),
    ...ShireWeekdays.map((w, i) => ({
        original: w.tolkien,
        label: spanishWeek[i],
        forms: `Comarca: ${w.shire} · Bree: ${w.bree}`,
        source: "Apéndice D, apartados de las semanas de la Comarca y Bree, Kindle p. 610 · equivalencia editorial",
        note: `Día ${i + 1} de la semana de siete días en la Comarca y Bree. La etiqueta en español se ofrece para leer la interfaz; no promete coincidir con el día de la semana gregoriano de la fecha convertida.`,
        categories: ["Comarca y Bree"] as GlossaryCategory[],
        aliases: [w.tolkien, w.shire, w.bree, `${w.shire} (Comarca)`, `${w.bree} (Bree)`],
    })),
    ...RivendellMonths.map((m, i) => ({
        original: m.english,
        label: translateEnglishName(m.english),
        forms: `Quenya: ${m.quenya} · sindarin: ${m.sindarin}`,
        source: "Apéndice D, apartados del calendario de Imladris, Kindle pp. 605–606 y 610 · equivalencia editorial",
        note:
            i === 5
                ? "Movimiento traduce Stirring: la naturaleza vuelve a ponerse en movimiento al acercarse la primavera."
                : `Estación ${i + 1} de seis dentro del loa de Imladris. La etiqueta en español es una ayuda de interfaz; se conservan los nombres quenya ${m.quenya} y sindarin ${m.sindarin}.`,
        categories: ["Rivendel"] as GlossaryCategory[],
        aliases: [m.english, m.quenya, m.sindarin, m.quenya.normalize("NFD").replace(/[\u0300-\u036f]/g, ""), m.sindarin.normalize("NFD").replace(/[\u0300-\u036f]/g, "")],
    })),
    ...GondorMonths.map((m, i) => ({
        original: m.english,
        label: translateEnglishName(m.english),
        forms: `Quenya: ${m.quenya} · sindarin: ${m.sindarin}`,
        source: "Apéndice D, apartados de los calendarios de Gondor, Kindle pp. 608 y 610 · equivalencia editorial",
        note: `Mes ${i + 1} en la secuencia de nombres de Gondor. ${i === 5 || i === 6 ? "En el Cómputo de los Reyes tiene treinta y un días; en los Senescales, treinta." : "Tiene treinta días en los cómputos de los Reyes y los Senescales."} El rótulo en español vierte la etiqueta inglesa descriptiva para facilitar la consulta; no sustituye los nombres quenya ${m.quenya} o sindarin ${m.sindarin}.`,
        categories: ["Gondor"] as GlossaryCategory[],
        aliases: [m.english, m.quenya, m.sindarin, m.quenya.normalize("NFD").replace(/[\u0300-\u036f]/g, ""), m.sindarin.normalize("NFD").replace(/[\u0300-\u036f]/g, "")],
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
        forms: `Quenya: ${w.quenya} · sindarin: ${w.sindarin}`,
        source: "Apéndice D, apartado de las semanas élficas y de Gondor, Kindle p. 610 · equivalencia editorial",
        note: `Las semanas de Imladris y Gondor se describen por separado; algunos nombres coinciden y otros ocupan posiciones distintas. Se conservan los nombres quenya ${w.quenya} y sindarin ${w.sindarin}; el español es un rótulo de consulta.`,
        categories: [
            ...(RivendellWeekdays.some((r) => r.english === w.english) ? ["Rivendel" as const] : []),
            ...(GondorWeekdays.some((g) => g.english === w.english) ? ["Gondor" as const] : []),
        ],
        positions,
        aliases: [w.english, w.quenya, w.sindarin, w.quenya.normalize("NFD").replace(/[\u0300-\u036f]/g, ""), w.sindarin.normalize("NFD").replace(/[\u0300-\u036f]/g, "")],
    };
    }),
];
