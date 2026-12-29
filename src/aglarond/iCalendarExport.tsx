import React, { useMemo, useState } from "react";
import type { CalendarDate } from "../Utils";
import { fullYearDate, getNextDate } from "../Utils";
import {
    Names,
    Options,
    System,
    civilDate,
    dayLabel,
    defaults,
    getCalendar,
    rivendellSchemes,
    setRivendellScheme,
    setShireScheme,
    shireSchemes,
    systems,
} from "./calendar";
import { RivendellRulesEnum } from "../RivendellReckoning";

const EXPORTABLE_MIN_YEAR = 1;
// A full-year event on 9999-12-31 needs an exclusive DTEND in year 10000,
// outside the four-digit civil date format accepted by this exporter.
const EXPORTABLE_MAX_YEAR = 9998;

export interface CalendarExportEvent {
    system: System;
    civilDate: Date;
    internalYear: number;
    entry: CalendarDate;
    label: string;
}

export interface ICalendarExportProps {
    /** The Taller's current civil query, used only as the initial export year. */
    date?: Date;
    /** Current main preferences; changes inside this tool remain local. */
    options?: Options;
    /** Current editorial naming choice. */
    names?: Names;
    /** Opens a preview date in the parent calendar without persisting these local options. */
    onOpenDate?: (date: Date, system: System, options: Options, names: Names) => void;
}

const pad = (value: number, width = 2) => String(value).padStart(width, "0");

function civilDateKey(date: Date): string {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function formatIcsDate(date: Date): string {
    const year = date.getFullYear();
    if (year < EXPORTABLE_MIN_YEAR || year > 9999) {
        throw new RangeError("iCalendar solo admite aquí fechas gregorianas de los años 0001 a 9999.");
    }
    return `${pad(year, 4)}${pad(date.getMonth() + 1)}${pad(date.getDate())}`;
}

function formatIcsTimestamp(date: Date): string {
    if (!Number.isFinite(date.getTime())) throw new RangeError("La fecha de exportación no es válida.");
    const year = date.getUTCFullYear();
    if (year < 0 || year > 9999) throw new RangeError("No se pudo crear una marca de tiempo iCalendar válida.");
    return `${pad(year, 4)}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`;
}

/** RFC 5545 TEXT escaping. */
export function escapeICalendarText(value: string): string {
    return value
        .replace(/\\/g, "\\\\")
        .replace(/\r\n|\r|\n/g, "\\n")
        .replace(/,/g, "\\,")
        .replace(/;/g, "\\;");
}

/** Fold an iCalendar content line at 75 UTF-8 octets without splitting a code point. */
export function foldICalendarLine(line: string): string {
    const encoder = new TextEncoder();
    const chunks: string[] = [];
    let current = "";
    let octets = 0;
    for (const character of line) {
        const width = encoder.encode(character).length;
        if (octets + width > 75) {
            chunks.push(current);
            current = ` ${character}`;
            octets = 1 + width;
        } else {
            current += character;
            octets += width;
        }
    }
    chunks.push(current);
    return chunks.join("\r\n");
}

function modelLabel(system: System, options: Options): string {
    if (system === "rivendell") {
        return options.rivendellSync >= 0 && options.rivendellSync < rivendellSchemes.length
            ? rivendellSchemes[options.rivendellSync]
            : `Origen personalizado · ${civilDate(options.rivendellEpoch)}`;
    }
    return options.shireSync >= 0 && options.shireSync < shireSchemes.length
        ? shireSchemes[options.shireSync]
        : `Origen personalizado · ${civilDate(options.shireEpoch)}`;
}

function rulesLabel(system: System, options: Options): string {
    if (system === "rivendell") {
        return options.rivendellRules === RivendellRulesEnum.REFORMED
            ? "reglas reformadas"
            : "reglas tradicionales";
    }
    return options.traditional
        ? "reglas tradicionales de días adicionales"
        : "reglas gregorianas de años intercalares";
}

function namingLabel(names: Names): string {
    return namingOptions.find((item) => item.value === names)?.label || names;
}

function configFingerprint(systemsToExport: System[], options: Options, names: Names): string {
    const dateParts = (date: Date) => `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
    const source = [
        [...systemsToExport].sort().join(","),
        names,
        options.shireSync,
        dateParts(options.shireEpoch),
        options.rivendellSync,
        dateParts(options.rivendellEpoch),
        options.traditional ? "traditional" : "gregorian",
        options.rivendellRules,
    ].join("|");
    let hash = 0x811c9dc5;
    for (let index = 0; index < source.length; index += 1) {
        hash ^= source.charCodeAt(index);
        hash = Math.imul(hash, 0x01000193);
    }
    return (hash >>> 0).toString(16).padStart(8, "0");
}

/**
 * Collects a civil year's dates from the actual calendar adapter. Reading the
 * calendar anchored at both boundaries also handles a legendarium year that
 * begins or ends partway through the Gregorian year.
 */
export function calendarExportEvents(
    civilYear: number,
    selectedSystems: System[],
    options: Options,
    names: Names
): CalendarExportEvent[] {
    if (!Number.isInteger(civilYear) || civilYear < EXPORTABLE_MIN_YEAR || civilYear > EXPORTABLE_MAX_YEAR) {
        throw new RangeError(`El año gregoriano debe estar entre ${EXPORTABLE_MIN_YEAR} y ${EXPORTABLE_MAX_YEAR}.`);
    }
    if (!selectedSystems.length) return [];

    const uniqueSystems = [...new Set(selectedSystems)];
    const result: CalendarExportEvent[] = [];
    uniqueSystems.forEach((system) => {
        const byDate = new Map<string, CalendarExportEvent>();
        [fullYearDate(civilYear, 0, 1), fullYearDate(civilYear, 11, 31)].forEach((boundary) => {
            const calendar = getCalendar(boundary, system, options);
            calendar.dates.forEach((entry) => {
                if (entry.gregorian.getFullYear() !== civilYear) return;
                const label = dayLabel(entry, system, names);
                byDate.set(civilDateKey(entry.gregorian), {
                    system,
                    civilDate: new Date(entry.gregorian),
                    internalYear: calendar.year,
                    entry,
                    label,
                });
            });
        });
        result.push(...byDate.values());
    });

    return result.sort((a, b) =>
        a.civilDate.getTime() - b.civilDate.getTime()
        || a.system.localeCompare(b.system)
    );
}

function eventUid(event: CalendarExportEvent, fingerprint: string): string {
    const key = civilDateKey(event.civilDate).replace(/-/g, "");
    return `aglarond-${fingerprint}-${event.system}-${key}@almanaque.aglarond`;
}

/** Creates a year-specific iCalendar file; it intentionally emits no yearly recurrence rules. */
export function createICalendarText(
    civilYear: number,
    selectedSystems: System[],
    options: Options,
    names: Names,
    generatedAt = new Date()
): string {
    const events = calendarExportEvents(civilYear, selectedSystems, options, names);
    if (events.length === 0) throw new RangeError("Selecciona por lo menos un cómputo para exportar.");
    const timestamp = formatIcsTimestamp(generatedAt);
    const fingerprint = configFingerprint(selectedSystems, options, names);
    const lines = [
        "BEGIN:VCALENDAR",
        "PRODID:-//Aglarond//Almanaque de Aglarond 1.0//ES-MX",
        "VERSION:2.0",
        "CALSCALE:GREGORIAN",
        "METHOD:PUBLISH",
        `X-WR-CALNAME:${escapeICalendarText(`Almanaque de Aglarond · ${civilYear}`)}`,
        "X-WR-CALDESC:Equivalencias gregorianas calculadas para un año y una configuración concretos. No se repiten automáticamente en años posteriores.",
    ];

    events.forEach((event) => {
        const systemName = systems.find((item) => item.id === event.system)?.short || event.system;
        const nextDay = getNextDate(event.civilDate);
        const special = typeof event.entry.day !== "number";
        const summary = `${systemName} · ${event.label}`;
        const description = [
            `Fecha interna: ${event.label}, año ${event.internalYear} del cómputo.`,
            `Equivalencia gregoriana calculada: ${civilDate(event.civilDate)}.`,
            `Modelo de sincronización: ${modelLabel(event.system, options)}.`,
            `Reglas: ${rulesLabel(event.system, options)}.`,
            `Nomenclatura: ${namingLabel(names)}.`,
            "La fecha gregoriana es una equivalencia según el modelo indicado; no es una fecha histórica universal establecida por Tolkien.",
            "Fuente del calendario: J. R. R. Tolkien, El Señor de los Anillos, Apéndice D. Cálculo: motor de Paul Sarando.",
            "Código original: https://github.com/psarando/shire-reckoning",
        ].join("\n");

        lines.push(
            "BEGIN:VEVENT",
            `UID:${eventUid(event, fingerprint)}`,
            `DTSTAMP:${timestamp}`,
            `DTSTART;VALUE=DATE:${formatIcsDate(event.civilDate)}`,
            `DTEND;VALUE=DATE:${formatIcsDate(nextDay)}`,
            `SEQUENCE:0`,
            "STATUS:CONFIRMED",
            `CATEGORIES:${special ? "Festividad" : "Calendario"},${systemName}`,
            `SUMMARY:${escapeICalendarText(summary)}`,
            `DESCRIPTION:${escapeICalendarText(description)}`,
            "TRANSP:TRANSPARENT",
            "END:VEVENT"
        );
    });

    lines.push("END:VCALENDAR");
    return `${lines.map(foldICalendarLine).join("\r\n")}\r\n`;
}

const namingOptions: Array<{ value: Names; label: string }> = [
    { value: "appendixD", label: "Edición en español · Apéndice D" },
    { value: "es", label: "Nombres traducidos para la interfaz" },
    { value: "original", label: "Nombres originales" },
    { value: "quenya", label: "Quenya" },
    { value: "sindarin", label: "Sindarin" },
    { value: "english", label: "Inglés" },
    { value: "bree", label: "Nombres de Bree" },
];

function isExportableYear(value: string): boolean {
    if (!/^-?\d+$/.test(value)) return false;
    const year = Number(value);
    return Number.isInteger(year) && year >= EXPORTABLE_MIN_YEAR && year <= EXPORTABLE_MAX_YEAR;
}

export function ICalendarExport({ date, options: initialOptions, names: initialNames, onOpenDate }: ICalendarExportProps) {
    const [yearText, setYearText] = useState(String(date?.getFullYear() ?? new Date().getFullYear()));
    const [selectedSystems, setSelectedSystems] = useState<System[]>(["shire"]);
    const [options, setOptions] = useState<Options>(() => initialOptions || defaults());
    const [names, setNames] = useState<Names>(() => initialNames || "appendixD");
    const [status, setStatus] = useState("");
    const validYear = isExportableYear(yearText);
    const year = Number(yearText);
    const selectedKey = selectedSystems.join("|");
    const events = useMemo(() => validYear
        ? calendarExportEvents(year, selectedSystems, options, names)
        : [], [validYear, year, selectedKey, options, names]);
    const preview = events.filter((event) => typeof event.entry.day !== "number").slice(0, 5);
    const icsText = useMemo(() => validYear && selectedSystems.length
        ? createICalendarText(year, selectedSystems, options, names)
        : "", [validYear, year, selectedKey, options, names]);

    const toggleSystem = (system: System) => {
        setStatus("");
        setSelectedSystems((current) => current.includes(system)
            ? current.filter((item) => item !== system)
            : [...current, system]);
    };

    const download = () => {
        if (!icsText) return;
        const blob = new Blob([new TextEncoder().encode(icsText)], { type: "text/calendar;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement("a");
        anchor.href = url;
        anchor.download = `almanaque-aglarond-${year}.ics`;
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
        URL.revokeObjectURL(url);
        setStatus("Archivo iCalendar descargado.");
    };

    const copy = async () => {
        if (!icsText || !navigator.clipboard?.writeText) {
            setStatus("La copia directa no está disponible en este navegador; descarga el archivo .ics.");
            return;
        }
        try {
            await navigator.clipboard.writeText(icsText);
            setStatus("Contenido iCalendar copiado.");
        } catch {
            setStatus("No se pudo copiar. Descarga el archivo .ics.");
        }
    };

    const setShireModel = (value: string) => {
        const index = Number(value);
        if (Number.isInteger(index) && index >= 0 && index < shireSchemes.length) {
            setOptions((current) => setShireScheme(current, index));
        }
    };
    const setRivendellModel = (value: string) => {
        const index = Number(value);
        if (Number.isInteger(index) && index >= 0 && index < rivendellSchemes.length) {
            setOptions((current) => setRivendellScheme(current, index));
        }
    };

    return (
        <section className="ical-export" aria-labelledby="ical-export-title">
            <header className="ical-export-header">
                <p className="eyebrow">INTEROPERABILIDAD · ARCHIVO .ICS</p>
                <h2 id="ical-export-title">Exporta un año de calendarios</h2>
                <p>Prepara eventos de día completo calculados para el año gregoriano elegido. El archivo conserva esta conversión concreta y no repite las fechas automáticamente en años posteriores.</p>
            </header>

            <div className="ical-export-controls">
                <label>
                    Año gregoriano
                    <input
                        type="number"
                        min={EXPORTABLE_MIN_YEAR}
                        max={EXPORTABLE_MAX_YEAR}
                        step="1"
                        value={yearText}
                        onChange={(event) => { setYearText(event.currentTarget.value); setStatus(""); }}
                        aria-describedby="ical-year-help"
                    />
                </label>
                <p id="ical-year-help" className="ical-help">La exportación admite años gregorianos 1–9998. Las fechas a. C. no se exportan porque no se representa aquí la numeración histórica en un archivo de fechas gregorianas.</p>

                <fieldset>
                    <legend>Cómputos que se incluirán</legend>
                    <div className="ical-system-options">
                        {systems.map((system) => (
                            <label key={system.id}>
                                <input
                                    type="checkbox"
                                    checked={selectedSystems.includes(system.id)}
                                    onChange={() => toggleSystem(system.id)}
                                />
                                {system.short}
                            </label>
                        ))}
                    </div>
                </fieldset>

                <div className="ical-model-controls">
                    <label>
                        Sincronización de la Comarca y Gondor
                        <select
                            value={options.shireSync === -1 ? "custom" : String(options.shireSync)}
                            onChange={(event) => setShireModel(event.currentTarget.value)}
                        >
                            {shireSchemes.map((scheme, index) => <option key={scheme} value={index}>{scheme}</option>)}
                            {options.shireSync === -1 && <option value="custom">Origen personalizado · {civilDate(options.shireEpoch)}</option>}
                        </select>
                    </label>
                    <label>
                        Reglas de intercalación de la Comarca y Gondor
                        <select
                            value={options.traditional ? "traditional" : "gregorian"}
                            onChange={(event) => setOptions((current) => ({ ...current, traditional: event.currentTarget.value === "traditional" }))}
                        >
                            <option value="gregorian">Reglas gregorianas</option>
                            <option value="traditional">Reglas tradicionales</option>
                        </select>
                    </label>
                    <label>
                        Sincronización de Rivendel
                        <select
                            value={options.rivendellSync === -1 ? "custom" : String(options.rivendellSync)}
                            onChange={(event) => setRivendellModel(event.currentTarget.value)}
                        >
                            {rivendellSchemes.map((scheme, index) => <option key={scheme} value={index}>{scheme}</option>)}
                            {options.rivendellSync === -1 && <option value="custom">Origen personalizado · {civilDate(options.rivendellEpoch)}</option>}
                        </select>
                    </label>
                    <label>
                        Reglas de intercalación de Rivendel
                        <select
                            value={options.rivendellRules}
                            onChange={(event) => {
                                const rivendellRules = event.currentTarget.value as RivendellRulesEnum;
                                setOptions((current) => ({ ...current, rivendellRules }));
                            }}
                        >
                            <option value={RivendellRulesEnum.TRADITIONAL}>Reglas tradicionales</option>
                            <option value={RivendellRulesEnum.REFORMED}>Reglas reformadas</option>
                        </select>
                    </label>
                    <label>
                        Nomenclatura
                        <select value={names} onChange={(event) => setNames(event.currentTarget.value as Names)}>
                            {namingOptions.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                        </select>
                    </label>
                </div>
                <p className="ical-active-model">
                    Cómputos seleccionados: {selectedSystems.length ? selectedSystems.map((id) => systems.find((item) => item.id === id)?.short).join(", ") : "ninguno"}. {selectedSystems.some((id) => id !== "rivendell") && `Comarca/Gondor: ${modelLabel("shire", options)}; ${rulesLabel("shire", options)}.`} {selectedSystems.includes("rivendell") && `Rivendel: ${modelLabel("rivendell", options)}; ${rulesLabel("rivendell", options)}.`}
                </p>
            </div>

            {!validYear && <p className="ical-error" role="alert">Escribe un año gregoriano entre 1 y 9998. El año 0 y las fechas a. C. requieren una convención histórica que iCalendar no expresa en esta herramienta.</p>}
            {validYear && !selectedSystems.length && <p className="ical-error" role="alert">Selecciona al menos un cómputo.</p>}

            {validYear && selectedSystems.length > 0 && (
                <section className="ical-preview" aria-labelledby="ical-preview-title">
                    <h3 id="ical-preview-title">Vista previa de días señalados</h3>
                    <p>Las fechas gregorianas de estas festividades se vuelven a calcular para {year} con el modelo y las reglas mostrados arriba.</p>
                    {preview.length ? (
                        <ul>
                            {preview.map((event) => (
                                <li key={`${event.system}-${civilDateKey(event.civilDate)}`}>
                                    <span><strong>{event.label}</strong> · {systems.find((item) => item.id === event.system)?.short}</span>
                                    <span>{civilDate(event.civilDate)} · año interno {event.internalYear}</span>
                                    {onOpenDate && <button type="button" onClick={() => onOpenDate(new Date(event.civilDate), event.system, options, names)}>Abrir en el almanaque</button>}
                                </li>
                            ))}
                        </ul>
                    ) : <p>No hay días intercalarios en la selección para este año; el archivo conserva los días ordinarios del cómputo.</p>}
                </section>
            )}

            <div className="ical-export-actions">
                <button type="button" onClick={download} disabled={!icsText}>Descargar .ics</button>
                <button type="button" onClick={copy} disabled={!icsText}>Copiar iCalendar</button>
                <span aria-live="polite">{status}</span>
            </div>
            <details className="ical-format-note">
                <summary>Qué contiene el archivo</summary>
                <p>Los eventos son de día completo y usan un fin exclusivo al día siguiente. Cada año exportado contiene fechas calculadas de nuevo; no se agregan repeticiones anuales. La fecha gregoriana es la equivalencia del modelo activo y se incluye junto con el año interno, la regla de intercalación y la nomenclatura.</p>
                <p>Este formato se ofrece para años gregorianos 1–9998. No se exportan años a. C.; no se convierten de forma silenciosa al año astronómico.</p>
            </details>
        </section>
    );
}

export default ICalendarExport;
