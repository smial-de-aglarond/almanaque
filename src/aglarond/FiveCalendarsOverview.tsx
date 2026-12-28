import React, { useEffect, useMemo, useState } from "react";
import { CalendarIcon, CalendarPanel } from "./CalendarPresentation";
import { ShareQueryControl } from "./ShareQueryControl";
import { ShareableCalendarState } from "./shareQuery";
import {
    Names,
    Options,
    System,
    civilDate,
    dateKey,
    dayLabel,
    defaults,
    getCalendar,
    rivendellSchemes,
    selectedDay,
    shireSchemes,
    systems,
} from "./calendar";

export interface FiveCalendarsOverviewProps {
    date?: Date;
    options?: Options;
    names?: Names;
    initialSystem?: System;
    initialSecond?: System;
    initialCompare?: boolean;
    initialYearView?: boolean;
    initialVertical?: boolean;
    initialSecondYearView?: boolean;
    initialSecondVertical?: boolean;
    onOpenDate?: (date: Date, system: System, options: Options, names: Names) => void;
}

function modelFor(system: System, options: Options): string {
    if (system === "rivendell") {
        return `${options.rivendellSync < 0 ? "Origen personalizado" : rivendellSchemes[options.rivendellSync]} · reglas ${options.rivendellRules === "traditional" ? "tradicionales" : "reformadas"}`;
    }
    return `${options.shireSync < 0 ? "Origen personalizado" : shireSchemes[options.shireSync]} · reglas ${options.traditional ? "tradicionales" : "gregorianas"}`;
}

export function FiveCalendarsOverview({ date, options: incomingOptions, names: incomingNames, initialSystem, initialSecond, initialCompare, initialYearView, initialVertical, initialSecondYearView, initialSecondVertical, onOpenDate }: FiveCalendarsOverviewProps) {
    const options = incomingOptions || defaults();
    const names = incomingNames || "appendixD";
    const initialDate = date ? new Date(date) : new Date();
    const [queryDate, setQueryDate] = useState(initialDate);
    const [focusA, setFocusA] = useState(initialDate);
    const [focusB, setFocusB] = useState(initialDate);
    const [calendarA, setCalendarA] = useState<System>(initialSystem || "shire");
    const [calendarB, setCalendarB] = useState<System>(initialSecond || "rivendell");
    const [detailsOpen, setDetailsOpen] = useState(Boolean(initialCompare));
    const [yearViewA, setYearViewA] = useState(Boolean(initialYearView));
    const [verticalA, setVerticalA] = useState(Boolean(initialVertical));
    const [yearViewB, setYearViewB] = useState(Boolean(initialSecondYearView));
    const [verticalB, setVerticalB] = useState(Boolean(initialSecondVertical));

    useEffect(() => {
        if (!date) return;
        setQueryDate(new Date(date));
        setFocusA(new Date(date));
        setFocusB(new Date(date));
    }, [date ? dateKey(date) : ""]);

    const results = useMemo(() => systems.map((item) => {
        const calendar = getCalendar(queryDate, item.id, options);
        return { item, calendar, entry: selectedDay(calendar, queryDate) };
    }), [dateKey(queryDate), options]);

    const selectExplicitDate = (next: Date) => {
        setQueryDate(new Date(next));
        setFocusA(new Date(next));
        setFocusB(new Date(next));
    };

    const chooseDetail = (next: System, side: "a" | "b") => {
        if (side === "a") {
            setCalendarA(next);
            setFocusA(queryDate);
        } else {
            setCalendarB(next);
            setFocusB(queryDate);
        }
        setDetailsOpen(true);
    };

    const shareState: ShareableCalendarState = {
        date: { year: queryDate.getFullYear(), month: queryDate.getMonth(), day: queryDate.getDate() },
        options,
        names,
        system: calendarA,
        compare: detailsOpen,
        second: calendarB,
        yearView: yearViewA,
        vertical: verticalA,
        secondYearView: yearViewB,
        secondVertical: verticalB,
    };

    return <section className="five-calendars-overview" aria-labelledby="five-calendars-title">
        <header className="five-calendars-heading">
            <span className="eyebrow">COMPARADOR DE AGLAROND</span>
            <h2 id="five-calendars-title">Una fecha, cinco cómputos</h2>
            <p>La fila superior conserva la consulta mientras exploras. Avanzar por meses o años en los paneles detallados solo mueve lo que ves; seleccionar un día sí cambia la fecha consultada en esta herramienta.</p>
            <p className="five-calendars-query"><strong>Fecha consultada:</strong> {civilDate(queryDate)} · nomenclatura {names === "appendixD" ? "del Apéndice D en español" : names}</p>
        </header>
        <div className="five-calendars-summary" aria-label="Equivalencias de la fecha en los cinco cómputos">
            {results.map(({ item, calendar, entry }) => <button type="button" className="five-calendar-summary-card" key={item.id} onClick={() => chooseDetail(item.id, "a")}>
                <span className="five-calendar-summary-name"><CalendarIcon system={item.id}/>{item.short}</span>
                <strong>{dayLabel(entry, item.id, names)}</strong>
                <span>Año interno {calendar.year.toLocaleString("es-MX", { useGrouping: false })}</span>
                <small>{modelFor(item.id, options)}</small>
                {item.id === "shire" && entry.month === 1 && entry.day === 30 && <small className="five-calendar-civil-note">30 Solmath es un día de la Comarca, no una fecha gregoriana.</small>}
            </button>)}
        </div>
        <div className="five-calendars-actions">
            <button type="button" className="primary-button" aria-expanded={detailsOpen} onClick={() => setDetailsOpen((open) => !open)}>{detailsOpen ? "Ocultar detalle lado a lado" : "Comparar dos calendarios en detalle"}</button>
            {onOpenDate && <button type="button" className="text-button" onClick={() => onOpenDate(queryDate, calendarA, options, names)}>Abrir {systems.find((item) => item.id === calendarA)?.short} en Calendarios ↗</button>}
        </div>
        <ShareQueryControl state={shareState} />
        {detailsOpen && <section className="five-calendars-detail" aria-label="Comparación detallada de calendarios">
            <div className="five-calendars-detail-intro"><strong>Selecciona dos calendarios</strong><span>La fecha consultada se resalta en ambos paneles. Los controles de período y vista mantienen intacta esa fecha.</span></div>
            <div className="five-calendars-detail-pickers">
                <label>Primer calendario<select value={calendarA} onChange={(event) => chooseDetail(event.target.value as System, "a")}>{systems.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
                <label>Segundo calendario<select value={calendarB} onChange={(event) => chooseDetail(event.target.value as System, "b")}>{systems.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
            </div>
            <div className="five-calendars-panels">
                <CalendarPanel system={calendarA} focus={focusA} date={queryDate} options={options} names={names} onFocus={setFocusA} onSelect={selectExplicitDate} yearView={yearViewA} vertical={verticalA} onYearViewChange={setYearViewA} onVerticalChange={setVerticalA} />
                <CalendarPanel system={calendarB} focus={focusB} date={queryDate} options={options} names={names} onFocus={setFocusB} onSelect={selectExplicitDate} yearView={yearViewB} vertical={verticalB} onYearViewChange={setYearViewB} onVerticalChange={setVerticalB} />
            </div>
            <p className="five-calendars-model-note">La fecha gregoriana es una equivalencia de la sincronización activa. Cambiar de panel o explorar otro período no modifica los modelos de la consulta principal.</p>
        </section>}
    </section>;
}
