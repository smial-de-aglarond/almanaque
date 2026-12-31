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
import { displayHistoricalDate, shortEventDate } from "./eventDatePresentation";
import { shortEventLabel, spanishEventLabel } from "./eventLabels";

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
                <div><span className="eyebrow">EL TALLER · CRONOLOGÍA</span><h1>Sincronización histórica</h1><p>Explora cómo una fecha de la cronología se refleja en cada calendario. Las equivalencias gregorianas dependen del modelo elegido.</p><p className="historical-era-key">C. C. = Cómputo de la Comarca · S. E. = Segunda Edad · T. E. = Tercera Edad · C. E. = Cuarta Edad</p></div>
            </header>
            <div className="historical-controls historical-controls--simulation">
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
                    <p><strong>Fecha interna:</strong> {displayHistoricalDate(internalDate)}{DatesOfInterest[selectedEvent]?.label ? ` · ${spanishEventLabel(DatesOfInterest[selectedEvent].label!, selectedEvent)}` : ""}</p>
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
