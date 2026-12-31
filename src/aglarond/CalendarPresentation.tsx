import React, { useMemo, useState } from "react";
import { Calendar, CalendarDate, datesMatch, getNextDate, getPrevDate } from "../Utils";
import { System, Names, Options, systems, getCalendar, selectedDay, civilDate, monthName, weekdayNames, dayLabel, dateKey } from "./calendar";

const info = (s: System) => systems.find((x) => x.id === s)!;

export function WeekdayHeaderCell({ name }: { name: string }) {
    const compactNames: Record<string, string> = {
        sábado: "sáb.", domingo: "dom.", lunes: "lun.", martes: "mar.",
        miércoles: "mié.", jueves: "jue.", viernes: "vie.",
        Dister: "Dist.", Disol: "Diso.", Dilún: "Dilu.", Dimar: "Dima.",
        Dimer: "Dime.", Dijov: "Dijo.", Dialt: "Dial.",
        Sterday: "Ster.", Sunday: "Sun.", Monday: "Mon.", Trewsday: "Tre.",
        Hevensday: "Hev.", Mersday: "Mer.", Highday: "Hig.",
        Elenya: "Elen.", Anarya: "Anar.", Isilya: "Isil.", Aldúya: "Aldú.",
        Aldëa: "Aldë.", Menelya: "Mene.", Eärenya: "Eäre.",
        "Valanya or Tárion": "Val.", "Valanya o Tárion": "Val.",
        "Día de las Estrellas": "Est.", "Día del Sol": "Sol.",
        "Día de la Luna": "Lun.", "Día de los Dos Árboles": "Dos Árb.",
        "Día del Árbol Blanco": "Árbol B.", "Día de los Cielos": "Cie.",
        "Día del Mar": "Mar.", "Día de los Valar o Poderes": "Val.",
    };
    const shortName = compactNames[name] ?? `${Array.from(name.trim()).slice(0, 3).join("")}.`;
    return (
        <th scope="col" aria-label={name} title={name}>
            <span className="weekday-header-full" aria-hidden="true">{name}</span>
            <span className="weekday-header-short" aria-hidden="true">{shortName}</span>
        </th>
    );
}

export function CalendarIcon({ system }: { system: System }) {
    // Los cinco diseños proceden de Iconos_Almanaque_Aglarond.zip; todas las
    // vistas usan esta única correspondencia para evitar glifos heredados.
    const common = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
    return <svg className="calendar-system-icon" data-calendar-system={system} viewBox="0 0 32 32" aria-hidden="true" focusable="false" {...common}>
        {system === "shire" ? <><path d="M3 26h26M4 25v-2C4 13.6 9.2 7 16 7s12 6.6 12 16v2"/><circle cx="16" cy="19" r="7"/><circle cx="16" cy="19" r="1" fill="currentColor" stroke="none"/><path d="M7 11.5l2.5 2M25 11.5l-2.5 2"/></>
        : system === "rivendell" ? <><path d="M16 2.5L18 7l4.5 2-4.5 2-2 4.5L14 11 9.5 9 14 7Z" fill="currentColor" stroke="none"/><path d="M2.5 23L9 14l7 8 7-8 6.5 9M3.5 26h7.2M24.8 26h3.7M16 22c-3.1 2-3.6 4.2 1 5.2 2 .5 2.7 1.1 2.5 2"/></>
        : system === "stewards" ? <><path d="M8 29V4.5M5 29h6M7 3h2" strokeWidth="2.1"/><path d="M8 6h19l-4.3 5.7L27 17.4H8Z" fill="currentColor" stroke="none"/><path d="M12 20h8M12 23.5h5.5" strokeWidth="1.3" opacity=".85"/></>
        : system === "new" ? <><path d="M16 29V10.5M16 23l-8.4-4.7L5 15M16 19.5l-5.2-4.7-1-4M16 23l8.4-4.7L27 15M16 19.5l5.2-4.7 1-4M16 15l-3-4M16 15l3-4M11.5 29h9"/><circle cx="5.2" cy="9" r="1.05" fill="currentColor" stroke="none"/><circle cx="9" cy="5.6" r="1.05" fill="currentColor" stroke="none"/><circle cx="13.2" cy="3.8" r="1.05" fill="currentColor" stroke="none"/><path d="M16 1.5l.8 1.8 1.8.8-1.8.8-.8 1.8-.8-1.8-1.8-.8 1.8-.8Z" fill="currentColor" stroke="none"/><circle cx="18.8" cy="3.8" r="1.05" fill="currentColor" stroke="none"/><circle cx="23" cy="5.6" r="1.05" fill="currentColor" stroke="none"/><circle cx="26.8" cy="9" r="1.05" fill="currentColor" stroke="none"/></>
        : <><path d="M9 23C9 17 12 9 16 4c4 5 7 13 7 19M9 23h14M10 27h12l1-4H9zM10 18C5.5 15.5 3 11 2.5 5.8c5.3 1.9 8.1 5.2 9.3 9.1M22 18c4.5-2.5 7-7 7.5-12.2-5.3 1.9-8.1 5.2-9.3 9.1M5 12.3l5 6M27 12.3l-5 6"/><path d="M16 12l2 3-2 3-2-3Z" fill="currentColor" stroke="none"/></>}
    </svg>;
}

export function MonthGrid({ cal, system, period, names, date, onSelect, vertical = false, yearText }: { cal: Calendar; system: System; period: number; names: Names; date: Date; onSelect: (d: Date) => void; vertical?: boolean; yearText?: string }) {
    const labels = weekdayNames(system, names);
    const entries = cal.dates.filter((d) => d.month === period);
    const ordinary = entries.filter((d) => typeof d.day === "number");
    const special = entries.filter((d) => typeof d.day === "string");
    const weeks: (CalendarDate | null)[][] = [];
    let row: (CalendarDate | null)[] = Array(labels.length).fill(null);
    ordinary.forEach((d) => {
        if (row[d.weekDay]) { weeks.push(row); row = Array(labels.length).fill(null); }
        row[d.weekDay] = d;
        if (d.weekDay === labels.length - 1) { weeks.push(row); row = Array(labels.length).fill(null); }
    });
    if (row.some(Boolean)) weeks.push(row);
    const cell = (d: CalendarDate | null, key: string) => <td key={key}>{d ? <button type="button" className={`day-cell ${datesMatch(d.gregorian, date) ? "is-selected" : ""}`} aria-pressed={datesMatch(d.gregorian, date)} aria-label={`${dayLabel(d, system, names)}; ${civilDate(d.gregorian)}${datesMatch(d.gregorian, date) ? "; fecha consultada" : ""}`} onClick={() => onSelect(d.gregorian)}><span className="day-number">{d.day}</span><span className="civil-small">{civilDate(d.gregorian, true)}</span></button> : <span className="blank-day" aria-hidden="true">·</span>}</td>;
    return <>
        {special.length > 0 && <div className="intercalary"><span className="eyebrow">Fuera de los meses</span><div>{special.map((d) => <button type="button" key={dateKey(d.gregorian)} className={datesMatch(d.gregorian, date) ? "special selected-special" : "special"} aria-pressed={datesMatch(d.gregorian, date)} onClick={() => onSelect(d.gregorian)}><span aria-hidden="true">✦</span> <strong>{dayLabel(d, system, names)}</strong><span>{civilDate(d.gregorian, true)}</span></button>)}</div></div>}
        <div className={vertical ? "calendar-table-scroll" : ""}><table className={`calendar-grid ${vertical ? "transposed" : ""}`}><caption className="sr-only">{monthName(system, period, names)} · {yearText || `año ${cal.year}`}. Cada día incluye su correspondencia gregoriana.</caption>
            {vertical ? <><thead><tr><th scope="col">Día</th>{weeks.map((_, i) => <th scope="col" key={i}>Semana {i + 1}</th>)}</tr></thead><tbody>{labels.map((l, i) => <tr key={i}><th scope="row">{l}</th>{weeks.map((w, j) => cell(w[i], `${i}-${j}`))}</tr>)}</tbody></> : <><thead><tr>{labels.map((l, i) => <WeekdayHeaderCell key={i} name={l}/>)}</tr></thead><tbody>{weeks.map((w, i) => <tr key={i}>{w.map((d, j) => cell(d, `${i}-${j}`))}</tr>)}</tbody></>}
        </table></div>
    </>;
}

export function CalendarPanel({ system, focus, date, options, names, onFocus, onSelect, compact = false, initialYearView = false, yearView: controlledYearView, vertical: controlledVertical, onYearViewChange, onVerticalChange, calendarFactory, yearLabel }: { system: System; focus: Date; date: Date; options: Options; names: Names; onFocus: (d: Date) => void; onSelect: (d: Date) => void; compact?: boolean; initialYearView?: boolean; yearView?: boolean; vertical?: boolean; onYearViewChange?: (value: boolean) => void; onVerticalChange?: (value: boolean) => void; calendarFactory?: (date: Date) => Calendar; yearLabel?: (cal: Calendar, system: System) => string }) {
    const [localYearView, setLocalYearView] = useState(initialYearView);
    const [localVertical, setLocalVertical] = useState(false);
    const yearView = controlledYearView ?? localYearView;
    const vertical = controlledVertical ?? localVertical;
    const setYearView = (value: boolean) => {
        setLocalYearView(value);
        onYearViewChange?.(value);
    };
    const setVertical = (value: boolean) => {
        setLocalVertical(value);
        onVerticalChange?.(value);
    };
    const cal = useMemo(() => (calendarFactory || ((d) => getCalendar(d, system, options)))(focus), [dateKey(focus), system, options, calendarFactory]);
    const displayedYear = yearLabel?.(cal, system) || `AÑO ${cal.year.toLocaleString("es-MX", { useGrouping: false })}`;
    const period = selectedDay(cal, focus).month;
    const count = system === "rivendell" ? 6 : 12;
    const periods = Array.from({ length: count }, (_, i) => i);
    function move(delta: number) {
        if (yearView) { onFocus(delta < 0 ? getPrevDate(cal.dates[0].gregorian) : getNextDate(cal.dates[cal.dates.length - 1].gregorian)); return; }
        const next = period + delta;
        if (next >= 0 && next < count) onFocus(cal.dates.find((d) => d.month === next && typeof d.day === "number")!.gregorian);
        else {
            const otherDate = delta < 0 ? getPrevDate(cal.dates[0].gregorian) : getNextDate(cal.dates[cal.dates.length - 1].gregorian);
            const other = (calendarFactory || ((d) => getCalendar(d, system, options)))(otherDate);
            onFocus(other.dates.find((d) => d.month === (delta < 0 ? count - 1 : 0) && typeof d.day === "number")!.gregorian);
        }
    }
    return <section className={`calendar-paper ${compact ? "compact-calendar" : ""}`} aria-label={`Calendario: ${info(system).name}`}>
        <div className="calendar-caption"><span className="eyebrow">{info(system).short}</span><span>{displayedYear}</span></div>
        <div className="period-heading"><button type="button" className="arrow-button" aria-label={`${yearView ? "Año" : "Período"} anterior del ${info(system).name}`} onClick={() => move(-1)}>←</button><div><span className="eyebrow">{yearView ? "El año completo" : system === "rivendell" ? "Estación del año" : "Mes del año"}</span><h2>{yearView ? displayedYear : monthName(system, period, names)}</h2><p>{yearView ? `${cal.dates.length} días en este cómputo` : info(system).name}</p></div><button type="button" className="arrow-button" aria-label={`${yearView ? "Año" : "Período"} siguiente del ${info(system).name}`} onClick={() => move(1)}>→</button></div>
        <div className="view-controls"><label><span className="sr-only">{`Elegir ${system === "rivendell" ? "estación" : "mes"} del ${info(system).name}`}</span><select value={period} onChange={(e) => { setYearView(false); onFocus(cal.dates.find((d) => d.month === Number(e.target.value) && typeof d.day === "number")!.gregorian); }}>{periods.map((p) => <option key={p} value={p}>{monthName(system, p, names)}</option>)}</select></label><div className="segmented" role="group" aria-label={`Extensión del ${info(system).name}`}><button type="button" aria-label={`Mostrar ${system === "rivendell" ? "la estación" : "el mes"} del ${info(system).name}`} aria-pressed={!yearView} onClick={() => setYearView(false)}>{system === "rivendell" ? "Estación" : "Mes"}</button><button type="button" aria-label={`Mostrar el año del ${info(system).name}`} aria-pressed={yearView} onClick={() => setYearView(true)}>Año</button></div><button className="text-button return-date" type="button" aria-label={`Volver a la fecha consultada del ${info(system).name}`} onClick={() => onFocus(date)}>Volver a mi fecha</button></div>
        {yearView ? <div className="year-grid">{periods.map((p) => <section key={p} className="mini-period"><button className="mini-heading" type="button" onClick={() => { setYearView(false); onFocus(cal.dates.find((d) => d.month === p && typeof d.day === "number")!.gregorian); }}>{monthName(system, p, names)} <span>↗</span></button><MonthGrid cal={cal} system={system} period={p} names={names} date={date} onSelect={onSelect} yearText={displayedYear}/></section>)}</div> : <MonthGrid cal={cal} system={system} period={period} names={names} date={date} onSelect={onSelect} vertical={vertical} yearText={displayedYear}/>}
        <div className="calendar-foot"><span><i className="selected-dot"/> Fecha consultada <span className="legend-star">✦</span> Día intercalado</span>{!yearView && <label className="orientation"><span className="sr-only">{`Orientación de semanas del ${info(system).name}`}</span><select value={vertical ? "vertical" : "horizontal"} onChange={(e) => setVertical(e.target.value === "vertical")}><option value="horizontal">Semanas en filas</option><option value="vertical">Semanas en columnas</option></select></label>}</div>
    </section>;
}
