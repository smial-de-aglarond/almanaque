import React, { useEffect, useMemo, useRef, useState } from "react";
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
import {
    cityById,
    cityForTimeZone,
    clearSavedSolarCity,
    loadSavedSolarCity,
    nearestReferenceCity,
    searchSolarCities,
    saveSolarCity,
    solarReferenceCities,
    SolarReferenceCity,
} from "./solarLocations";
import "./DayStartExperience.css";

type ReferencePlace = SolarReferenceCity;
type ReferenceMode = "automatic" | "saved" | "temporary";
type CityCandidateSource = "detected" | "manual";

export interface DayStartExperienceProps {
    today: CivilDateParts;
    manual: boolean;
    options: Options;
    names: Names;
    onReturnToToday?: () => void;
    /** Test hook. The default clock reads the actual device time. */
    nowProvider?: () => Date;
    /** Test hook; production always reads Intl's resolved IANA timezone. */
    timeZoneProvider?: () => string;
}

export const dayStartPlaces = solarReferenceCities;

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
    return solarEventsForCivilDate(parts, place.latitude, place.longitude, place.timeZone);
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

export function DayStartExperience({ today, manual, options, names, onReturnToToday, nowProvider = deviceNow, timeZoneProvider }: DayStartExperienceProps) {
    const [active, setActive] = useState(false);
    const [now, setNow] = useState(() => new Date(nowProvider().getTime()));
    const [place, setPlace] = useState<ReferencePlace | null>(null);
    const [referenceMode, setReferenceMode] = useState<ReferenceMode>("automatic");
    const [cityPickerOpen, setCityPickerOpen] = useState(false);
    const [cityPickerId, setCityPickerId] = useState("");
    const [citySearch, setCitySearch] = useState("");
    const [coordinatesOpen, setCoordinatesOpen] = useState(false);
    const [latitudeText, setLatitudeText] = useState("");
    const [longitudeText, setLongitudeText] = useState("");
    const [coordinateError, setCoordinateError] = useState("");
    const [candidateCity, setCandidateCity] = useState<ReferencePlace | null>(null);
    const [candidateSource, setCandidateSource] = useState<CityCandidateSource | null>(null);
    const [geolocationPending, setGeolocationPending] = useState(false);
    const [automaticResetFailed, setAutomaticResetFailed] = useState(false);
    const [geoMessage, setGeoMessage] = useState("");
    const requestEpoch = useRef(0);
    const detectDeviceTimeZone = timeZoneProvider || (() => {
        try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ""; }
        catch { return ""; }
    });
    const [deviceTimeZone, setDeviceTimeZone] = useState(detectDeviceTimeZone);

    useEffect(() => () => {
        requestEpoch.current += 1;
    }, []);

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
        if (!active || manual) return;
        let timeout: number | undefined;
        const update = () => {
            const nextZone = detectDeviceTimeZone();
            setDeviceTimeZone(nextZone);
            if (referenceMode === "automatic" && nextZone !== deviceTimeZone) {
                setPlace(cityForTimeZone(nextZone) || null);
            } else if (place?.id === "coordenadas-temporales" && nextZone !== deviceTimeZone) {
                setPlace((current) => current?.id === "coordenadas-temporales"
                    ? { ...current, timeZone: nextZone || "UTC" }
                    : current);
            }
            setNow(new Date(nowProvider().getTime()));
        };
        const schedule = () => {
            if (timeout !== undefined) window.clearTimeout(timeout);
            if (!place || !referenceDate) return;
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
    }, [active, manual, place, place?.timeZone, referenceDate && partsKey(referenceDate), nowProvider, timeZoneProvider, referenceMode, deviceTimeZone]);

    const invalidateGeolocation = () => {
        requestEpoch.current += 1;
        setGeolocationPending(false);
    };

    const activate = () => {
        if (active) {
            invalidateGeolocation();
            setActive(false);
            setCandidateCity(null);
            setCandidateSource(null);
            setCityPickerOpen(false);
            setGeoMessage("");
            setPlace(null);
            return;
        }
        const timeZone = detectDeviceTimeZone();
        const saved = loadSavedSolarCity();
        setDeviceTimeZone(timeZone);
        setCandidateCity(null);
        setCandidateSource(null);
        setCityPickerOpen(false);
        setGeoMessage("");
        if (saved) {
            setPlace(saved);
            setReferenceMode("saved");
        } else {
            setPlace(cityForTimeZone(timeZone) || null);
            setReferenceMode("automatic");
        }
        setAutomaticResetFailed(false);
        setNow(new Date(nowProvider().getTime()));
        setActive(true);
    };

    const openCityPicker = () => {
        invalidateGeolocation();
        setCandidateCity(null);
        setCandidateSource(null);
        setGeoMessage("");
        setCityPickerId(place?.id || "");
        setCitySearch("");
        setCityPickerOpen(true);
    };

    const chooseManualCity = (id: string) => {
        invalidateGeolocation();
        const city = cityById(id);
        setCityPickerId(city?.id || "");
        setCandidateCity(city || null);
        setCandidateSource(city ? "manual" : null);
        setGeoMessage("");
    };

    const useGeolocation = () => {
        invalidateGeolocation();
        setCityPickerOpen(false);
        setCandidateCity(null);
        setCandidateSource(null);
        setGeoMessage("");
        if (!navigator.geolocation) {
            setGeoMessage("Este navegador no ofrece geolocalización. Puedes elegir manualmente una ciudad.");
            return;
        }
        const request = requestEpoch.current;
        setGeolocationPending(true);
        setGeoMessage("El navegador puede pedir permiso. La ubicación precisa solo se usará para buscar una referencia pública cercana.");
        navigator.geolocation.getCurrentPosition(
            (position) => {
                if (request !== requestEpoch.current) return;
                setGeolocationPending(false);
                const latitude = position.coords.latitude;
                const longitude = position.coords.longitude;
                const match = nearestReferenceCity(latitude, longitude, position.coords.accuracy);
                if (!match.ok) {
                    setGeoMessage(match.reason === "imprecise"
                        ? "La ubicación disponible no tiene precisión suficiente para sugerir una ciudad. Puedes elegir una manualmente."
                        : match.reason === "no-nearby-city"
                        ? "No encontramos una ciudad del catálogo suficientemente cercana. Puedes elegir una referencia manualmente."
                        : "El navegador devolvió datos de ubicación inválidos. Puedes elegir una ciudad manualmente.");
                    return;
                }
                // Keep only the public catalogue city. The device coordinates
                // are deliberately not copied into state, storage, or a URL.
                setCandidateCity(match.city);
                setCandidateSource("detected");
                setCityPickerOpen(false);
                setGeoMessage(`Referencia pública cercana: ${match.city.label} (aproximada, a unos ${Math.round(match.distanceKm)} km). Confirma para usar sus coordenadas públicas.`);
            },
            (error) => {
                if (request !== requestEpoch.current) return;
                setGeolocationPending(false);
                const message = error.code === error.PERMISSION_DENIED
                    ? "No se concedió permiso de ubicación. La referencia actual no cambia; puedes elegir otra ciudad."
                    : error.code === error.POSITION_UNAVAILABLE
                    ? "El navegador no pudo determinar la ubicación. La referencia actual no cambia; puedes elegir otra ciudad."
                    : "La solicitud de ubicación excedió el tiempo de espera. La referencia actual no cambia; puedes elegir otra ciudad.";
                setGeoMessage(message);
            },
            { enableHighAccuracy: false, maximumAge: 60_000, timeout: 12_000 }
        );
    };

    const confirmCandidate = () => {
        if (!candidateCity) return;
        invalidateGeolocation();
        const saved = saveSolarCity(candidateCity.id);
        setPlace(candidateCity);
        setReferenceMode(saved ? "saved" : "temporary");
        setAutomaticResetFailed(false);
        setCityPickerOpen(false);
        setCandidateCity(null);
        setGeoMessage(saved
            ? `Se guardó la referencia de ${candidateCity.label} en este dispositivo. Solo se guarda el identificador público de la ciudad.`
            : `Se usará ${candidateCity.label} durante esta sesión; el almacenamiento local no está disponible.`);
        setCandidateSource(null);
    };

    const cancelCandidate = () => {
        invalidateGeolocation();
        setCandidateCity(null);
        setCandidateSource(null);
        setGeoMessage("");
    };

    const restoreAutomaticReference = () => {
        invalidateGeolocation();
        const removedSavedPreference = clearSavedSolarCity();
        setAutomaticResetFailed(!removedSavedPreference);
        const timeZone = detectDeviceTimeZone();
        setDeviceTimeZone(timeZone);
        setReferenceMode("automatic");
        setPlace(cityForTimeZone(timeZone) || null);
        setCandidateCity(null);
        setCandidateSource(null);
        setCityPickerOpen(false);
        setGeoMessage(!removedSavedPreference
            ? "Se usa la sugerencia de zona horaria durante esta sesión, pero no se pudo borrar la preferencia guardada; podría reaparecer al recargar. Puedes volver a intentar el restablecimiento."
            : cityForTimeZone(timeZone)
            ? "Se recuperó la sugerencia aproximada de la zona horaria; esta zona no identifica tu ubicación real."
            : "No hay una referencia automática fiable para esta zona. Elige una ciudad manualmente.");
    };

    const cancelCityPicker = () => {
        invalidateGeolocation();
        setCityPickerOpen(false);
        setCoordinatesOpen(false);
        setCandidateCity(null);
        setCandidateSource(null);
        setGeoMessage("");
    };

    const applyTemporaryCoordinates = (event: React.FormEvent) => {
        event.preventDefault();
        const latitude = Number(latitudeText);
        const longitude = Number(longitudeText);
        if (!latitudeText.trim() || !longitudeText.trim() || !Number.isFinite(latitude) || !Number.isFinite(longitude)
            || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) {
            setCoordinateError("Introduce una latitud entre −90 y 90 y una longitud entre −180 y 180.");
            return;
        }
        invalidateGeolocation();
        const timeZone = deviceTimeZone || "UTC";
        setPlace({
            id: "coordenadas-temporales",
            label: "Coordenadas elegidas manualmente (solo esta sesión)",
            latitude,
            longitude,
            timeZone,
            aliases: [],
        });
        setReferenceMode("temporary");
        setCityPickerOpen(false);
        setCoordinatesOpen(false);
        setCandidateCity(null);
        setCandidateSource(null);
        setCoordinateError("");
        setGeoMessage("Estas coordenadas se usan solo en memoria durante esta sesión; no se guardan ni se incluyen en enlaces.");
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
            <button type="button" className="day-start-toggle" aria-expanded={active} aria-controls="day-start-content" onClick={activate}>
                {active ? "Desactivar experiencia" : "Explorar el comienzo del día"}
            </button>
        </div>
        <a className="day-start-guide-link" href="#guia/7">Leer la explicación ampliada en la Guía ↗</a>
        {active && <div id="day-start-content" className="day-start-content">
            <p className="day-start-method-note">Es una simulación didáctica con el cielo terrestre de la referencia elegida, no una ubicación geográfica real de la Tierra Media. Usa estimaciones de salida y puesta del Sol; el horizonte local puede cambiar los horarios. La fecha civil principal del Almanaque sigue siendo la del dispositivo.</p>
            <div className="day-start-reference">
                {place ? <p className="day-start-reference-summary">
                    <strong>Referencia solar: {place.label}{referenceMode === "temporary" ? " (temporal)" : " (aproximada)"}.</strong>{" "}
                    {referenceMode === "automatic"
                        ? `Detectamos tu zona horaria (${deviceTimeZone}), pero esto no indica tu ubicación real. Si deseas ajustar los horarios solares a tu ciudad, puedes permitir que el Almanaque la detecte.`
                        : referenceMode === "saved"
                        ? "Esta ciudad confirmada está guardada solo en este dispositivo; no guardamos la ubicación precisa."
                        : "Esta referencia solo se usa en esta sesión y no se guarda ni se comparte."}
                </p> : <p className="day-start-reference-summary"><strong>No hay una referencia automática fiable para la zona horaria detectada.</strong> Elige una ciudad del catálogo; no suponemos que estés en Ciudad de México.</p>}
                <div className="day-start-location-actions">
                    <button type="button" className="day-start-location-button" onClick={useGeolocation}>Detectar mi ciudad</button>
                    <button type="button" className="day-start-location-button" onClick={openCityPicker}>Elegir otra ciudad</button>
                    {(referenceMode !== "automatic" || automaticResetFailed) && <button type="button" className="day-start-clear-button" onClick={restoreAutomaticReference}>Recuperar referencia automática</button>}
                    {referenceMode === "automatic" && place && <span className="day-start-zone">Zona horaria usada solo para sugerir: <strong>{deviceTimeZone}</strong>.</span>}
                </div>
            </div>
            {cityPickerOpen && <div className="day-start-city-picker">
                <label htmlFor="day-start-city-search">Buscar ciudad</label>
                <input id="day-start-city-search" type="search" value={citySearch} onChange={(event) => { setCitySearch(event.currentTarget.value); setCityPickerId(""); setCandidateCity(null); setCandidateSource(null); }} placeholder="Ciudad o nombre alternativo" />
                <label htmlFor="day-start-city-select">Ciudad de referencia</label>
                <select id="day-start-city-select" value={cityPickerId} onChange={(event) => chooseManualCity(event.currentTarget.value)}>
                    <option value="">Selecciona una ciudad</option>
                    {searchSolarCities(citySearch).map((item) => <option key={item.id} value={item.id}>{item.label}{item.timeZone === deviceTimeZone ? " · coincide con tu zona horaria" : ""}</option>)}
                </select>
                <button type="button" className="day-start-location-button" disabled={!candidateCity || candidateSource !== "manual"} onClick={confirmCandidate}>Confirmar ciudad</button>
                <button type="button" className="day-start-clear-button" onClick={() => { invalidateGeolocation(); setCoordinatesOpen((open) => !open); setCandidateCity(null); setCandidateSource(null); setCityPickerId(""); setCoordinateError(""); }}>Introducir coordenadas solo esta sesión</button>
                {coordinatesOpen && <form className="day-start-coordinates" onSubmit={applyTemporaryCoordinates} noValidate>
                    <p>Las coordenadas se conservarán únicamente en la memoria de esta página; no se guardarán ni se compartirán. Se mostrarán las horas en la zona del dispositivo ({deviceTimeZone || "UTC"}).</p>
                    <label>Latitud<input type="number" step="any" min="-90" max="90" value={latitudeText} onChange={(event) => setLatitudeText(event.currentTarget.value)} /></label>
                    <label>Longitud<input type="number" step="any" min="-180" max="180" value={longitudeText} onChange={(event) => setLongitudeText(event.currentTarget.value)} /></label>
                    <button type="submit" className="day-start-location-button">Usar temporalmente</button>
                    {coordinateError && <p className="day-start-error" role="alert">{coordinateError}</p>}
                </form>}
                <button type="button" className="day-start-clear-button" onClick={cancelCityPicker}>Cancelar</button>
            </div>}
            <p className="day-start-device-date">Hoy en el dispositivo: <strong>{civilDate(civilDateFromParts(today))}</strong>. La referencia solar no cambia esta fecha.</p>
            {geolocationPending && <p className="day-start-feedback" role="status">Esperando respuesta del navegador; no se comparte ninguna ubicación.</p>}
            {geoMessage && <p className="day-start-feedback" role="status">{geoMessage}</p>}
            {candidateCity && candidateSource === "detected" && <div className="day-start-city-confirmation" role="group" aria-label="Confirmación de ciudad detectada">
                <p><strong>¿Usar {candidateCity.label}?</strong> Para calcular se usarán las coordenadas públicas de referencia de esa ciudad; las coordenadas originales del dispositivo se descartan.</p>
                <button type="button" className="day-start-location-button" onClick={confirmCandidate}>Confirmar ciudad y guardar</button>
                <button type="button" className="day-start-clear-button" onClick={cancelCandidate}>Cancelar</button>
            </div>}
            {place && <>
                <p className="day-start-place-line"><strong>{place.label}</strong>{referenceMode === "temporary" ? " · referencia temporal" : " · referencia de ciudad aproximada"} · zona horaria de referencia: <code>{place.timeZone}</code>. Hora en esa zona: {formatDateAt(now, place.timeZone)} · {formatClockAt(now, place.timeZone)}. La zona horaria no identifica por sí sola tu ciudad.</p>
                <p className="day-start-base-note">Fecha civil común para esta simulación: <strong>{formatDateAt(now, place.timeZone)}</strong>. La referencia elegida determina el cielo y la fecha civil; los resultados usan la sincronización activa —{activeModelDescription(options)}—. Son equivalencias modernas, no una datación gregoriana fijada por Tolkien.</p>
            </>}
            {manual ? <aside className="day-start-manual-note" role="note">
                <strong>Consulta manual activa.</strong> La fecha que elegiste en los almanaques permanece intacta. Esta simulación depende del tiempo real y está pausada mientras la consulta sea manual.
                {onReturnToToday && <button type="button" className="text-button" onClick={onReturnToToday}>Volver a Hoy para activar el seguimiento</button>}
            </aside> : !place ? <p className="day-start-empty">Elige otra ciudad o solicita permiso para recibir una sugerencia basada en una población cercana del catálogo local.</p> : <>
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
