/**
 * Copyright (C) Paul Sarando
 * Distributed under the Eclipse Public License (http://www.eclipse.org/legal/epl-v10.html).
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react";

import { Calendar, datesMatch, getNextDate, getPrevDate } from "../../Utils";
import "../../ui/tolkien-calendars.css";

import ShireCalendar from "./ShireCalendar";
import RivendellCalendar from "./RivendellCalendar";
import GondorCalendar from "./GondorCalendars";
import {
    SyncAges,
    SecondAgeSyncScheme,
    DatesOfInterest,
    adjustDateForCurrentEvent,
    findEventIndex,
    findPreviousEventIndex,
} from "./DatesOfInterest";
import ShireDatePicker from "./ShireDatePicker";
import StartReckoningDatePicker from "./StartReckoningDatePicker";
import { CalendarIcon, CalendarPanel } from "../../aglarond/CalendarPresentation";
import { Options, System, systems, civilDate } from "../../aglarond/calendar";
import { RivendellRulesEnum } from "../../RivendellReckoning";

import { CalendarCellStyle, DatePicker } from "../Common";
import "../examples.css";

const ta3019_4_6_EventIndex = DatesOfInterest.findIndex(
    ({ year, month, day }) => 3019 + 3441 === year && 3 === month && 6 === day
);

const blankEvent = <option key="blankEvent" value={-1}></option>;

enum DatePickerStyle {
    Gregorian = "gregorian-reckoning",
    Shire = "shire-reckoning",
}

enum TimeOfDay {
    BeforeSunrise,
    Daytime,
    AfterSunset,
}

interface SimulatedTolkienCalendarsProps {
    calendarRules?: number;
    selectedEvent?: number;
    date?: Date;
    timeOfDay?: 0 | 1 | 2;
    exactDate?: boolean;
    exactInternalDate?: string;
}

export const SimulatedTolkienCalendars = (
    props: SimulatedTolkienCalendarsProps
) => {
    const initialDate = props.date || new Date();

    const initialSelectedEvent =
        typeof props.selectedEvent === "number"
        && -1 <= props.selectedEvent
        && props.selectedEvent < DatesOfInterest.length
            ? props.selectedEvent
            : -1;

    const [calendarRules, setCalendarRules] = React.useState(
        props.calendarRules || props.calendarRules === 0
            ? props.calendarRules
            : 2 // Sync 2020-21 Moon phases with T.A. 3018-19
    );

    const [customSyncScheme, setCustomSyncScheme] =
        React.useState<SecondAgeSyncScheme>();

    const startDates = SyncAges[calendarRules]?.startDates;

    const [rivendellStartDate, setRivendellStartDate] = React.useState(
        startDates?.rivendell
    );
    const [gondorStartDate, setGondorStartDate] = React.useState(
        startDates?.gondor
    );
    const [shireStartDate, setShireStartDate] = React.useState(
        startDates?.shire
    );

    const [selectedEvent, setSelectedEvent] = React.useState(() => {
        if (props.exactDate) return -1;
        if (initialSelectedEvent < 0) {
            return findEventIndex(
                initialDate,
                shireStartDate,
                rivendellStartDate
            );
        }

        return initialSelectedEvent;
    });

    const [currentDate, setCurrentDate] = React.useState(() => {
        if (initialSelectedEvent >= 0) {
            const adjustedDate = adjustDateForCurrentEvent(
                initialDate,
                initialSelectedEvent,
                shireStartDate,
                rivendellStartDate
            );
            if (!datesMatch(initialDate, adjustedDate)) {
                return adjustedDate;
            }
        }

        return initialDate;
    });

    const initialTimeOfDay = props.timeOfDay === 0 || props.timeOfDay === 2
        ? props.timeOfDay : TimeOfDay.Daytime;
    const [gondorDate, setGondorDate] = React.useState(
        initialTimeOfDay === TimeOfDay.BeforeSunrise ? getPrevDate(currentDate) : currentDate
    );
    const [rivendellDate, setRivendellDate] = React.useState(
        initialTimeOfDay === TimeOfDay.AfterSunset ? getNextDate(currentDate) : currentDate
    );

    const [datePickerView, setDatePickerView] = React.useState(
        DatePickerStyle.Gregorian
    );

    const [timeOfDay, setTimeOfDay] = React.useState(initialTimeOfDay);

    const updateTodayState = (currentDate: Date, nextTimeOfDay: TimeOfDay) => {
        let gondorDate = currentDate;
        let rivendellDate = currentDate;

        if (nextTimeOfDay === TimeOfDay.BeforeSunrise) {
            gondorDate = getPrevDate(currentDate);
        }

        if (nextTimeOfDay === TimeOfDay.AfterSunset) {
            rivendellDate = getNextDate(currentDate);
        }

        setGondorDate(gondorDate);
        setRivendellDate(rivendellDate);
        setCurrentDate(currentDate);
    };

    const onCalendarRulesChange = (
        event: React.ChangeEvent<HTMLSelectElement>
    ) => {
        const calendarRules = parseInt(event.target.value, 10);

        const startDates =
            calendarRules < SyncAges.length
                ? SyncAges[calendarRules].startDates
                : customSyncScheme?.startDates || SyncAges[0].startDates;

        const nextRivendellStartDate = startDates.rivendell;
        const nextGondorStartDate = startDates.gondor;
        const nextShireStartDate = startDates.shire;

        let adjustedDate = currentDate;
        let nextSelectedEvent = selectedEvent;
        if (nextSelectedEvent === -1 && calendarRules === 0) {
            nextSelectedEvent = ta3019_4_6_EventIndex;
        }

        if (nextSelectedEvent >= 0) {
            adjustedDate = adjustDateForCurrentEvent(
                currentDate,
                nextSelectedEvent,
                nextShireStartDate,
                nextRivendellStartDate
            );
            if (currentDate !== adjustedDate) {
                updateTodayState(adjustedDate, timeOfDay);
            }
        } else {
            nextSelectedEvent = findEventIndex(
                currentDate,
                nextShireStartDate,
                nextRivendellStartDate
            );
        }

        if (selectedEvent !== nextSelectedEvent) {
            setSelectedEvent(nextSelectedEvent);
            setTimeOfDay(TimeOfDay.Daytime);
            updateTodayState(adjustedDate, TimeOfDay.Daytime);
        }

        setCalendarRules(calendarRules);
        setRivendellStartDate(nextRivendellStartDate);
        setGondorStartDate(nextGondorStartDate);
        setShireStartDate(nextShireStartDate);
    };

    const onDatesOfInterestChange = (
        event: React.ChangeEvent<HTMLSelectElement>
    ) => {
        const selectedEvent = parseInt(event.target.value, 10);

        const adjustedDate = adjustDateForCurrentEvent(
            currentDate,
            selectedEvent,
            shireStartDate,
            rivendellStartDate
        );
        if (currentDate !== adjustedDate) {
            setTimeOfDay(TimeOfDay.Daytime);
            updateTodayState(adjustedDate, TimeOfDay.Daytime);
        }

        setSelectedEvent(selectedEvent);
    };

    const onDateChanged = (currentDate: Date) => {
        setTimeOfDay(TimeOfDay.Daytime);
        updateTodayState(currentDate, TimeOfDay.Daytime);
        setSelectedEvent(
            findEventIndex(currentDate, shireStartDate, rivendellStartDate)
        );
    };

    const onTimeOfDayChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
        const nextTimeOfDay = parseInt(event.target.value) as TimeOfDay;

        updateTodayState(currentDate, nextTimeOfDay);
        setTimeOfDay(nextTimeOfDay);
    };

    const onShireStartDateChange = (shireStartDate: Date) => {
        setCalendarRules(SyncAges.length);

        const adjustedDate = adjustDateForCurrentEvent(
            currentDate,
            selectedEvent,
            shireStartDate,
            rivendellStartDate
        );
        if (currentDate !== adjustedDate) {
            updateTodayState(adjustedDate, timeOfDay);
        }

        const gondorStartDate = new Date(shireStartDate);
        setGondorStartDate(gondorStartDate);
        setShireStartDate(shireStartDate);

        setCustomSyncScheme({
            label: "Custom Reckoning",
            startDates: {
                rivendell: rivendellStartDate,
                gondor: gondorStartDate,
                shire: shireStartDate,
            },
        });
    };

    const onGondorStartDateChange = (gondorStartDate: Date) => {
        const shireStartDate = new Date(gondorStartDate);

        setCalendarRules(SyncAges.length);

        const adjustedDate = adjustDateForCurrentEvent(
            currentDate,
            selectedEvent,
            shireStartDate,
            rivendellStartDate
        );
        if (currentDate !== adjustedDate) {
            updateTodayState(adjustedDate, timeOfDay);
        }

        setGondorStartDate(gondorStartDate);
        setShireStartDate(shireStartDate);

        setCustomSyncScheme({
            label: "Custom Reckoning",
            startDates: {
                rivendell: rivendellStartDate,
                gondor: gondorStartDate,
                shire: shireStartDate,
            },
        });
    };

    const onRivendellStartDateChange = (rivendellStartDate: Date) => {
        setCalendarRules(SyncAges.length);

        const adjustedDate = adjustDateForCurrentEvent(
            currentDate,
            selectedEvent,
            shireStartDate,
            rivendellStartDate
        );
        if (currentDate !== adjustedDate) {
            updateTodayState(adjustedDate, timeOfDay);
        }

        setRivendellStartDate(rivendellStartDate);

        setCustomSyncScheme({
            label: "Custom Reckoning",
            startDates: {
                rivendell: rivendellStartDate,
                gondor: gondorStartDate,
                shire: shireStartDate,
            },
        });
    };

    const eventOpts = DatesOfInterest.map((event, i) => (
        <option key={i} value={i}>
            {event.label
                ? `${shortEventDate(event.displayDate)} · ${shortEventLabel(spanishEventLabel(event.label, i))}`
                : event.label}
        </option>
    ));

    if (selectedEvent === -1) {
        const previousEvent = findPreviousEventIndex(
            currentDate,
            shireStartDate,
            rivendellStartDate
        );

        if (previousEvent >= 0) {
            eventOpts.splice(previousEvent, 0, blankEvent);
        } else {
            eventOpts.unshift(blankEvent);
        }
    }

    const syncSchemes = [...SyncAges];
    if (customSyncScheme) {
        syncSchemes.push(customSyncScheme);
    }
    const syncOptions = syncSchemes.map(function (sync, i) {
        return (
            <option key={i} value={i}>
        {i === SyncAges.length ? "Personalizada" : [
            "Años de la Segunda Edad",
            "Luna 2025–26 · sur",
            "Luna 2020–21",
            "Luna 2017–18",
            "Luna 1941–42",
            "Años del Sol",
            "Modelo de Beda",
            "Modelo de James Strom",
            "Modelo de Joe Bartram",
            "Modelo de Paul Sarando",
        ][i] || sync.label}
            </option>
        );
    });

    const historicalOptions: Options = {
        shireSync: -1,
        rivendellSync: -1,
        shireEpoch: shireStartDate,
        rivendellEpoch: rivendellStartDate,
        traditional: true,
        rivendellRules: RivendellRulesEnum.TRADITIONAL,
    };
    const modelDescription = [
        "Alinea la numeración gregoriana con los años de la Segunda Edad. Es una escala de comparación, no una fecha de inicio establecida por Tolkien.",
        "Relaciona las fases lunares observables de 2025–26, desde el hemisferio sur, con los sucesos de la Guerra del Anillo. Es una reconstrucción moderna.",
        "Usa las fases lunares de 2020–21 como apoyo para releer los sucesos de 3018–19. La cronología interna permanece; cambia la equivalencia gregoriana propuesta.",
        "Usa las fases lunares de 2017–18 para acompañar la cronología de la Guerra del Anillo. La cercanía de ciclos lunares no fija una fecha canónica.",
        "Relaciona el relato con las fases lunares de 1941–42, época vinculada con la composición de la obra. No significa que los hechos ocurrieran entonces.",
        "Alinea los Años del Sol con años gregorianos para comparar duraciones. El origen elegido es parte del modelo.",
        "Aplica la propuesta de Beda como posible punto de alineación para la Cuarta Edad.",
        "Aplica la propuesta de James Strom, basada en una reconstrucción astronómica moderna.",
        "Aplica la alineación propuesta por Joe Bartram para relacionar años de la Comarca y años gregorianos.",
        "Aplica la hipótesis de Paul Sarando basada en Stellarium y su lectura de The Nature of Middle-earth. Es un modelo moderno, no una fecha fijada por Tolkien.",
    ][calendarRules] || "Las fechas de origen se eligieron manualmente. Las correspondencias resultantes dependen de esos puntos de partida.";
    const modelNameEs = [
        "Años gregorianos con años de la Segunda Edad",
        "Fases lunares 2025–26 (hemisferio sur) y T. E. 3018–19",
        "Fases lunares 2020–21 y T. E. 3018–19",
        "Fases lunares 2017–18 y T. E. 3018–19",
        "Fases lunares 1941–42 y T. E. 3018–19",
        "Años gregorianos con los Años del Sol",
        "Cuarta Edad según el cómputo de Beda",
        "Cuarta Edad según la propuesta de James Strom",
        "Cómputo de la Comarca según Joe Bartram",
        "Cuarta Edad según el modelo Stellarium de Paul Sarando y NoME",
    ][calendarRules] || "Sincronización personalizada";
    function internalDisplayDate(raw: string) {
        const months: Record<string, string> = { Afteryule: "enero", Solmath: "febrero", Rethe: "marzo", Astron: "abril", Thrimidge: "mayo", Forelithe: "junio", Afterlithe: "julio", Wedmath: "agosto", Halimath: "septiembre", Winterfilth: "octubre", Blotmath: "noviembre", Foreyule: "diciembre" };
        const shireDate = raw.match(/^III (\d+) (Afteryule|Solmath|Rethe|Astron|Thrimidge|Forelithe|Afterlithe|Wedmath|Halimath|Winterfilth|Blotmath|Foreyule) (\d+)$/);
        if (shireDate) return `T. E. ${shireDate[1]}, ${shireDate[3]} de ${months[shireDate[2]]}`;
        return raw.replace(/^III /, "T. E. ").replace(/^II /, "S. E. ").replace(/\b(Afteryule|Solmath|Rethe|Astron|Thrimidge|Forelithe|Afterlithe|Wedmath|Halimath|Winterfilth|Blotmath|Foreyule)\b/g, (month) => months[month]).replace(/\bMid-year's Day\b/, "Día de Año Medio").replace(/\bAutumn\b/, "otoño").replace(/\bSpring\b/, "primavera");
    }

    const calendarCards = ([
        ["shire", currentDate],
        ["rivendell", rivendellDate],
        ["kings", gondorDate],
        ["stewards", gondorDate],
        ["new", gondorDate],
    ] as const).map(([system, selected]) => ({ system, selected }));
    const historicalYearLabel = (calendar: Calendar, system: System) => {
        const absoluteYear = calendar.year;
        if (system === "rivendell") {
            const yen = Math.ceil(absoluteYear / 144);
            const loa = absoluteYear > 0 ? ((absoluteYear - 1) % 144) + 1 : absoluteYear % 144;
            return `AÑO ${absoluteYear} · YÉN ${yen}, LOA ${loa}`;
        }
        const era = absoluteYear > 3441
            ? absoluteYear - 3441 > 3020
                ? `C. E. ${absoluteYear - 3441 - 3020}`
                : `T. E. ${absoluteYear - 3441}`
            : `S. E. ${absoluteYear}`;
        if (system === "shire" && absoluteYear > 3441 + 1600) {
            return `AÑO ${absoluteYear - 3441 - 1600} DE LA COMARCA · ${era}`;
        }
        return `AÑO ${era}${system === "shire" ? " · antes del Cómputo de la Comarca" : ""}`;
    };
    const internalDate = DatesOfInterest[selectedEvent]?.displayDate || props.exactInternalDate || "Fecha seleccionada";
    const isComarcaThirtySolmath = /^III \d+ Solmath 30$/.test(internalDate);

    return (
        <section className="historical-workbench" aria-label="Sincronización histórica de calendarios">
            <header className="historical-workbench-heading">
                <div><span className="eyebrow">EL TALLER · CRONOLOGÍA</span><h1>Sincronización histórica</h1><p>Explora cómo una fecha de la cronología se refleja en cada calendario. Las equivalencias gregorianas dependen del modelo elegido.</p></div>
            </header>
            <div className="historical-controls">
                <label>Modelo de sincronización<select value={calendarRules} onChange={onCalendarRulesChange}>{syncOptions}</select></label>
                <label>Acontecimiento de la cronología<select value={selectedEvent} onChange={onDatesOfInterestChange}>{eventOpts}</select></label>
                <label>Consultar una fecha<select value={datePickerView} onChange={(event) => setDatePickerView(event.target.value as DatePickerStyle)}><option value={DatePickerStyle.Gregorian}>Fecha gregoriana</option><option value={DatePickerStyle.Shire}>Fecha de la Comarca</option></select>
                    {datePickerView === DatePickerStyle.Gregorian && <DatePicker date={currentDate} onDateChanged={onDateChanged} todayEnabled={!!calendarRules} label="" className="simulated-gregorian-date-picker"/>}
                    {datePickerView === DatePickerStyle.Shire && <ShireDatePicker today={currentDate} shireStartDate={shireStartDate} onDateChanged={onDateChanged} todayEnabled={!!calendarRules}/>}
                </label>
                <label>Momento del día<select value={timeOfDay} onChange={onTimeOfDayChange}><option value={TimeOfDay.BeforeSunrise}>Antes del amanecer</option><option value={TimeOfDay.Daytime}>Durante el día</option><option value={TimeOfDay.AfterSunset}>Después del ocaso</option></select></label>
            </div>
            <aside className="historical-context">
                <div><span className="eyebrow">MODELO ACTIVO</span><h2>{modelNameEs}</h2><p>{modelDescription}</p></div>
                <div className="historical-context-dates">
                    <p><strong>Fecha interna:</strong> {internalDisplayDate(internalDate)}{DatesOfInterest[selectedEvent]?.label ? ` · ${spanishEventLabel(DatesOfInterest[selectedEvent].label!, selectedEvent)}` : ""}</p>
                    {isComarcaThirtySolmath && <small className="historical-notation-note">En el Cómputo de la Comarca, «30 de febrero» es el día 30 de Solmath, su segundo mes; no es una fecha gregoriana.</small>}
                    <p><strong>Equivalencia gregoriana del modelo:</strong> {civilDate(currentDate)}</p>
                    <small>La fecha interna de Tolkien y su correspondencia gregoriana hipotética son datos distintos. Cambiar el modelo no cambia por sí solo el acontecimiento narrado.</small>
                </div>
            </aside>
            <details className="historical-advanced"><summary>Ajustes avanzados de los orígenes</summary>
                <div className="historical-advanced-grid">
                    <div className="historical-epoch-control"><h3>Inicio del año de la Comarca y Gondor</h3><StartReckoningDatePicker startDate={shireStartDate} onCalendarStartChange={onShireStartDateChange}/></div>
                    <div className="historical-epoch-control"><h3>Inicio del año de Rivendel</h3><StartReckoningDatePicker startDate={rivendellStartDate} onCalendarStartChange={onRivendellStartDateChange}/></div>
                    <p>Los calendarios conservan las reglas tradicionales del motor. Al editar un origen, el resultado pasa a ser una sincronización personalizada.</p>
                </div>
            </details>
            <div className="historical-calendars">
                {calendarCards.map(({ system, selected }) => <article className="historical-calendar-card" key={system}>
                    <div className="historical-card-title"><CalendarIcon system={system}/><div><h2>{systems.find((item) => item.id === system)?.name}</h2><p>Correspondencia: {civilDate(selected)}</p></div></div>
                    <CalendarPanel system={system} focus={selected} date={selected} options={historicalOptions} names="es" onFocus={onDateChanged} onSelect={onDateChanged} yearLabel={historicalYearLabel} compact/>
                </article>)}
            </div>
        </section>
    );
};

const eventTranslations: Record<string, string> = {
    "Red Book of Westmarch copied in Gondor.": "Copia del Libro Rojo de la Frontera del Oeste en Gondor.",
    "Arwen Undómiel laid herself to rest upon Cerin Amroth.": "Arwen Undómiel descansa en Cerin Amroth.",
    "Passing of King Elessar.": "Muerte del rey Elessar.",
    "Passing of King Éomer.": "Muerte del rey Éomer.",
    "Samwise departs Bag End, then leaves Middle-earth, last of the Ring-bearers.": "Sam parte de Bolsón Cerrado y deja la Tierra Media, último de los Portadores del Anillo.",
    "Frodo and Bilbo depart over Sea with the Three Keepers. End of Third Age.": "Frodo y Bilbo parten al otro lado del Mar con los Tres Guardianes. Fin de la Tercera Edad.",
    "Bilbo's 130th birthday.": "Cumpleaños 130 de Bilbo.",
    "The mallorn tree planted by Samwise first flowers in the Party Field.": "Florece por primera vez el mallorn que Sam plantó en el Campo de la Fiesta.",
    "Battle of Bywater. Passing of Saruman. End of the War of the Ring.": "Batalla de Delagua. Muerte de Saruman. Fin de la Guerra del Anillo.",
    "Funeral of King Théoden.": "Funeral del rey Théoden.",
    "Wedding of Elessar and Arwen.": "Boda de Elessar y Arwen.",
    "Crowning of King Elessar.": "Coronación del rey Elessar.",
    "The Ring-bearers are honoured on the Field of Cormallen.": "Homenaje a los Portadores del Anillo en el Campo de Cormallen.",
    "Elves' New Year's Day. Meeting of Celeborn and Thranduil in Mirkwood.": "Año Nuevo élfico. Encuentro de Celeborn y Thranduil en el Bosque Negro.",
    "Destruction of the One Ring. Passing of Sauron.": "Destrucción del Anillo Único. Caída de Sauron.",
    "Battle of Dale.": "Batalla de Valle.",
    "Battle of the Pelennor.": "Batalla de los Campos del Pelennor.",
    "Frodo is poisoned by Shelob. Aragorn captures the fleet at Pelargir.": "Ella-Laraña envenena a Frodo. Aragorn captura la flota en Pelargir.",
    "The Dawnless Day. The Muster of Rohan.": "El Día sin Alba. La reunión de las huestes de Rohan.",
    "Aragorn takes the 'Paths of the Dead'.": "Aragorn recorre los Senderos de los Muertos.",
    "Faramir takes Frodo and Sam to Henneth Annûn.": "Faramir lleva a Frodo y Sam a Henneth Annûn.",
    "Parley with Saruman in Orthanc. Frodo hides in sight of the Morannon.": "Parlamento con Saruman en Orthanc. Frodo se oculta ante el Morannon.",
    "Théoden retreats to Helm's Deep. Battle of the Hornburg.": "Théoden se refugia en el Abismo de Helm. Batalla del Abismo de Helm.",
    "Gandalf comes to Edoras and heals Théoden. The Ents march on Isengard.": "Gandalf llega a Edoras y libera a Théoden del maleficio. Los ents marchan sobre Isengard.",
    "Frodo begins passage of Dead Marshes. Aragorn meets Gandalf the White.": "Frodo entra en las Ciénagas de los Muertos. Aragorn encuentra a Gandalf el Blanco.",
    "Entmoot begins. Éomer meets Aragorn.": "Comienza la Asamblea de los ents. Éomer se encuentra con Aragorn.",
    "Merry and Pippin meet Treebeard.": "Merry y Pippin encuentran a Bárbol.",
    "Breaking of the Fellowship of the Ring. Death of Boromir.": "Ruptura de la Comunidad del Anillo. Muerte de Boromir.",
    "Farewell to Lórien.": "Despedida de Lórien.",
    "Frodo is shown The Mirror of Galadriel.": "Galadriel muestra a Frodo su espejo.",
    "The Fellowship of the Ring comes to Caras Galadhon.": "La Comunidad del Anillo llega a Caras Galadhon.",
    "The Bridge of Khazad-Dûm, and fall of Gandalf.": "El puente de Khazad-dûm y la caída de Gandalf.",
    "The Fellowship of the Ring leaves Rivendell.": "La Comunidad del Anillo parte de Rivendel.",
    "Council of Elrond.": "Concilio de Elrond.",
    "The hobbits stay at the Prancing Pony.": "Los hobbits se alojan en El Póney Pisador.",
    "The Old Forest. Frodo comes to Tom Bombadil.": "El Bosque Viejo. Frodo llega a casa de Tom Bombadil.",
    "Frodo leaves Bag End. A Black Rider comes to Hobbiton at nightfall.": "Frodo deja Bolsón Cerrado. Un Jinete Negro llega a Hobbiton al anochecer.",
    "Sauron attacks Osgiliath. Start of the War of the Ring.": "Sauron ataca Osgiliath. Comienza la Guerra del Anillo.",
    "Gandalf reaches Hobbiton.": "Gandalf llega a Hobbiton.",
    "Bilbo's 111th birthday.": "Cumpleaños 111 de Bilbo.",
};
/** Rótulos adicionales por posición en DatesOfInterest; solo presentación. */
const additionalEventTranslations: Record<number, string> = {
    28: "Primera batalla de los Vados del Isen; muere Théodred, hijo de Théoden.",
    31: "Gandalf derrota al balrog.",
    34: "La Comunidad llega al anochecer a la Puerta Oeste de Moria.",
    37: "Atacan el campamento bajo la Cima de los Vientos; el Rey Brujo hiere a Frodo.",
    39: "Un tumulario captura a los hobbits.",
    42: "Gwaihir rescata a Gandalf de la cima de Orthanc.",
    43: "Saruman encierra a Gandalf en Orthanc.",
    44: "Gandalf se encuentra con Radagast.",
    48: "Nace Éowyn, hermana de Éomer.",
    49: "Muere Balin, señor de Moria; poco después desaparece la colonia enana.",
    50: "Nace Éomer, hijo de Éomund, en Rohan.",
    51: "Nace Peregrin Tuk.",
    52: "Denethor II se convierte en Senescal de Gondor.",
    53: "Nace Faramir, hijo de Denethor.",
    54: "Nace Meriadoc Brandigamo.",
    55: "Nace Samsagaz Gamyi.",
    56: "Nace Boromir, hijo de Denethor.",
    57: "Nace Frodo Bolsón.",
    58: "Aragorn se encuentra con Gandalf.",
    59: "El Monte del Destino, Orodruin, vuelve a entrar en erupción.",
    60: "Última reunión del Concilio Blanco.",
    61: "Aragorn conoce a Arwen Undómiel; Sauron se manifiesta en Mordor ese año.",
    62: "Nace Théoden, hijo de Thengel y futuro rey de Rohan.",
    63: "Bilbo encuentra el Anillo Único, Bardo mata a Smaug y ocurre la Batalla de los Cinco Ejércitos.",
    64: "Nace Aragorn, hijo de Arathorn II.",
    65: "Nace Denethor II.",
    66: "Muere el Viejo Tuk, abuelo materno de Bilbo.",
    67: "Nace Bilbo Bolsón.",
    68: "Nace Gimli, hijo de Glóin.",
    69: "Se libra la batalla de Azanulbizar y muere Azog.",
    70: "Azog mata a Thrór en Moria; nace Gerontius, más tarde llamado el Viejo Tuk.",
    71: "Smaug llega a Erebor y destruye Valle.",
    72: "El Largo Invierno.",
    73: "Batalla de los Campos Verdes; Bandobras Tuk, el Bramador, inventa el golf según la tradición hobbit.",
    74: "Nace Thorin Escudo de Roble.",
    75: "Se establece la reforma de la Comarca en tiempos de Isengrim II.",
    76: "Isengrim II se convierte en el décimo Thain de la línea Tuk e inicia la excavación de los Grandes Smials.",
    77: "Tobold Corneta planta hierba para pipa en la Cuaderna del Sur.",
    78: "Baldor, hijo de Brego, desaparece tras la Puerta Prohibida de los Senderos de los Muertos.",
    79: "Brego, hijo de Eorl, termina el Castillo de Oro.",
    80: "El senescal Cirion entrega Calenardhon, después Rohan, a Eorl y los Rohirrim.",
    81: "Batalla del Campo de Celebrant.",
    82: "Sméagol mata a Déagol para quedarse con el Anillo Único; se forma el Concilio Blanco.",
    83: "Sauron regresa a Dol Guldur y termina la Paz Vigilante.",
    84: "El senescal Hador añade un día a los calendarios de las tierras occidentales.",
    85: "Comienza la Paz Vigilante.",
    86: "Primer año del Cómputo de los Senescales en Gondor.",
    87: "Último año del Cómputo de los Reyes en Gondor.",
    88: "Mardil se convierte en el primer Senescal Regente de Gondor.",
    89: "Cae Minas Ithil, conocida después como Minas Morgul.",
    90: "Año bisiesto milenario en Gondor, quizá también en la Comarca; los Nazgûl sitian Minas Ithil.",
    91: "Thráin I funda Erebor y se descubre la Piedra del Arca.",
    92: "Aparece un balrog en Moria y mata a Durin VI.",
    93: "El último rey, Arvedui, se ahoga en la bahía de Forochel; el Rey Brujo es derrotado en Fornost.",
    94: "Año de la Gran Peste, que llega a la Comarca en 1637.",
    95: "Marcho y Blanco colonizan la Comarca.",
    96: "El Rey Brujo de Angmar invade Arnor; muere Arvaleg I y se destruye la torre de Amon Sûl.",
    97: "Los Nazgûl reaparecen en la Tierra Media y el Rey Brujo funda Angmar.",
    98: "Año bisiesto milenario en Gondor; los Istari llegan a la Tierra Media por esa época.",
    99: "Nace Arwen Undómiel.",
    100: "Elrond se casa con Celebrían, hija de Celeborn.",
    101: "Batalla de los Campos Gladios; muere Isildur y el Anillo Único se pierde en el río.",
    102: "Sauron es derrotado; mueren Elendil y Gil-galad; termina la Segunda Edad.",
    103: "Muere Anárion.",
    104: "Se forma la Última Alianza.",
    105: "Elendil y sus hijos Isildur y Anárion fundan Arnor y Gondor, los Reinos en el Exilio.",
    106: "Cae Númenor y el mundo se vuelve redondo; Elendil y sus hijos escapan.",
    107: "Año bisiesto milenario en Númenor, cuando sus reyes ya usaban nombres adûnaicos.",
    108: "Año bisiesto milenario; crece el poder de Sauron y la sombra cae sobre Númenor.",
    109: "Eregion es destruida, se cierran las puertas de Moria y Elrond funda Rivendel.",
    110: "Se ocultan los Tres Anillos y comienza la Guerra de los Elfos y Sauron.",
    111: "Sauron forja el Anillo Único y termina Barad-dûr.",
    112: "Se completan los Tres Anillos en Eregion.",
    113: "Tar-Aldarion entrega el cetro de Númenor a su hija Tar-Ancalimë.",
    114: "Año bisiesto milenario en Númenor; Sauron empieza a construir Barad-dûr por esa época.",
    115: "Tar-Aldarion recibe el cetro de Númenor de su padre Tar-Meneldur.",
    116: "Matrimonio de Aldarion y Erendis.",
    117: "Los Noldor fundan Eregion.",
    118: "Sauron vuelve a manifestarse en la Tierra Media.",
    119: "Muere Elros Tar-Minyatur.",
    120: "Muchos enanos dejan sus antiguas ciudades de Ered Luin y emigran a Moria.",
    121: "Elros es coronado primer rey de Númenor.",
    122: "Se fundan los Puertos Grises y Lindon.",
    123: "Morgoth es arrojado al Vacío a través de la Puerta de la Noche; termina la Primera Edad.",
    124: "Eärendil mata a Ancalagon el Negro; Morgoth es derrotado y termina la Guerra de la Cólera.",
    125: "Comienza la Guerra de la Cólera.",
    126: "Eärendil navega a Valinor y lleva el mensaje de los Dos Linajes.",
    127: "Tercera matanza entre parientes en los Puertos del Sirion; Maglor se lleva a Elrond y Elros.",
    128: "Nacen Elrond y Elros.",
    129: "Tuor e Idril navegan hacia el Oeste en Eärrámë; Eärendil se casa con Elwing.",
    130: "Cae Gondolin.",
    131: "Cae Doriath durante la segunda matanza entre parientes.",
    132: "Nacen Eärendil en primavera y Elwing; posiblemente mueren Beren y Lúthien en otoño.",
    133: "Los enanos matan a Thingol en Menegroth; Melian regresa a Valinor, afligida.",
    134: "Túrin Turambar mata a Glaurung.",
    135: "Tuor llega a Gondolin.",
    136: "Cae Nargothrond y después llega el Invierno Cruel.",
    137: "Tuor se encuentra con Ulmo en Nevrast.",
    138: "Nace Tuor.",
    139: "Comienza la Nírnaeth Arnoediad, la Batalla de las Lágrimas Innumerables, que dura seis días.",
    140: "Beren y Lúthien llevan a cabo la búsqueda del Silmaril.",
    141: "Finrod muere a manos de un hombre lobo al salvar a Beren durante la búsqueda del Silmaril.",
    142: "Beren ve por primera vez a Lúthien danzando bajo la luna en Neldoreth.",
    143: "Nace Túrin Turambar.",
    144: "Fingolfin muere en combate singular contra Morgoth.",
    145: "Dagor Bragollach, la Batalla de la Llama Súbita; Barahir rescata a Finrod.",
    146: "Nace Beren Erchamion.",
    147: "Bëor guía a la Primera Casa de los Edain a Beleriand, donde Finrod los descubre.",
    148: "Glaurung aparece por primera vez y es rechazado hacia Angband; comienza la Paz Larga.",
    149: "Termina la construcción de Gondolin.",
    150: "Termina la construcción de Nargothrond.",
    151: "Turgon comienza a construir Gondolin.",
    152: "Dagor Aglareb; comienza el Sitio de Angband.",
    153: "Turgon, guiado por Ulmo, descubre el valle oculto de Tumladen.",
    154: "Finrod comienza a construir Nargothrond.",
    155: "Ulmo envía un sueño a Turgon y Finrod cerca de Aelin-uial.",
    156: "Mereth Aderthad, Fiesta de la Reunión, cerca de Eithel Ivrin.",
    157: "Fingon rescata a Maedhros de la cima de Thangorodrim.",
    158: "El Sol se alza por primera vez sobre la Tierra Media; despiertan los Hombres en Hildórien.",
};
function spanishEventLabel(label: string, index?: number): string {
    return eventTranslations[label] || (index === undefined ? undefined : additionalEventTranslations[index]) || label;
}
function shortEventLabel(label: string): string {
    const first = label.split(/[.;]/)[0];
    return first.length <= 25 ? first : `${first.slice(0, 25).replace(/\s+\S*$/, "")}…`;
}
function shortEventDate(date: string): string {
    const era = /^(III|II|IV)\s+(\d+)/.exec(date);
    if (era) return `${({ III: "T.E.", II: "S.E.", IV: "C.E." } as Record<string, string>)[era[1]]}${era[2]}`;
    return date.split(" ").slice(0, 2).join("");
}

const meta = {
    title: "Shire Reckoning / Middle-earth Simulation",

    parameters: {
        options: { showPanel: false },
    },

    component: SimulatedTolkienCalendars,
    excludeStories: ["SimulatedTolkienCalendars"],
} satisfies Meta<typeof SimulatedTolkienCalendars>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Elves_NewYear_sDayInT_A_3019DefaultExample: Story = {
    name: "Elves' New Year's Day in T.A. 3019",
    args: { calendarRules: 0, selectedEvent: ta3019_4_6_EventIndex },
};

export const _2020_21MoonPhaseSynchronizedSimulation: Story = {
    name: "2020-21 moon phase synchronized simulation (default example)",
};

export const _2017_18MoonPhaseSynchronizedSimulation: Story = {
    name: "2017-18 moon phase synchronized simulation",
    args: { calendarRules: 3, selectedEvent: -1 },
};

export const _1941_42MoonPhaseSynchronizedSimulation: Story = {
    name: "1941-42 moon phase synchronized simulation",
    args: { calendarRules: 4, selectedEvent: -1 },
};
