import React from "react";
import { civilDateAt, formatClockAt, formatDateAt, SolarEvents } from "./solarTime";
import "./SolarCycleTimeline.css";

export interface SolarCycleTimelineProps {
    now: Date;
    timeZone: string;
    placeLabel: string;
    yesterday: SolarEvents;
    current: SolarEvents;
    tomorrow: SolarEvents;
    unavailableMessage?: string;
}

export interface SolarCycleTimelineModel {
    start: Date;
    sunset: Date;
    midnight: Date;
    nextSunrise: Date;
    nowPercent: number;
    sunsetPercent: number;
    midnightPercent: number;
    isDaylight: boolean;
}

function nextCivilDate(year: number, month: number, day: number): { year: number; month: number; day: number } {
    const date = new Date(0);
    date.setUTCHours(12, 0, 0, 0);
    date.setUTCFullYear(year, month, day + 1);
    return { year: date.getUTCFullYear(), month: date.getUTCMonth(), day: date.getUTCDate() };
}

/** Find the first instant after `after` whose local civil date is the next date. */
export function nextCivilMidnightAfter(after: Date, timeZone: string): Date | undefined {
    if (!(after instanceof Date) || !Number.isFinite(after.getTime())) return undefined;
    try {
        const current = civilDateAt(after, timeZone);
        const target = nextCivilDate(current.year, current.month, current.day);
        const compare = (instant: Date) => {
            const parts = civilDateAt(instant, timeZone);
            if (parts.year !== target.year) return Math.sign(parts.year - target.year);
            if (parts.month !== target.month) return Math.sign(parts.month - target.month);
            return Math.sign(parts.day - target.day);
        };
        let low = after.getTime();
        let high = low + 36 * 60 * 60 * 1000;
        for (let attempt = 0; compare(new Date(high)) < 0 && attempt < 4; attempt += 1) high += 24 * 60 * 60 * 1000;
        if (compare(new Date(high)) < 0) return undefined;
        // Search the civil-date boundary rather than assuming a 24-hour day.
        while (high - low > 1) {
            const middle = Math.floor((low + high) / 2);
            if (compare(new Date(middle)) >= 0) high = middle;
            else low = middle;
        }
        return new Date(high);
    } catch {
        return undefined;
    }
}

function validSolarDay(events: SolarEvents): events is SolarEvents & { sunrise: Date; sunset: Date } {
    return events.condition === "normal"
        && events.sunrise instanceof Date
        && Number.isFinite(events.sunrise.getTime())
        && events.sunset instanceof Date
        && Number.isFinite(events.sunset.getTime());
}

/**
 * Build one actual solar cycle from sunrise to the following sunrise. Event
 * fractions use elapsed instants, so a 23/25-hour DST day stays proportional.
 */
export function buildSolarCycleTimeline(
    now: Date,
    timeZone: string,
    yesterday: SolarEvents,
    current: SolarEvents,
    tomorrow: SolarEvents,
): SolarCycleTimelineModel | undefined {
    if (!(now instanceof Date) || !Number.isFinite(now.getTime()) || !validSolarDay(current)) return undefined;

    const beforeTodaysSunrise = now.getTime() < current.sunrise.getTime();
    const startDay = beforeTodaysSunrise ? yesterday : current;
    const endDay = beforeTodaysSunrise ? current : tomorrow;
    if (!validSolarDay(startDay) || !validSolarDay(endDay)) return undefined;

    const start = startDay.sunrise;
    const sunset = startDay.sunset;
    const nextSunrise = endDay.sunrise;
    const midnight = nextCivilMidnightAfter(start, timeZone);
    if (!midnight) return undefined;

    const startMs = start.getTime();
    const sunsetMs = sunset.getTime();
    const midnightMs = midnight.getTime();
    const endMs = nextSunrise.getTime();
    const nowMs = now.getTime();
    if (!(startMs < sunsetMs && sunsetMs < endMs)
        || !(startMs < midnightMs && midnightMs < endMs)
        || !(startMs <= nowMs && nowMs < endMs)) return undefined;

    const percent = (instant: number) => ((instant - startMs) / (endMs - startMs)) * 100;
    return {
        start,
        sunset,
        midnight,
        nextSunrise,
        nowPercent: Math.min(100, Math.max(0, percent(nowMs))),
        sunsetPercent: percent(sunsetMs),
        midnightPercent: percent(midnightMs),
        isDaylight: nowMs < sunsetMs,
    };
}

interface TimelineEvent {
    id: "sunrise" | "sunset" | "midnight" | "next-sunrise";
    title: string;
    detail: string;
    instant: Date;
    percent: number;
}

function SunGlyph() {
    return <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="4"/><path d="M12 1.8v3M12 19.2v3M1.8 12h3m14.4 0h3M4.8 4.8l2.1 2.1m10.2 10.2 2.1 2.1m0-14.4-2.1 2.1M6.9 17.1l-2.1 2.1"/></svg>;
}

function MoonGlyph() {
    return <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M19.4 15.2A8.5 8.5 0 0 1 8.8 4.6 8.6 8.6 0 1 0 19.4 15.2Z"/></svg>;
}

export function SolarCycleTimeline({ now, timeZone, placeLabel, yesterday, current, tomorrow, unavailableMessage }: SolarCycleTimelineProps) {
    const model = buildSolarCycleTimeline(now, timeZone, yesterday, current, tomorrow);
    if (!model) {
        return <div className="solar-cycle-unavailable" role="status">
            {unavailableMessage || "La línea del ciclo no está disponible para esta referencia o fecha. No hay una serie completa de amanecer, ocaso y medianoche que podamos mostrar sin inventar transiciones."}
        </div>;
    }

    let currentCivil: { year: number; month: number; day: number } | undefined;
    try { currentCivil = civilDateAt(now, timeZone); } catch { /* The model already rejected invalid zones. */ }
    const eventDate = (instant: Date) => {
        if (!currentCivil) return formatDateAt(instant, timeZone);
        const parts = civilDateAt(instant, timeZone);
        return parts.year === currentCivil.year && parts.month === currentCivil.month && parts.day === currentCivil.day
            ? undefined
            : formatDateAt(instant, timeZone);
    };
    const events: TimelineEvent[] = [
        { id: "sunrise", title: "Amanecer", detail: "Gondor", instant: model.start, percent: 0 },
        { id: "sunset", title: "Ocaso", detail: "Rivendel", instant: model.sunset, percent: model.sunsetPercent },
        { id: "midnight", title: "Medianoche", detail: "La Comarca*", instant: model.midnight, percent: model.midnightPercent },
        { id: "next-sunrise", title: "Próximo amanecer", detail: "Gondor", instant: model.nextSunrise, percent: 100 },
    ];
    const nowClock = formatClockAt(now, timeZone);
    const nowDate = eventDate(now);
    const nowLabel = `Ahora · ${nowClock}${nowDate ? ` · ${nowDate}` : ""}`;

    return <section className="solar-cycle" aria-label={`Ciclo ilustrativo del día en ${placeLabel}`}>
        <div className={`solar-cycle-track ${model.isDaylight ? "is-day" : "is-night"}`} aria-hidden="true">
            <span className="solar-cycle-day-fill" style={{ width: `${model.sunsetPercent}%` }}/>
            <span className="solar-cycle-night-fill" style={{ left: `${model.sunsetPercent}%`, width: `${100 - model.sunsetPercent}%` }}/>
            {events.map((event) => <span key={event.id} className={`solar-cycle-tick is-${event.id}`} style={{ left: `${event.percent}%` }}/>) }
            <span className="solar-cycle-now" style={{ left: `${model.nowPercent}%` }}>
                <span className="solar-cycle-now-label">{nowLabel}</span>
                <span className="solar-cycle-now-glyph">{model.isDaylight ? <SunGlyph/> : <MoonGlyph/>}</span>
            </span>
        </div>
        <p className="solar-cycle-sr-only">{nowLabel} en la referencia solar. La posición del indicador corresponde al tiempo transcurrido entre los amaneceres calculados.</p>
        <ol className="solar-cycle-events" aria-label="Momentos del ciclo">
            {events.map((event) => <li key={event.id} className={`solar-cycle-event is-${event.id}`} style={{ left: `${event.percent}%` }}>
                <span className="solar-cycle-event-copy">
                    <strong>{formatClockAt(event.instant, timeZone)}</strong>
                    <span className="solar-cycle-event-title">{event.title}</span>
                    <span className="solar-cycle-event-detail">{event.detail}</span>
                    {eventDate(event.instant) && <small>{eventDate(event.instant)}</small>}
                </span>
            </li>)}
        </ol>
    </section>;
}
