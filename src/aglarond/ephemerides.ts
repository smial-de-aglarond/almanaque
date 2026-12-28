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
    source: string;
    sourceHref: string;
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
}

export type EfemerideOccurrence = StoryOccurrence | CommemorationOccurrence;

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
        note: "El capítulo confirma el cumpleaños compartido el 22 de septiembre en la nomenclatura traducida. El año es el de nacimiento en la cronología interna; la proyección civil anual depende del modelo.",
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
        note: "El capítulo confirma que Frodo comparte el cumpleaños de Bilbo, el 22 de septiembre en la nomenclatura traducida. El Día del Hobbit se presenta por separado como conmemoración civil moderna.",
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
        note: "El Apéndice B fecha aquí un encuentro histórico. La correspondencia entre Yestarë y el 6 de Astron es aproximada; el Yestarë de cada año se calcula con el anclaje y las reglas de Rivendel, no queda fijado universalmente a esta fecha. La proyección civil del encuentro cambia según el modelo.",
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
        note: "Algunas reconstrucciones modernas modelan además el momento del día; esa precisión no forma parte de la fecha civil aquí mostrada.",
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
        note: "El capítulo narrativo consultado no da el día exacto; el 25 de Foreyule procede de la entrada cronológica del Apéndice B. La fecha civil es una equivalencia según el modelo seleccionado.",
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
        note: "El 29 de septiembre figura explícitamente en la cronología del Apéndice B; no se infiere de la narración, que no precisa el día. Corresponde al 29 de Halimath del Cómputo de la Comarca. La proyección civil de la ficha depende del modelo seleccionado.",
        spoilers: true,
        dateEvidence: "explicit",
    },
];

export const communityCommemorations: CivilCommemoration[] = [
    {
        id: "tolkien-reading-day",
        title: "Tolkien Reading Day",
        description: "Conmemoración civil moderna que invita a leer la obra de Tolkien.",
        month: 2,
        day: 25,
        source: "Tolkien Society: organiza la jornada de lectura cada 25 de marzo desde 2003. No se deriva de convertir el 25 de Rethe.",
        sourceHref: "https://www.tolkiensociety.org/society/events/reading-day/",
    },
    {
        id: "hobbit-day",
        title: "Día del Hobbit",
        description: "Conmemoración civil moderna asociada con los cumpleaños de Bilbo y Frodo.",
        month: 8,
        day: 22,
        source: "American Tolkien Society: conmemoración civil el 22 de septiembre, asociada con los cumpleaños de Bilbo y Frodo.",
        sourceHref: "https://americantolkiensociety.org/hobbit_day_and_tolkien_week",
    },
];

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
    const community: CommemorationOccurrence[] = communityCommemorations.flatMap((event) => {
        const date = fullYearDate(year, event.month, event.day);
        return Number.isFinite(date.getTime())
            ? [{ kind: "community" as const, event, date }]
            : [];
    });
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
