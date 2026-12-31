import { fullYearDate } from "../Utils";
import { CalendarDate } from "../Utils";
import { Names, Options, System, civilDate, dayLabel, getCalendar, systems } from "./calendar";

export interface StoryEfemeride {
    id: string;
    title: string;
    description: string;
    internalDate: string;
    year: string;
    calendar: System;
    month: number;
    day: number | string;
    source: string;
    note: string;
    spoilers: boolean;
    dateEvidence: "explicit" | "approximate" | "inferred";
}

export interface CivilCommemoration {
    id: string;
    title: string;
    description: string;
    month: number;
    day: number;
    category: "community" | "tolkien-life" | "publication";
    /** Year of the historical event or first publication, when applicable. */
    originYear?: number;
    /** Local recurring time for an observance such as the annual toast. */
    localTime?: { hour: number; minute: number };
    source: string;
    sourceHref: string;
    additionalSources?: Array<{ label: string; href: string }>;
}

export interface StoryOccurrence {
    kind: "story";
    event: StoryEfemeride;
    date: Date;
    calendarLabel: string;
}

export interface CommemorationOccurrence {
    kind: "community";
    event: CivilCommemoration;
    date: Date;
    /** Full years elapsed since the event/publication, absent before its origin year. */
    yearsElapsed?: number;
}

export type EfemerideOccurrence = StoryOccurrence | CommemorationOccurrence;

export const PROFESSOR_TOAST_ORIGIN_YEAR = 2003;

// Las fechas internas siguen los hitos del Apéndice B y los pasajes señalados.
// Su repetición en otro año civil es una proyección de calendario, no una
// afirmación de que el acontecimiento narrativo volvió a suceder.
export const storyEfemerides: StoryEfemeride[] = [
    {
        id: "bilbo-birthday",
        title: "Cumpleaños de Bilbo",
        description: "Bilbo nació un 22 de Halimath. Su cumpleaños y el de Frodo comparten la misma fecha en la narración.",
        internalDate: "22 de Halimath, Cómputo de la Comarca",
        year: "T. E. 2890 · C. C. 1290",
        calendar: "shire",
        month: 8,
        day: 22,
        source: "Apéndice B, T. E. 2890, entrada del nacimiento de Bilbo; Libro I, capítulo 1, «Una reunión muy esperada».",
        note: "El capítulo confirma el cumpleaños compartido el 22 de septiembre en la nomenclatura traducida. El año es el de nacimiento en la cronología interna; la equivalencia gregoriana anual depende del modelo.",
        spoilers: false,
        dateEvidence: "explicit",
    },
    {
        id: "frodo-birthday",
        title: "Cumpleaños de Frodo",
        description: "Frodo comparte con Bilbo el 22 de Halimath, aunque sus años de nacimiento son distintos.",
        internalDate: "22 de Halimath, Cómputo de la Comarca",
        year: "T. E. 2968 · C. C. 1368",
        calendar: "shire",
        month: 8,
        day: 22,
        source: "Apéndice B, T. E. 2968, entrada del nacimiento de Frodo; Libro I, capítulo 1, «Una reunión muy esperada».",
        note: "El capítulo confirma que Frodo comparte el cumpleaños de Bilbo, el 22 de septiembre en la nomenclatura traducida. El Día del Hobbit se presenta por separado como conmemoración de la comunidad.",
        spoilers: false,
        dateEvidence: "explicit",
    },
    {
        id: "ring-destroyed",
        title: "Destrucción del Anillo Único y caída de Sauron",
        description: "La cronología de la Guerra del Anillo sitúa la destrucción del Anillo en este día.",
        internalDate: "25 de Rethe de 1419, Cómputo de la Comarca",
        year: "T. E. 3019 · C. C. 1419",
        calendar: "shire",
        month: 2,
        day: 25,
        source: "Apéndice B, T. E. 3019, 25 de marzo (25 de Rethe según el Cómputo de la Comarca); Libro VI, capítulo 3, «El Monte del Destino».",
        note: "Tolkien Reading Day, el 25 de marzo, es una conmemoración moderna independiente; no es la conversión gregoriana automática del 25 de Rethe.",
        spoilers: true,
        dateEvidence: "explicit",
    },
    {
        id: "elvish-new-year-3019",
        title: "Encuentro de Celeborn y Thranduil",
        description: "El Apéndice B fecha este encuentro el 6 de abril de T. E. 3019, equivalente al 6 de Astron de 1419 en el Cómputo de la Comarca.",
        internalDate: "6 de Astron de 1419, Cómputo de la Comarca",
        year: "T. E. 3019 · C. C. 1419",
        calendar: "shire",
        month: 3,
        day: 6,
        source: "Apéndice B, T. E. 3019, 6 de abril: encuentro de Celeborn y Thranduil. La nota 32 aclara que las fechas se expresan según la Comarca (6 de Astron). Apéndice D: Yestarë en Imladris cae poco más o menos en esa fecha.",
        note: "El Apéndice B fecha aquí un encuentro histórico. La correspondencia entre Yestarë y el 6 de Astron es aproximada; el Yestarë de cada año se calcula con el anclaje y las reglas de Rivendel, no queda fijado universalmente a esta fecha. La equivalencia gregoriana del encuentro cambia según el modelo.",
        spoilers: true,
        dateEvidence: "explicit",
    },
    {
        id: "cormallen",
        title: "Homenaje en el Campo de Cormallen",
        description: "Frodo y Sam son recibidos y honrados tras la destrucción del Anillo.",
        internalDate: "8 de Astron de 1419, Cómputo de la Comarca",
        year: "T. E. 3019 · C. C. 1419",
        calendar: "shire",
        month: 3,
        day: 8,
        source: "Apéndice B, T. E. 3019, 8 de abril según el Cómputo de la Comarca; Libro VI, capítulo 4, «El Campo de Cormallen», donde Tolkien indica el día 14 del Año Nuevo de Gondor y el 8 de abril de la Comarca.",
        note: "El 8 de abril es una fecha interna expresada con la nomenclatura traducida de la Comarca (Astron), no el 8 de abril gregoriano. La fecha gregoriana que muestra esta ficha es una proyección moderna calculada con el modelo seleccionado.",
        spoilers: true,
        dateEvidence: "explicit",
    },
    {
        id: "pelennor",
        title: "Batalla de los Campos del Pelennor",
        description: "Las fuerzas de Gondor y Rohan enfrentan al ejército de Mordor ante Minas Tirith.",
        internalDate: "15 de Rethe de 1419, Cómputo de la Comarca",
        year: "T. E. 3019 · C. C. 1419",
        calendar: "shire",
        month: 2,
        day: 15,
        source: "Apéndice B, T. E. 3019, 15 de marzo; Libro V, capítulo 6, «La batalla de los Campos del Pelennor», que sitúa la batalla en la mañana de esa fecha.",
        note: "El pasaje narrativo confirma el día 15 de marzo en la nomenclatura traducida; 15 Rethe conserva esa fecha interna. La equivalencia gregoriana depende del modelo seleccionado.",
        spoilers: true,
        dateEvidence: "explicit",
    },
    {
        id: "elessar-coronation",
        title: "Coronación de Elessar",
        description: "La cronología del Apéndice B fecha la coronación de Elessar el 1 de mayo de T. E. 3019, es decir, el 1 de Thrimidge del Cómputo de la Comarca.",
        internalDate: "1 de Thrimidge de 1419, Cómputo de la Comarca",
        year: "T. E. 3019 · C. C. 1419",
        calendar: "shire",
        month: 4,
        day: 1,
        source: "Apéndice B, T. E. 3019, 1 de mayo; Libro VI, capítulo 5, «El Senescal y el Rey», que narra la coronación tras la Víspera de Mayo.",
        note: "La fecha interna procede de la cronología del Apéndice B; la escena narrativa aporta el contexto de la Víspera de Mayo. La fecha gregoriana mostrada para otros años es una proyección moderna según el modelo seleccionado.",
        spoilers: true,
        dateEvidence: "explicit",
    },
    {
        id: "frodo-weathertop",
        title: "Frodo es herido en la Cima de los Vientos",
        description: "Los Nazgûl atacan el campamento bajo la Cima de los Vientos y Frodo recibe una herida.",
        internalDate: "6 de Winterfilth de 1418, Cómputo de la Comarca",
        year: "T. E. 3018 · C. C. 1418",
        calendar: "shire",
        month: 9,
        day: 6,
        source: "Apéndice B, T. E. 3018, 6 de octubre: ataque en la Cima de los Vientos; Libro I, capítulos 11–12.",
        note: "Algunas reconstrucciones modernas modelan además el momento del día; esa precisión no forma parte de la fecha gregoriana que se calcula aquí.",
        spoilers: true,
        dateEvidence: "explicit",
    },
    {
        id: "fellowship-leaves-rivendell",
        title: "La Compañía parte de Rivendel",
        description: "La Compañía del Anillo inicia el viaje hacia el sur desde Imladris.",
        internalDate: "25 de Foreyule de 1418, Cómputo de la Comarca",
        year: "T. E. 3018 · C. C. 1418",
        calendar: "shire",
        month: 11,
        day: 25,
        source: "Apéndice B, T. E. 3018, 25 de diciembre: partida de la Compañía desde Rivendel; Libro II, capítulo 3, «El Anillo va hacia el sur», que la sitúa a fines de diciembre.",
        note: "El capítulo narrativo consultado no da el día exacto; el 25 de Foreyule procede de la entrada cronológica del Apéndice B. La fecha gregoriana es una equivalencia según el modelo seleccionado.",
        spoilers: true,
        dateEvidence: "explicit",
    },
    {
        id: "grey-havens",
        title: "Partida de los Puertos Grises",
        description: "Frodo, Bilbo, Gandalf, Elrond y Galadriel parten hacia el Oeste.",
        internalDate: "29 de Halimath de 1421, Cómputo de la Comarca",
        year: "T. E. 3021 · C. C. 1421",
        calendar: "shire",
        month: 8,
        day: 29,
        source: "Apéndice B, T. E. 3021, 29 de septiembre: partida de los Puertos Grises; Libro VI, capítulo 9, «Los Puertos Grises», narra el viaje, aunque no da el número del día.",
        note: "El 29 de septiembre figura explícitamente en la cronología del Apéndice B; no se infiere de la narración, que no precisa el día. Corresponde al 29 de Halimath del Cómputo de la Comarca. La equivalencia gregoriana de la ficha depende del modelo seleccionado.",
        spoilers: true,
        dateEvidence: "explicit",
    },
];

/** Civil dates use the Gregorian calendar and are independent of legendarium options. */
export const civilEfemerides: CivilCommemoration[] = [
    {
        id: "tolkien-birthday",
        title: "Natalicio de J. R. R. Tolkien",
        description: "John Ronald Reuel Tolkien nació el 3 de enero de 1892. La fecha se recuerda cada año como parte de la vida del autor.",
        month: 0,
        day: 3,
        category: "tolkien-life",
        originYear: 1892,
        source: "Tolkien Estate, biografía de J. R. R. Tolkien.",
        sourceHref: "https://www.tolkienestate.com/life/biography/",
    },
    {
        id: "professor-toast",
        title: "El mundo brinda por el Profesor",
        description: "Cada 3 de enero a las 21:00 locales, quienes participan levantan una copa —con cualquier bebida— y dicen «¡El Profesor!» (The Professor!).",
        month: 0,
        day: 3,
        category: "community",
        originYear: PROFESSOR_TOAST_ORIGIN_YEAR,
        localTime: { hour: 21, minute: 0 },
        source: "Brindis internacional documentado desde 2003; la Tolkien Society convoca la tradición anual a las 21:00 locales. El anuncio de 2002 respalda esa convocatoria, pero no demuestra que no hubiera brindis anteriores.",
        sourceHref: "https://www.tolkiensociety.org/society/events/toast/",
        additionalSources: [
            {
                label: "Anuncio de la convocatoria internacional (2002)",
                href: "https://www.theonering.net/torwp/2002/11/29/26059-tolkiens-eleventy-one-birthday-party-2/",
            },
            {
                label: "Testimonio de la Tolkien Society sobre el brindis (2010)",
                href: "https://www.theonering.net/torwp/2010/01/02/34816-tolkien-birthday-toast-jan-3-2010/",
            },
        ],
    },
    {
        id: "tolkien-death",
        title: "En memoria de J. R. R. Tolkien",
        description: "Tolkien falleció en Bournemouth el 2 de septiembre de 1973, a los 81 años.",
        month: 8,
        day: 2,
        category: "tolkien-life",
        originYear: 1973,
        source: "Tolkien Estate, biografía de J. R. R. Tolkien.",
        sourceHref: "https://www.tolkienestate.com/life/biography/",
    },
    {
        id: "publication-children-of-hurin",
        title: "Primera publicación de Los hijos de Húrin",
        description: "La edición preparada por Christopher Tolkien presentó por primera vez como libro esta narración de los Días Antiguos.",
        month: 3,
        day: 17,
        category: "publication",
        originYear: 2007,
        source: "Tolkien Estate, cronología de publicaciones y acontecimientos, 1950–2018.",
        sourceHref: "https://www.tolkienestate.com/life/timeline-1950-2018/",
        additionalSources: [{ label: "Cronología bibliográfica de Forodrim", href: "https://forodrim.org/bibliography/tbchron.html" }],
    },
    {
        id: "publication-beren-and-luthien",
        title: "Primera publicación de Beren y Lúthien",
        description: "Christopher Tolkien reunió y comentó las distintas versiones del relato de Beren y Lúthien.",
        month: 5,
        day: 1,
        category: "publication",
        originYear: 2017,
        source: "Tolkien Estate, cronología de publicaciones y acontecimientos, 1950–2018.",
        sourceHref: "https://www.tolkienestate.com/life/timeline-1950-2018/",
        additionalSources: [{ label: "Cronología bibliográfica de Forodrim", href: "https://forodrim.org/bibliography/tbchron.html" }],
    },
    {
        id: "publication-fellowship",
        title: "Primera publicación de La Comunidad del Anillo",
        description: "Primer volumen de El Señor de los Anillos, novela que se publicó originalmente en tres volúmenes.",
        month: 6,
        day: 29,
        category: "publication",
        originYear: 1954,
        source: "Cronología bibliográfica de Forodrim y registro de primeras publicaciones de Digital Tolkien.",
        sourceHref: "https://forodrim.org/bibliography/tbchron.html",
        additionalSources: [{ label: "Primeras publicaciones de Digital Tolkien", href: "https://books.digitaltolkien.com/first-published/" }],
    },
    {
        id: "publication-fall-of-gondolin",
        title: "Primera publicación de La caída de Gondolin",
        description: "Christopher Tolkien presentó una selección de textos sobre la historia de Gondolin y sus distintas etapas de composición.",
        month: 7,
        day: 30,
        category: "publication",
        originYear: 2018,
        source: "Tolkien Estate, cronología de publicaciones y acontecimientos, 1950–2018.",
        sourceHref: "https://www.tolkienestate.com/life/timeline-1950-2018/",
        additionalSources: [{ label: "Cronología bibliográfica de Forodrim", href: "https://forodrim.org/bibliography/tbchron.html" }],
    },
    {
        id: "publication-silmarillion",
        title: "Primera publicación de El Silmarillion",
        description: "La edición póstuma, preparada por Christopher Tolkien, dio a conocer una narración del mundo antiguo de Arda.",
        month: 8,
        day: 15,
        category: "publication",
        originYear: 1977,
        source: "Cronología bibliográfica de Forodrim y registro de primeras publicaciones de Digital Tolkien.",
        sourceHref: "https://forodrim.org/bibliography/tbchron.html",
        additionalSources: [{ label: "Primeras publicaciones de Digital Tolkien", href: "https://books.digitaltolkien.com/first-published/" }],
    },
    {
        id: "publication-hobbit",
        title: "Primera publicación de El Hobbit",
        description: "La primera obra publicada sobre la Tierra Media presentó a Bilbo Bolsón y el viaje que cambiaría su vida.",
        month: 8,
        day: 21,
        category: "publication",
        originYear: 1937,
        source: "Tolkien Estate, ensayo de John D. Rateliff sobre El Hobbit, y cronología bibliográfica de Forodrim.",
        sourceHref: "https://www.tolkienestate.com/es/escribir/john-d-rateliff-el-hobbit/",
        additionalSources: [{ label: "Cronología bibliográfica de Forodrim", href: "https://forodrim.org/bibliography/tbchron.html" }],
    },
    {
        id: "publication-unfinished-tales",
        title: "Primera publicación de Cuentos inconclusos",
        description: "Christopher Tolkien editó relatos, ensayos y materiales que amplían la historia de la Tierra Media y Númenor.",
        month: 9,
        day: 2,
        category: "publication",
        originYear: 1980,
        source: "Cronología bibliográfica de Forodrim y registro de primeras publicaciones de Digital Tolkien.",
        sourceHref: "https://forodrim.org/bibliography/tbchron.html",
        additionalSources: [{ label: "Primeras publicaciones de Digital Tolkien", href: "https://books.digitaltolkien.com/first-published/" }],
    },
    {
        id: "publication-return-of-the-king",
        title: "Primera publicación de El retorno del Rey",
        description: "Tercer volumen de El Señor de los Anillos, novela publicada originalmente en tres volúmenes.",
        month: 9,
        day: 20,
        category: "publication",
        originYear: 1955,
        source: "Cronología bibliográfica de Forodrim y registro de primeras publicaciones de Digital Tolkien.",
        sourceHref: "https://forodrim.org/bibliography/tbchron.html",
        additionalSources: [{ label: "Primeras publicaciones de Digital Tolkien", href: "https://books.digitaltolkien.com/first-published/" }],
    },
    {
        id: "publication-two-towers",
        title: "Primera publicación de Las dos torres",
        description: "Segundo volumen de El Señor de los Anillos, novela publicada originalmente en tres volúmenes.",
        month: 10,
        day: 11,
        category: "publication",
        originYear: 1954,
        source: "Cronología bibliográfica de Forodrim y registro de primeras publicaciones de Digital Tolkien.",
        sourceHref: "https://forodrim.org/bibliography/tbchron.html",
        additionalSources: [{ label: "Primeras publicaciones de Digital Tolkien", href: "https://books.digitaltolkien.com/first-published/" }],
    },
    {
        id: "tolkien-reading-day",
        title: "Tolkien Reading Day",
        description: "Conmemoración de la comunidad que invita a leer la obra de Tolkien.",
        month: 2,
        day: 25,
        category: "community",
        originYear: 2003,
        source: "Tolkien Society: organiza la jornada de lectura cada 25 de marzo desde 2003. No se deriva de convertir el 25 de Rethe.",
        sourceHref: "https://www.tolkiensociety.org/society/events/reading-day/",
    },
    {
        id: "hobbit-day",
        title: "Día del Hobbit",
        description: "Conmemoración de la comunidad asociada con los cumpleaños de Bilbo y Frodo.",
        month: 8,
        day: 22,
        category: "community",
        originYear: 1978,
        source: "American Tolkien Society: conmemoración de la comunidad el 22 de septiembre, asociada con los cumpleaños de Bilbo y Frodo.",
        sourceHref: "https://americantolkiensociety.org/hobbit_day_and_tolkien_week",
    },
];

/** Compatibility name for existing components; the array now contains all civil categories. */
export const communityCommemorations = civilEfemerides;

export function yearsElapsedForCivilEvent(event: CivilCommemoration, civilYear: number): number | undefined {
    if (event.originYear === undefined || civilYear < event.originYear) return undefined;
    return civilYear - event.originYear;
}

function civilOccurrencesForYear(year: number): CommemorationOccurrence[] {
    return civilEfemerides.flatMap((event) => {
        if (event.originYear !== undefined && year < event.originYear) return [];
        const date = fullYearDate(year, event.month, event.day);
        if (!Number.isFinite(date.getTime()) || date.getMonth() !== event.month || date.getDate() !== event.day) return [];
        return [{ kind: "community" as const, event, date, yearsElapsed: yearsElapsedForCivilEvent(event, year) }];
    });
}

function sameCivilDate(left: Date, right: Date): boolean {
    return left.getFullYear() === right.getFullYear()
        && left.getMonth() === right.getMonth()
        && left.getDate() === right.getDate();
}

/**
 * Finds Tolkien/legacy observances on a device-local civil date and the next
 * eligible Gregorian date. Each event is advanced independently so years
 * before its documented origin do not require an unbounded year-by-year scan.
 */
export function dailyCivilCommemorationsForDate(date: Date): {
    onDate: CommemorationOccurrence[];
    next: CommemorationOccurrence[];
} {
    const year = date.getFullYear();
    const onDate = civilOccurrencesForYear(year).filter((occurrence) => sameCivilDate(occurrence.date, date));
    const nextCandidates = civilEfemerides.flatMap((event) => {
        let occurrenceYear = Math.max(year, event.originYear ?? year);
        let occurrenceDate = fullYearDate(occurrenceYear, event.month, event.day);
        if (occurrenceDate.getMonth() !== event.month || occurrenceDate.getDate() !== event.day) return [];

        if (occurrenceDate.getTime() <= date.getTime()) {
            occurrenceYear = Math.max(occurrenceYear + 1, event.originYear ?? occurrenceYear + 1);
            occurrenceDate = fullYearDate(occurrenceYear, event.month, event.day);
        }
        if (!Number.isFinite(occurrenceDate.getTime()) || occurrenceDate.getMonth() !== event.month || occurrenceDate.getDate() !== event.day) return [];
        return [{ kind: "community" as const, event, date: occurrenceDate, yearsElapsed: yearsElapsedForCivilEvent(event, occurrenceYear) }];
    }).filter((occurrence) => occurrence.date.getTime() > date.getTime());

    if (nextCandidates.length === 0) return { onDate, next: [] };
    const earliestDate = nextCandidates.reduce((earliest, occurrence) => Math.min(earliest, occurrence.date.getTime()), Number.POSITIVE_INFINITY);
    const next = nextCandidates
        .filter((occurrence) => occurrence.date.getTime() === earliestDate)
        .sort((left, right) => left.event.title.localeCompare(right.event.title, "es"));
    return { onDate, next };
}

function dayInCivilYear(
    year: number,
    system: System,
    month: number,
    day: number | string,
    options: Options
): CalendarDate[] {
    const starts = [fullYearDate(year, 0, 1), fullYearDate(year, 11, 31)];
    const candidates = new Map<string, CalendarDate>();
    starts.forEach((start) => {
        getCalendar(start, system, options).dates.forEach((entry) => {
            const civil = entry.gregorian;
            if (civil.getFullYear() === year && entry.month === month && entry.day === day) {
                const key = `${civil.getFullYear()}-${civil.getMonth()}-${civil.getDate()}`;
                candidates.set(key, entry);
            }
        });
    });
    return [...candidates.values()].sort((a, b) => a.gregorian.getTime() - b.gregorian.getTime());
}

export function occurrencesForCivilYear(year: number, options: Options, names: Names): EfemerideOccurrence[] {
    const stories: StoryOccurrence[] = storyEfemerides.flatMap((event) =>
        dayInCivilYear(year, event.calendar, event.month, event.day, options).map((entry) => ({
            kind: "story" as const,
            event,
            date: entry.gregorian,
            calendarLabel: dayLabel(entry, event.calendar, names),
        }))
    );
    const community = civilOccurrencesForYear(year);
    return [...stories, ...community].sort((a, b) => a.date.getTime() - b.date.getTime());
}

export function dailyStoryForDate(date: Date, options: Options, names: Names): {
    onDate: StoryOccurrence[];
    next: StoryOccurrence | undefined;
} {
    const year = date.getFullYear();
    const dateKey = (value: Date) => `${value.getFullYear()}-${value.getMonth()}-${value.getDate()}`;
    const thisYear = occurrencesForCivilYear(year, options, names)
        .filter((item): item is StoryOccurrence => item.kind === "story");
    const onDate = thisYear.filter((item) => dateKey(item.date) === dateKey(date));
    const nextYear = occurrencesForCivilYear(year + 1, options, names)
        .filter((item): item is StoryOccurrence => item.kind === "story");
    const next = [...thisYear, ...nextYear]
        .filter((item) => item.date.getTime() > date.getTime())
        .sort((a, b) => a.date.getTime() - b.date.getTime())[0];
    return { onDate, next };
}

export function civilYearForDate(date: Date): number {
    return date.getFullYear();
}

export function civilDateLabel(date: Date): string {
    return civilDate(date);
}

export function systemShortName(system: System): string {
    return systems.find((entry) => entry.id === system)?.short || system;
}
