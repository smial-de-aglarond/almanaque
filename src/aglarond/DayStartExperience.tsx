import React, { FormEvent, useEffect, useMemo, useState } from "react";
import { civilDate, dayLabel, getCalendar, selectedDay, systems, Names, Options, System, shireSchemes, rivendellSchemes } from "./calendar";
import { civilDateFromParts, CivilDateParts } from "./today";
import {
    civilDateAt,
    formatClockAt,
    formatDateAt,
    solarEventsForCivilDate,
    SolarDateParts,
    SolarEvents,
} from "./solarTime";
import "./DayStartExperience.css";

interface ReferencePlace {
    id: string;
    label: string;
    latitude: number;
    longitude: number;
    timeZone: string;
    approximate: boolean;
    source: "city" | "coordinates" | "geolocation";
}

export interface DayStartExperienceProps {
    today: CivilDateParts;
    manual: boolean;
    options: Options;
    names: Names;
    onReturnToToday?: () => void;
    /** Test hook. The default clock reads the actual device time. */
    nowProvider?: () => Date;
}

export const dayStartPlaces: readonly Omit<ReferencePlace, "source">[] = [
    { id: "ciudad-juarez", label: "Ciudad Juárez, Chihuahua", latitude: 31.6904, longitude: -106.4245, timeZone: "America/Ciudad_Juarez", approximate: true },
    { id: "ciudad-de-mexico", label: "Ciudad de México", latitude: 19.4326, longitude: -99.1332, timeZone: "America/Mexico_City", approximate: true },
    { id: "buenos-aires", label: "Buenos Aires", latitude: -34.6037, longitude: -58.3816, timeZone: "America/Argentina/Buenos_Aires", approximate: true },
];

export function addSolarCivilDays(parts: SolarDateParts, amount: number): SolarDateParts {
    const date = new Date(0);
    date.setUTCHours(12, 0, 0, 0);
    date.setUTCFullYear(parts.year, parts.month, parts.day + amount);
    return { year: date.getUTCFullYear(), month: date.getUTCMonth(), day: date.getUTCDate() };
}

export function narrativeDateForSystem(
    system: System,
    civilDate: SolarDateParts,
    now: Date,
    events: SolarEvents
): SolarDateParts | undefined {
    if (system === "shire") return civilDate;
    if (system === "rivendell") {
        if (!events.sunset) return undefined;
        return now.getTime() >= events.sunset.getTime() ? addSolarCivilDays(civilDate, 1) : civilDate;
    }
    if (!events.sunrise) return undefined;
    return now.getTime() < events.sunrise.getTime() ? addSolarCivilDays(civilDate, -1) : civilDate;
}

function datePartsLabel(parts: SolarDateParts): string {
    const date = new Date(0);
    date.setUTCHours(12, 0, 0, 0);
    date.setUTCFullYear(parts.year, parts.month, parts.day);
    return new Intl.DateTimeFormat("es-MX", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" }).format(date);
}

function partsKey(parts: SolarDateParts): string {
    return `${parts.year}-${parts.month}-${parts.day}`;
}

function compareParts(left: SolarDateParts, right: SolarDateParts): number {
    const leftDate = Date.UTC(left.year, left.month, left.day);
    const rightDate = Date.UTC(right.year, right.month, right.day);
    return Math.sign(leftDate - rightDate);
}

function nextMidnightAt(now: Date, timeZone: string): Date {
    const current = civilDateAt(now, timeZone);
    const target = addSolarCivilDays(current, 1);
    let low = now.getTime();
    let high = low + 36 * 60 * 60 * 1000;
    while (compareParts(civilDateAt(new Date(high), timeZone), target) < 0) high += 24 * 60 * 60 * 1000;
    for (let iteration = 0; iteration < 48 && high - low > 500; iteration += 1) {
        const middle = Math.floor((low + high) / 2);
        if (compareParts(civilDateAt(new Date(middle), timeZone), target) >= 0) high = middle;
        else low = middle;
    }
    return new Date(high);
}

function placeEvents(parts: SolarDateParts, place: ReferencePlace): SolarEvents {
    return solarEventsForCivilDate(parts, place.latitude, place.longitude);
}

function localDayMinute(instant: Date | null, timeZone: string): number | undefined {
    if (!instant) return undefined;
    try {
        const parts = new Intl.DateTimeFormat("en-US", {
            timeZone,
            hour: "2-digit",
            minute: "2-digit",
            hourCycle: "h23",
        }).formatToParts(instant);
        const hour = Number(parts.find((part) => part.type === "hour")?.value);
        const minute = Number(parts.find((part) => part.type === "minute")?.value);
        if (!Number.isFinite(hour) || !Number.isFinite(minute)) return undefined;
        return hour * 60 + minute;
    } catch {
        return undefined;
    }
}

function boundaryLabel(instant: Date | null, timeZone: string): string {
    return instant ? `${formatDateAt(instant, timeZone)} · ${formatClockAt(instant, timeZone)} (${timeZone})` : "No se puede determinar para esta fecha";
}

interface StartCardData {
    currentCivil: SolarDateParts;
    status: string;
    startLabel: string;
    nextLabel: string;
}

function makeCardData(
    system: System,
    now: Date,
    date: SolarDateParts,
    place: ReferencePlace,
    yesterday: SolarEvents,
    current: SolarEvents,
    tomorrow: SolarEvents
): StartCardData | undefined {
    const currentCivil = narrativeDateForSystem(system, date, now, current);
    if (!currentCivil) return undefined;
    if (system === "shire") {
        const nextCivil = addSolarCivilDays(date, 1);
        return {
            currentCivil,
            status: "Aún no llega la próxima medianoche: la Comarca conserva esta fecha civil. Paul Sarando infiere de la cronología del relato que la jornada hobbit cambia entonces; el Apéndice D no lo formula con igual claridad.",
            startLabel: `${datePartsLabel(date)} · 00:00 (${place.timeZone})`,
            nextLabel: `${datePartsLabel(nextCivil)} · 00:00 (${place.timeZone})`,
        };
    }
    if (system === "rivendell") {
        if (!current.sunset) return undefined;
        const afterSunset = now.getTime() >= current.sunset.getTime();
        const start = afterSunset ? current.sunset : yesterday.sunset;
        const next = afterSunset ? tomorrow.sunset : current.sunset;
        return {
            currentCivil,
            status: afterSunset
                ? "La puesta del Sol ya abrió el día narrativo siguiente en Rivendel."
                : "Rivendel ya contó la puesta del Sol anterior; el siguiente cambio será al ponerse el Sol.",
            startLabel: boundaryLabel(start || null, place.timeZone),
            nextLabel: boundaryLabel(next || null, place.timeZone),
        };
    }
    if (!current.sunrise) return undefined;
    const beforeSunrise = now.getTime() < current.sunrise.getTime();
    const start = beforeSunrise ? yesterday.sunrise : current.sunrise;
    const next = beforeSunrise ? current.sunrise : tomorrow.sunrise;
    return {
        currentCivil,
        status: beforeSunrise
            ? "Gondor todavía conserva la fecha civil anterior; el cambio llega con la salida del Sol."
            : "La salida del Sol ya abrió el día narrativo de Gondor.",
        startLabel: boundaryLabel(start || null, place.timeZone),
        nextLabel: boundaryLabel(next || null, place.timeZone),
    };
}

function activeModelDescription(options: Options): string {
    const shire = options.shireSync >= 0 ? shireSchemes[options.shireSync] : "Origen personalizado";
    const rivendell = options.rivendellSync >= 0 ? rivendellSchemes[options.rivendellSync] : "Origen personalizado";
    return `Comarca y Gondor: ${shire}, reglas ${options.traditional ? "tradicionales" : "gregorianas"}. Rivendel: ${rivendell}, reglas ${options.rivendellRules === "traditional" ? "tradicionales" : "reformadas"}.`;
}

const deviceNow = () => new Date();

export function DayStartExperience({ today, manual, options, names, onReturnToToday, nowProvider = deviceNow }: DayStartExperienceProps) {
    const [active, setActive] = useState(false);
    const [now, setNow] = useState(() => new Date(nowProvider().getTime()));
    const [place, setPlace] = useState<ReferencePlace | null>(null);
    const [placeChoice, setPlaceChoice] = useState("");
    const [latitudeText, setLatitudeText] = useState("");
    const [longitudeText, setLongitudeText] = useState("");
    const [geoMessage, setGeoMessage] = useState("");
    const [coordinateError, setCoordinateError] = useState("");
    const detectDeviceTimeZone = () => {
        try { return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"; }
        catch { return "UTC"; }
    };
    const [deviceTimeZone, setDeviceTimeZone] = useState(detectDeviceTimeZone);

    const referenceDate = useMemo(() => place ? civilDateAt(now, place.timeZone) : undefined, [now, place]);
    const adjacentEvents = useMemo(() => {
        if (!place || !referenceDate) return undefined;
        return {
            yesterday: placeEvents(addSolarCivilDays(referenceDate, -1), place),
            current: placeEvents(referenceDate, place),
            tomorrow: placeEvents(addSolarCivilDays(referenceDate, 1), place),
        };
    }, [place, referenceDate && partsKey(referenceDate)]);

    useEffect(() => {
        if (!active || manual || !place || !referenceDate) return;
        let timeout: number | undefined;
        const update = () => {
            const nextZone = detectDeviceTimeZone();
            setDeviceTimeZone(nextZone);
            setPlace((currentPlace) => currentPlace && currentPlace.source !== "city" && currentPlace.timeZone !== nextZone
                ? { ...currentPlace, timeZone: nextZone }
                : currentPlace);
            setNow(new Date(nowProvider().getTime()));
        };
        const schedule = () => {
            if (timeout !== undefined) window.clearTimeout(timeout);
            const instant = nowProvider();
            const date = civilDateAt(instant, place.timeZone);
            const events = placeEvents(date, place);
            const nextDate = addSolarCivilDays(date, 1);
            const nextEvents = placeEvents(nextDate, place);
            const candidates = [
                nextMidnightAt(instant, place.timeZone),
                events.sunrise,
                events.sunset,
                nextEvents.sunrise,
                nextEvents.sunset,
            ].filter((value): value is Date => value !== null && value.getTime() > instant.getTime());
            const next = candidates.sort((left, right) => left.getTime() - right.getTime())[0];
            const delay = next ? Math.max(10, next.getTime() - instant.getTime() + 30) : 60_000;
            timeout = window.setTimeout(() => { update(); schedule(); }, delay);
        };
        const recheck = () => { update(); schedule(); };
        const visibility = () => { if (document.visibilityState === "visible") recheck(); };
        // When tracking is re-enabled (for example after returning from a manual
        // query), refresh the clock immediately instead of waiting for the
        // first minute tick or a solar boundary.
        update();
        schedule();
        const clockCheck = window.setInterval(recheck, 60_000);
        window.addEventListener("focus", recheck);
        window.addEventListener("pageshow", recheck);
        document.addEventListener("visibilitychange", visibility);
        return () => {
            if (timeout !== undefined) window.clearTimeout(timeout);
            window.clearInterval(clockCheck);
            window.removeEventListener("focus", recheck);
            window.removeEventListener("pageshow", recheck);
            document.removeEventListener("visibilitychange", visibility);
        };
    }, [active, manual, place, place?.timeZone, referenceDate && partsKey(referenceDate), nowProvider]);

    const selectPlace = (value: string) => {
        setPlaceChoice(value);
        setGeoMessage("");
        setCoordinateError("");
        if (value === "coordinates") {
            setPlace(null);
            return;
        }
        const preset = dayStartPlaces.find((item) => item.id === value);
        if (preset) setPlace({ ...preset, source: "city" });
        else setPlace(null);
    };

    const useGeolocation = () => {
        setGeoMessage("");
        if (!navigator.geolocation) {
            setGeoMessage("Este navegador no ofrece geolocalización. Elige una ciudad o introduce coordenadas.");
            return;
        }
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const latitude = position.coords.latitude;
                const longitude = position.coords.longitude;
                if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) {
                    setGeoMessage("El navegador devolvió coordenadas inválidas. Elige otra referencia.");
                    return;
                }
                setPlace({ id: "geolocation", label: "Ubicación de este dispositivo (solo esta sesión)", latitude, longitude, timeZone: deviceTimeZone, approximate: false, source: "geolocation" });
                setPlaceChoice("geolocation");
                setLatitudeText(String(latitude));
                setLongitudeText(String(longitude));
                setGeoMessage("La ubicación se usa solo en esta página; no se transmite ni se guarda.");
            },
            (error) => {
                const message = error.code === error.PERMISSION_DENIED
                    ? "No se concedió permiso de ubicación. Puedes elegir una ciudad o escribir coordenadas."
                    : error.code === error.POSITION_UNAVAILABLE
                    ? "El navegador no pudo determinar la ubicación. Puedes elegir una ciudad o escribir coordenadas."
                    : "La solicitud de ubicación excedió el tiempo de espera. Puedes elegir otra referencia.";
                setGeoMessage(message);
            },
            { enableHighAccuracy: false, maximumAge: 60_000, timeout: 12_000 }
        );
    };

    const applyCoordinates = (event: FormEvent) => {
        event.preventDefault();
        const latitude = Number(latitudeText);
        const longitude = Number(longitudeText);
        if (!latitudeText.trim() || !longitudeText.trim() || !Number.isFinite(latitude) || !Number.isFinite(longitude) || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) {
            setCoordinateError("Introduce una latitud entre −90 y 90 y una longitud entre −180 y 180.");
            return;
        }
        setCoordinateError("");
        setPlace({ id: "coordinates", label: "Coordenadas manuales (solo esta sesión)", latitude, longitude, timeZone: deviceTimeZone, approximate: false, source: "coordinates" });
        setPlaceChoice("coordinates");
        setGeoMessage("Las coordenadas se usan solo en esta página, con la zona horaria del dispositivo; no se transmiten ni se guardan.");
    };

    const clearPlace = () => {
        setPlace(null);
        setPlaceChoice("");
        setLatitudeText("");
        setLongitudeText("");
        setGeoMessage("");
        setCoordinateError("");
    };

    const setActiveView = () => {
        setActive((value) => !value);
        if (active) clearPlace();
    };

    const events = adjacentEvents;
    const cards = place && referenceDate && events && !manual
        ? systems.map((system) => {
            const card = makeCardData(system.id, now, referenceDate, place, events.yesterday, events.current, events.tomorrow);
            const narrativeCalendarDate = card ? civilDateFromParts(card.currentCivil) : undefined;
            const calendar = narrativeCalendarDate ? getCalendar(narrativeCalendarDate, system.id, options) : undefined;
            const selected = calendar && narrativeCalendarDate ? selectedDay(calendar, narrativeCalendarDate) : undefined;
            const label = selected ? dayLabel(selected, system.id, names) : undefined;
            return { system, card, calendar, label };
        })
        : [];

    const sunriseMinute = place && events ? localDayMinute(events.current.sunrise, place.timeZone) : undefined;
    const sunsetMinute = place && events ? localDayMinute(events.current.sunset, place.timeZone) : undefined;
    const midnightPosition = 0.5;
    const markerStyle = (minute: number | undefined, fallback: number): React.CSSProperties => ({ left: `${Math.max(1, Math.min(99, ((minute ?? fallback) / 1440) * 100))}%` });

    return <section className="day-start-experience" aria-labelledby="day-start-title">
        <div className="day-start-heading">
            <div>
                <span className="eyebrow">EL CICLO DEL DÍA</span>
                <h2 id="day-start-title">¿Cuándo comienza un nuevo día?</h2>
                <p>Paul Sarando infiere del relato la medianoche hobbit; el Apéndice D describe la regla númenóreana de salida del Sol, heredada por Gondor, y la puesta del Sol para los Eldar. Esta experiencia opcional muestra cómo se desplazan sus fechas narrativas.</p>
            </div>
            <button type="button" className="day-start-toggle" aria-expanded={active} aria-controls="day-start-content" onClick={setActiveView}>
                {active ? "Desactivar experiencia" : "Explorar el comienzo del día"}
            </button>
        </div>
        <a className="day-start-guide-link" href="#guia/7">Leer la explicación ampliada en la Guía ↗</a>
        {active && <div id="day-start-content" className="day-start-content">
            <p className="day-start-method-note">Es una simulación didáctica con el cielo terrestre de la referencia elegida, no una ubicación geográfica real de la Tierra Media. Usa estimaciones de salida y puesta del Sol; el horizonte local puede cambiar los horarios. La fecha civil principal del Almanaque sigue siendo la del dispositivo.</p>
            <div className="day-start-reference">
                <label htmlFor="day-start-place">Lugar de referencia</label>
                <select id="day-start-place" value={placeChoice} onChange={(event) => selectPlace(event.currentTarget.value)}>
                    <option value="">Elige una ciudad o referencia</option>
                    {dayStartPlaces.map((item) => <option key={item.id} value={item.id}>{item.label} · aproximada</option>)}
                    <option value="coordinates">Introducir coordenadas manualmente</option>
                    {placeChoice === "geolocation" && <option value="geolocation">Ubicación de este dispositivo · esta sesión</option>}
                </select>
                <button type="button" className="day-start-location-button" onClick={useGeolocation}>Usar mi ubicación (solicitar permiso)</button>
                {place && <button type="button" className="day-start-clear-button" onClick={clearPlace}>Borrar referencia</button>}
                <span className="day-start-zone">Zona horaria del dispositivo: <strong>{deviceTimeZone}</strong></span>
            </div>
            <p className="day-start-device-date">Hoy en el dispositivo: <strong>{civilDate(civilDateFromParts(today))}</strong>. La referencia solar no cambia esta fecha.</p>
            {placeChoice === "coordinates" && <form className="day-start-coordinates" onSubmit={applyCoordinates} noValidate>
                <label>Latitud<input type="number" step="any" min="-90" max="90" value={latitudeText} onChange={(event) => setLatitudeText(event.currentTarget.value)} /></label>
                <label>Longitud<input type="number" step="any" min="-180" max="180" value={longitudeText} onChange={(event) => setLongitudeText(event.currentTarget.value)} /></label>
                <button type="submit">Aplicar coordenadas</button>
                {coordinateError && <p className="day-start-error" role="alert">{coordinateError}</p>}
            </form>}
            {geoMessage && <p className="day-start-feedback" role="status">{geoMessage}</p>}
            {place && <>
                <p className="day-start-place-line"><strong>{place.label}</strong>{place.approximate ? " · coordenadas aproximadas" : ""} · zona de referencia: <code>{place.timeZone}</code>. Hora local: {formatDateAt(now, place.timeZone)} · {formatClockAt(now, place.timeZone)}. {place.timeZone !== deviceTimeZone && "Esta referencia tiene una zona distinta a la del dispositivo."}</p>
                <p className="day-start-base-note">Fecha civil común para esta simulación: <strong>{formatDateAt(now, place.timeZone)}</strong>. La referencia elegida determina el cielo y la fecha civil; los resultados usan la sincronización activa —{activeModelDescription(options)}—. Son equivalencias modernas, no una datación gregoriana fijada por Tolkien.</p>
            </>}
            {manual ? <aside className="day-start-manual-note" role="note">
                <strong>Consulta manual activa.</strong> La fecha que elegiste en los almanaques permanece intacta. Esta simulación depende del tiempo real y está pausada mientras la consulta sea manual.
                {onReturnToToday && <button type="button" className="text-button" onClick={onReturnToToday}>Volver a Hoy para activar el seguimiento</button>}
            </aside> : !place ? <p className="day-start-empty">Elige una ciudad, introduce coordenadas o solicita el permiso de ubicación para calcular el horizonte de referencia.</p> : <>
                {events && <div className="day-start-timebar" role="img" aria-label={`En ${place.label}: medianoche; salida del Sol ${events.current.sunrise ? formatClockAt(events.current.sunrise, place.timeZone) : "no determinable"}; puesta del Sol ${events.current.sunset ? formatClockAt(events.current.sunset, place.timeZone) : "no determinable"}.`}>
                    <div className="day-start-timebar-track" />
                    <span className="day-start-timebar-mark day-start-midnight" style={markerStyle(undefined, midnightPosition)}><b>Medianoche</b><small>Comarca</small></span>
                    {events.current.sunrise && <span className="day-start-timebar-mark day-start-sunrise" style={markerStyle(sunriseMinute, 360)}><b>Salida del Sol</b><small>Gondor</small></span>}
                    {events.current.sunset && <span className="day-start-timebar-mark day-start-sunset" style={markerStyle(sunsetMinute, 1080)}><b>Puesta del Sol</b><small>Rivendel</small></span>}
                    <div className="day-start-timebar-labels"><span>00:00</span><span>12:00</span><span>24:00</span></div>
                </div>}
                {events && events.current.condition !== "normal" && <p className="day-start-polar-note" role="status">{events.current.condition === "polar-day" ? "Para esta fecha el cálculo no encuentra salida ni puesta del Sol en la referencia elegida (día polar)." : events.current.condition === "polar-night" ? "Para esta fecha el cálculo no encuentra salida ni puesta del Sol en la referencia elegida (noche polar)." : "No hay datos suficientes para calcular los eventos solares."} No se asigna una transición solar ficticia.</p>}
                <div className="day-start-cards">
                    {cards.map(({ system, card, calendar, label }) => <article className={`day-start-card ${card ? "" : "day-start-card-unavailable"}`} data-system={system.id} key={system.id}>
                        <div className="day-start-card-title"><h3>{system.short}</h3><span className="day-start-boundary-chip">{system.id === "shire" ? "Medianoche" : system.id === "rivendell" ? "Puesta del Sol" : "Salida del Sol"}</span></div>
                        {card && calendar && label ? <>
                            <p className="day-start-narrative-date"><strong>{label}</strong><span>Año interno {calendar.year} · fecha civil aplicada a este día narrativo: {datePartsLabel(card.currentCivil)}</span></p>
                            <p className="day-start-status">{card.status}</p>
                            <dl><div><dt>Este día comenzó</dt><dd>{card.startLabel}</dd></div><div><dt>El siguiente comienza</dt><dd>{card.nextLabel}</dd></div></dl>
                        </> : <p className="day-start-unavailable">No se puede determinar la fecha narrativa de este cómputo porque la salida o puesta del Sol no está disponible en esta referencia.</p>}
                    </article>)}
                </div>
            </>}
        </div>}
    </section>;
}

export default DayStartExperience;
