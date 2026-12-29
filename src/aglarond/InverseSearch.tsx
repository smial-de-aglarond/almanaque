import React, { type FormEvent, useState } from "react";
import { CalendarDate } from "../Utils";
import { RivendellRulesEnum } from "../RivendellReckoning";
import {
    Names,
    Options,
    System,
    civilDate,
    dayLabel,
    defaults,
    getCalendar,
    monthName,
    selectedDay,
    shireSchemes,
    rivendellSchemes,
    systems,
} from "./calendar";
import { findCivilDatesForInternalDate } from "./inverseSearchModel";

const specialDays: Record<System, string[]> = {
    shire: ["1 Yule", "2 Yule", "1 Lithe", "Midyear's Day", "Overlithe", "2 Lithe"],
    rivendell: ["Yestarë", "Enderë", "Mettarë", "Reformed Enderë"],
    stewards: ["Yestarë", "Tuilérë", "Loëndë", "Yáviérë", "Enderë", "Mettarë"],
    new: ["Yestarë", "Loëndë", "Enderë", "Mettarë", "Cormarë"],
    kings: ["Yestarë", "Loëndë", "Enderë", "Mettarë"],
};

export interface InverseSearchProps {
    initialDate?: Date;
    options?: Options;
    names?: Names;
    onOpenInCalendars?: (date: Date, system: System, options?: Options, names?: Names) => void;
}

const monthCount = (system: System) => system === "rivendell" ? 6 : 12;
const monthDayLimit = (system: System, month: number) => {
    if (system === "rivendell") return month === 1 || month === 4 ? 72 : 54;
    return system === "kings" && (month === 5 || month === 6) ? 31 : 30;
};

const defaultYearFor = (date: Date, system: System, options: Options) =>
    getCalendar(date, system, options).year;

export function InverseSearch({
    initialDate = new Date(),
    options = defaults(),
    names = "appendixD",
    onOpenInCalendars,
}: InverseSearchProps) {
    const [system, setSystem] = useState<System>("shire");
    const initialCalendar = getCalendar(initialDate, "shire", options);
    const initialSelected = selectedDay(initialCalendar, initialDate);
    const initialIsSpecial = typeof initialSelected.day === "string";
    const [internalYear, setInternalYear] = useState(String(initialCalendar.year));
    const [month, setMonth] = useState(String(initialSelected.month));
    const [day, setDay] = useState(initialIsSpecial ? "1" : String(initialSelected.day));
    const [isSpecial, setIsSpecial] = useState(initialIsSpecial);
    const [specialDay, setSpecialDay] = useState(initialIsSpecial ? String(initialSelected.day) : specialDays.shire[0]);
    const [message, setMessage] = useState("");
    const [matches, setMatches] = useState<CalendarDate[]>([]);

    const clearPreviousResults = () => {
        setMatches([]);
        setMessage("");
    };

    const activeModel = system === "rivendell"
        ? {
            sync: options.rivendellSync < 0
                ? "Origen personalizado"
                : rivendellSchemes[options.rivendellSync] || "Origen personalizado",
            origin: options.rivendellEpoch,
            rules: options.rivendellRules === RivendellRulesEnum.TRADITIONAL ? "Reglas tradicionales de Rivendel" : "Reglas reformadas de Rivendel",
        }
        : {
            sync: options.shireSync < 0
                ? "Origen personalizado"
                : shireSchemes[options.shireSync] || "Origen personalizado",
            origin: options.shireEpoch,
            rules: options.traditional ? "Reglas tradicionales" : "Reglas gregorianas para la consulta moderna",
        };

    function submit(event: FormEvent) {
        event.preventDefault();
        const year = internalYear.trim() ? Number(internalYear) : Number.NaN;
        if (!Number.isSafeInteger(year)) {
            setMatches([]);
            setMessage("Escribe un año interno entero. También puedes usar el año astronómico 0 o uno negativo.");
            return;
        }
        const selectedMonth = isSpecial ? undefined : Number(month);
        const selectedDay = isSpecial ? specialDay : Number(day);
        if (!isSpecial && (!Number.isInteger(selectedMonth) || !Number.isInteger(selectedDay))) {
            setMatches([]);
            setMessage("Indica un mes y un día enteros.");
            return;
        }
        if (!isSpecial && typeof selectedDay === "number" && selectedMonth !== undefined && selectedDay > monthDayLimit(system, selectedMonth)) {
            setMatches([]);
            setMessage(`${system === "rivendell" ? "Esta estación" : "Este mes"} admite días del 1 al ${monthDayLimit(system, selectedMonth)}. Prueba con un día dentro de ese intervalo.`);
            return;
        }
        const result = findCivilDatesForInternalDate({
            system,
            year,
            month: selectedMonth,
            day: selectedDay,
        }, options);
        setMatches(result);
        if (result.length) {
            setMessage("");
        } else if (!isSpecial && system === "shire" && selectedDay === 31) {
            setMessage("Los meses de la Comarca tienen 30 días. Prueba un día del 1 al 30 o selecciona una festividad intercalaria.");
        } else if (isSpecial && system === "shire" && specialDay === "Overlithe") {
            setMessage("Sobrelithe solo aparece en los años bisiestos del Cómputo de la Comarca. Comprueba el año interno y las reglas activas.");
        } else {
            setMessage("No se encontró esa fecha en el cómputo y año indicados. Revisa el día, el mes y las reglas activas.");
        }
    }

    const monthOptions = Array.from({ length: monthCount(system) }, (_, index) => index);
    const availableSpecialDays = system === "rivendell" && options.rivendellRules === RivendellRulesEnum.TRADITIONAL
        ? specialDays[system].filter((item) => item !== "Reformed Enderë")
        : specialDays[system];
    const selectedYearLabel = Number.isSafeInteger(Number(internalYear))
        ? `Año interno ${Number(internalYear)}`
        : "Año interno";

    return <section className="inverse-search" aria-labelledby="inverse-search-title">
        <header className="inverse-search-heading">
            <span className="eyebrow">BÚSQUEDA INVERSA</span>
            <h2 id="inverse-search-title">De la Tierra Media a nuestro calendario</h2>
            <p>Elige una fecha interna y el motor de los calendarios buscará qué fecha gregoriana le corresponde bajo la sincronización y las reglas activas.</p>
        </header>
        <form className="inverse-search-form" onSubmit={submit}>
            <label>Cómputo
                <select value={system} onChange={(event) => {
                    const next = event.target.value as System;
                    setSystem(next);
                    setInternalYear(String(defaultYearFor(initialDate, next, options)));
                    setMonth("0");
                    setDay("1");
                    setSpecialDay(specialDays[next][0]);
                    clearPreviousResults();
                }}>
                    {systems.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                </select>
            </label>
            <label>{selectedYearLabel}<input aria-describedby="inverse-year-help" type="number" step="1" value={internalYear} onChange={(event) => { setInternalYear(event.target.value); clearPreviousResults(); }} /></label>
            <p id="inverse-year-help" className="inverse-help">Año del cómputo, no año gregoriano. Se aceptan 0 y años negativos.</p>
            <fieldset className="inverse-date-kind">
                <legend>Tipo de fecha</legend>
                <label><input type="radio" checked={!isSpecial} onChange={() => { setIsSpecial(false); clearPreviousResults(); }} /> Día de un mes o estación</label>
                <label><input type="radio" checked={isSpecial} onChange={() => { setIsSpecial(true); clearPreviousResults(); }} /> Fiesta o día intercalario</label>
            </fieldset>
            {isSpecial ? <label>Fiesta o día intercalario
                <select value={specialDay} onChange={(event) => { setSpecialDay(event.target.value); clearPreviousResults(); }}>
                    {availableSpecialDays.map((item) => <option key={item} value={item}>{dayLabel({ day: item, month: 0, weekDay: 0, gregorian: initialDate }, system, names)}</option>)}
                </select>
            </label> : <div className="inverse-ordinary-fields">
                <label>{system === "rivendell" ? "Estación" : "Mes"}
                    <select value={month} onChange={(event) => { setMonth(event.target.value); clearPreviousResults(); }}>
                        {monthOptions.map((item) => <option key={item} value={item}>{monthName(system, item, names)}</option>)}
                    </select>
                </label>
                <label>Día<input aria-label="Día interno" type="number" step="1" min="1" max={monthDayLimit(system, Number(month))} value={day} onChange={(event) => { setDay(event.target.value); clearPreviousResults(); }} /></label>
            </div>}
            <button className="primary-button" type="submit">Buscar fecha gregoriana</button>
        </form>
        <aside className="inverse-active-model" aria-label="Modelo activo">
            <strong>Modelo activo</strong>
            <span>{activeModel.sync}</span>
            <span>Origen gregoriano: {civilDate(activeModel.origin)}</span>
            <span>{activeModel.rules}</span>
            <span>Nomenclatura: {names === "appendixD" ? "Apéndice D en español" : names}</span>
        </aside>
        {message && <p className="inverse-message" role="status">{message}</p>}
        {matches.length > 0 && <section className="inverse-results" aria-live="polite" aria-labelledby="inverse-result-title">
            <h3 id="inverse-result-title">{selectedYearLabel}: {isSpecial ? dayLabel({ day: specialDay, month: 0, weekDay: 0, gregorian: matches[0].gregorian }, system, names) : `${day} de ${monthName(system, Number(month), names)}`}</h3>
            <p>Encontré {matches.length === 1 ? "esta equivalencia gregoriana" : `${matches.length} equivalencias gregorianas`} para la fecha interna. El año del calendario consultado y el año gregoriano se muestran por separado.</p>
            {matches.map((match) => {
                const equivalences = systems.map((item) => {
                    const calendar = getCalendar(match.gregorian, item.id, options);
                    return { system: item, calendar, day: selectedDay(calendar, match.gregorian) };
                });
                return <article className="inverse-result-card" key={match.gregorian.getTime()}>
                    <div>
                        <span className="eyebrow">Fecha gregoriana</span>
                        <strong>{civilDate(match.gregorian)}</strong>
                        <span>{dayLabel(match, system, names)} · año interno {getCalendar(match.gregorian, system, options).year}</span>
                    </div>
                    <div className="inverse-equivalences">
                        <h4>La misma fecha en los otros cómputos</h4>
                        {equivalences.map((equivalence) => <p key={equivalence.system.id}>
                            <strong>{equivalence.system.name}:</strong> {dayLabel(equivalence.day, equivalence.system.id, names)} · año {equivalence.calendar.year}
                        </p>)}
                    </div>
                    {onOpenInCalendars && <button type="button" onClick={() => onOpenInCalendars(match.gregorian, system, options, names)}>Abrir en los almanaques conservando este modelo</button>}
                </article>;
            })}
            <p className="inverse-civil-note">La fecha gregoriana es una equivalencia calculada con el origen y las reglas indicados; Tolkien no la fijó como fecha de nuestro calendario.</p>
        </section>}
    </section>;
}
