import React, { useEffect, useMemo, useState } from "react";
import { fullYearDate } from "../Utils";
import { Calendar, CalendarDate } from "../Utils";
import {
    civilDate,
    civilMonths,
    dayLabel,
    Names,
    Options,
    rivendellSchemes,
    shireSchemes,
    setShireScheme,
    getCalendar,
    selectedDay,
    System,
    systems,
} from "./calendar";
import { CalendarIcon } from "./CalendarPresentation";
import {
    civilDateLabel,
    civilEfemerides,
    dailyCivilCommemorationsForDate,
    dailyStoryForDate,
    EfemerideOccurrence,
    occurrencesForCivilYear,
    StoryOccurrence,
    storyEfemerides,
} from "./ephemerides";
import { CivilDateParts, DateQueryMode, civilDateFromParts } from "./today";
import { ToastCountdown } from "./ToastCountdown";
import { ShareQueryControl } from "./ShareQueryControl";
import { ShareableCalendarState } from "./shareQuery";
import DayStartExperience from "./DayStartExperience";

type CalendarResult = {
    system: (typeof systems)[number];
    cal: Calendar;
    day: CalendarDate;
};

interface DateFormProps {
    date: Date;
    today: CivilDateParts;
    mode: DateQueryMode;
    day: string;
    month: string;
    year: string;
    error: string;
    onDayChange: (value: string) => void;
    onMonthChange: (value: string) => void;
    onYearChange: (value: string) => void;
    onSubmit: (event: React.FormEvent) => void;
    onToday: () => void;
    idPrefix: string;
}

export function QueryDateForm(props: DateFormProps) {
    const errorId = `${props.idPrefix}-date-error`;
    return <section className="consultation" aria-label="Consultar una fecha">
        <div>
            <span className="eyebrow">El punto de partida</span>
            <h2>Elige un día de nuestro calendario</h2>
            <p className="date-mode-status" aria-live="polite">
                {props.mode === "today" ? <><strong>Hoy · seguimiento activo.</strong> La fecha local se actualiza al cambiar de día.</> : <><strong>Consulta manual.</strong> Hoy es {civilDate(civilDateFromParts(props.today))}; tu consulta permanece fija hasta elegir otra fecha o pulsar Hoy.</>}
            </p>
        </div>
        <form onSubmit={props.onSubmit}>
            <label>Día<input name="day" type="number" value={props.day} onChange={(event) => props.onDayChange(event.target.value)} required aria-describedby={props.error ? errorId : undefined}/></label>
            <label>Mes<select name="month" value={props.month} onChange={(event) => props.onMonthChange(event.target.value)}>{civilMonths.map((name, index) => <option key={index} value={index}>{name}</option>)}</select></label>
            <label>Año<input name="year" type="number" value={props.year} onChange={(event) => props.onYearChange(event.target.value)} required aria-describedby={props.error ? errorId : undefined}/></label>
            <button className="primary-button" type="submit">Consultar <span aria-hidden="true">→</span></button>
            <button type="button" className="today-button" aria-pressed={props.mode === "today"} onClick={props.onToday}>Hoy</button>
        </form>
        {props.error && <p className="form-error" id={errorId} role="alert">{props.error}</p>}
    </section>;
}

function syncLabels(system: System, options: Options) {
    if (system === "shire" || system === "kings" || system === "stewards" || system === "new") {
        const label = options.shireSync >= 0 ? shireSchemes[options.shireSync] : "Origen personalizado";
        return `${label} · reglas ${options.traditional ? "tradicionales" : "gregorianas"}`;
    }
    const label = options.rivendellSync >= 0 ? rivendellSchemes[options.rivendellSync] : "Origen personalizado";
    return `${label} · reglas ${options.rivendellRules === "traditional" ? "tradicionales" : "reformadas"}`;
}

function StoryEventCard({ occurrence, model, year }: { occurrence: StoryOccurrence; model: string; year: number }) {
    return <article className="ephemeris-card story-event-card">
        <div className="ephemeris-card-heading"><span className="eyebrow">En el relato · {occurrence.event.year}</span><div className="ephemeris-badges">
            {occurrence.event.dateEvidence === "approximate" && <span className="date-evidence-label">Correspondencia aproximada</span>}
            {occurrence.event.dateEvidence === "inferred" && <span className="date-evidence-label">Fecha inferida</span>}
            {occurrence.event.spoilers && <span className="spoiler-label">Contiene spoilers</span>}
        </div></div>
        <h3>{occurrence.event.title}</h3>
        <p>{occurrence.event.description}</p>
        <dl className="ephemeris-facts">
            <div><dt>Fecha interna · Cómputo de la Comarca</dt><dd>{occurrence.calendarLabel}</dd></div>
            <div><dt>Equivalencia gregoriana · {year}</dt><dd>{occurrence.calendarLabel} → {civilDateLabel(occurrence.date)}</dd></div>
            <div><dt>Modelo</dt><dd>{model}</dd></div>
            <div><dt>Fuente</dt><dd>{occurrence.event.source}</dd></div>
        </dl>
        <p className="ephemeris-note">{occurrence.event.note} El acontecimiento narrativo ocurrió en el año interno indicado; una proyección anual no significa que vuelva a suceder.</p>
    </article>;
}

function civilCategoryLabel(category: "community" | "tolkien-life" | "publication"): string {
    if (category === "tolkien-life") return "Vida de J. R. R. Tolkien";
    if (category === "publication") return "Primera publicación · aniversario";
    return "Conmemoración de la comunidad";
}

function CivilEventCard({ occurrence, year }: { occurrence: Extract<EfemerideOccurrence, { kind: "community" }>; year: number }) {
    const { event } = occurrence;
    const elapsed = occurrence.yearsElapsed;
    return <article className="ephemeris-card community-event-card">
        <span className="eyebrow">{civilCategoryLabel(event.category)}</span>
        <h3>{event.title}</h3>
        <p>{event.description}</p>
        <dl className="ephemeris-facts">
            <div><dt>Fecha gregoriana fija · {year}</dt><dd>{civilDateLabel(occurrence.date)}</dd></div>
            {event.originYear !== undefined && <div><dt>Fecha original</dt><dd>{civilDateLabel(fullYearDate(event.originYear, event.month, event.day))}</dd></div>}
            {elapsed !== undefined && <div><dt>Tiempo transcurrido</dt><dd>{elapsed === 0 ? "Este año coincide con la fecha de origen." : `${elapsed} ${elapsed === 1 ? "año" : "años"} desde ${event.category === "publication" ? "la primera publicación" : "el acontecimiento"}.`}</dd></div>}
            {event.localTime && <div><dt>Hora del brindis</dt><dd>{String(event.localTime.hour).padStart(2, "0")}:{String(event.localTime.minute).padStart(2, "0")} según la hora local de cada participante.</dd></div>}
            <div><dt>Relación con los cómputos</dt><dd>Fecha gregoriana anual fija, independiente de las sincronizaciones, las reglas y el hemisferio elegidos para los calendarios de la Tierra Media.</dd></div>
        </dl>
        <p className="ephemeris-note">{event.source} <a href={event.sourceHref} target="_blank" rel="noopener noreferrer">Consultar la fuente <span aria-hidden="true">↗</span><span className="sr-only"> (abre una pestaña nueva)</span></a>{event.additionalSources?.map((source) => <React.Fragment key={source.href}> · <a href={source.href} target="_blank" rel="noopener noreferrer">{source.label}<span aria-hidden="true"> ↗</span><span className="sr-only"> (abre una pestaña nueva)</span></a></React.Fragment>)}</p>
    </article>;
}

function occurrenceRenderKey(occurrence: EfemerideOccurrence): string {
    const date = occurrence.date;
    return `${occurrence.event.id}-${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
}

interface PageCommonProps extends DateFormProps {
    date: Date;
    timeZone: string;
    options: Options;
    names: Names;
    results: CalendarResult[];
    activeSystem: System;
    onOpenCalendar: (system?: System) => void;
    onOptionsChange: (options: Options) => void;
    onChooseSystem: (system: System) => void;
    navigate: (page: string) => void;
    shareState?: ShareableCalendarState;
    shareError?: boolean;
}

export function HomePage(props: PageCommonProps) {
    const [showSouthern, setShowSouthern] = useState(false);
    const homeDate = useMemo(() => civilDateFromParts(props.today), [props.today.year, props.today.month, props.today.day]);
    const homeResults = useMemo(() => systems.map((system) => {
        const cal = getCalendar(homeDate, system.id, props.options);
        return { system, cal, day: selectedDay(cal, homeDate) };
    }), [homeDate, props.options]);
    const civilDaily = useMemo(() => dailyCivilCommemorationsForDate(homeDate), [homeDate]);
    const dailyStory = useMemo(() => dailyStoryForDate(homeDate, props.options, props.names), [homeDate, props.options, props.names]);
    const storyToday = dailyStory.onDate;
    const civilToday = civilDaily.onDate;
    const civilUpcoming = civilDaily.next;
    const upcoming = dailyStory.next;
    const model = syncLabels("shire", props.options);
    const comparisonScheme = props.options.shireSync === 3 ? 1 : 3;
    const comparisonName = shireSchemes[comparisonScheme];
    const comparisonResults = useMemo(() => {
        if (!showSouthern) return [];
        const comparisonOptions = setShireScheme(props.options, comparisonScheme);
        return systems
            .filter((entry) => entry.id !== "rivendell")
            .map((entry) => {
                const cal = getCalendar(homeDate, entry.id, comparisonOptions);
                return { system: entry, cal, day: selectedDay(cal, homeDate) };
            });
    }, [homeDate, props.options, showSouthern, comparisonScheme]);
    const shireToday = homeResults.find((result) => result.system.id === "shire");
    const rivendellToday = homeResults.find((result) => result.system.id === "rivendell");
    const stewardsToday = homeResults.find((result) => result.system.id === "stewards");
    const otherGondorResults = (["kings", "new"] as const)
        .map((id) => homeResults.find((result) => result.system.id === id))
        .filter((result): result is CalendarResult => !!result);
    const renderCalendarCard = (result: CalendarResult, compact = false, displayLabel?: string) => <button
        key={result.system.id}
        className={`home-calendar-card${compact ? " is-compact" : ""} ${props.activeSystem === result.system.id ? "is-active" : ""}`}
        type="button"
        aria-label={`Abrir Calendarios: ${result.system.short}, ${dayLabel(result.day, result.system.id, props.names)}, año ${result.cal.year.toLocaleString("es-MX", { useGrouping: false })}`}
        onClick={() => props.onOpenCalendar(result.system.id)}>
        <span className="home-calendar-card-top"><CalendarIcon system={result.system.id}/><span>{displayLabel || result.system.short}</span></span>
        <strong>{dayLabel(result.day, result.system.id, props.names)}</strong>
        <span className="home-calendar-year">Año {result.cal.year.toLocaleString("es-MX", { useGrouping: false })}</span>
        {result.system.id === "stewards" && !compact && <span className="home-calendar-model home-gondor-active-model">Cómputo de los Senescales</span>}
        {result.system.id === "shire" && result.day.month === 1 && result.day.day === 30 && <span className="home-calendar-model">30 de Solmath es un día del calendario de la Comarca, no una fecha gregoriana.</span>}
    </button>;
    return <div className="daily-home">
        <section className="home-hero">
            <ToastCountdown />
            <div className="home-hero-copy">
                <div className="home-hero-intro">
                    <h1>¿Qué día es hoy en la Tierra Media?</h1>
                </div>
                <div className="home-hero-today">
                    <div className="home-device-date">
                        <span>Hoy en nuestro calendario</span>
                        <strong>{civilDate(homeDate)}</strong>
                    </div>
                    <button type="button" className="text-button home-consult-link" onClick={() => props.onOpenCalendar()}>Consultar otra fecha ↗</button>
                </div>
            </div>
            <section className="home-calendars" aria-label="Equivalencias de hoy en los calendarios de la Tierra Media">
                <div className="home-calendar-grid">
                    {shireToday && <section className="home-calendar-group" aria-label="En la Comarca">
                        {renderCalendarCard(shireToday, false, "En la Comarca")}
                    </section>}
                    {rivendellToday && <section className="home-calendar-group" aria-label="En Rivendel">
                        {renderCalendarCard(rivendellToday, false, "En Rivendel")}
                    </section>}
                    {stewardsToday && <section className="home-calendar-group home-calendar-group-gondor" aria-label="En Gondor">
                        {renderCalendarCard(stewardsToday, false, "En Gondor")}
                        <details className="home-gondor-alternatives">
                            <summary>Ver Reyes y Nuevo Cómputo</summary>
                            <div className="home-gondor-alternative-list">
                                {otherGondorResults.map((result) => renderCalendarCard(result, true, result.system.id === "kings" ? "Cómputo de los Reyes" : "Nuevo Cómputo"))}
                            </div>
                        </details>
                    </section>}
                </div>
            </section>
        </section>

        <section className="home-calendars-details" aria-label="Opciones de consulta calendárica">
            <details className="home-sync-details">
                <summary>¿Cómo se calculan estas fechas?</summary>
                <div>
                    <p>La Comarca y los cómputos de Gondor usan <strong>{model}</strong>. Rivendel conserva su propia sincronización: <strong>{syncLabels("rivendell", props.options)}</strong>. Cambiar la sincronización desplaza las equivalencias con nuestro calendario; cambiar las reglas modifica cómo se cuentan los días adicionales. Ninguno de esos cambios altera las fechas internas del relato.</p>
                    <p>La comparación austral es voluntaria, aplica las mismas reglas activas y no se elige por país ni zona horaria. No cambia tus preferencias ni la fecha interna narrada.</p>
                    <a href="#guia/8">Leer la explicación en la Guía ↗</a>
                </div>
            </details>
            <div className="southern-comparison-control">
                <button type="button" className="text-button" aria-expanded={showSouthern} aria-controls="southern-comparison" onClick={() => setShowSouthern((value) => !value)}>
                    {showSouthern ? "Ocultar comparación de sincronización" : `Comparar con ${comparisonName}`}
                </button>
            </div>
            <section id="southern-comparison" className="southern-comparison" aria-label={`Comparación con ${comparisonName}`} hidden={!showSouthern}>
                <div className="southern-comparison-heading">
                    <span className="eyebrow">Una comparación opcional</span>
                    <h3>{comparisonName}</h3>
                    <p>Estas equivalencias se calculan con el contraste seleccionado y las reglas {props.options.traditional ? "tradicionales" : "gregorianas"}. No cambian la fecha interna del relato.</p>
                </div>
                <div className="southern-comparison-grid">
                    {comparisonResults.map((result) => <article key={result.system.id} className="home-calendar-card">
                        <span className="home-calendar-card-top"><CalendarIcon system={result.system.id}/><span>{result.system.short}</span></span>
                        <strong>{dayLabel(result.day, result.system.id, props.names)}</strong>
                        <span className="home-calendar-year">Año {result.cal.year.toLocaleString("es-MX", { useGrouping: false })}</span>
                        <span className="home-calendar-model">{comparisonName} · reglas {props.options.traditional ? "tradicionales" : "gregorianas"}</span>
                    </article>)}
                </div>
            </section>
        </section>

        <DayStartExperience
            today={props.today}
            manual={false}
            options={props.options}
            names={props.names}
            onReturnToToday={props.onToday}
        />

        <section className="home-daily-grid" aria-label="Efemérides de la Tierra Media y Tolkien y su legado para hoy">
            <article className="home-daily-panel">
                <span className="eyebrow">Efemérides de la Tierra Media</span>
                <h2>{storyToday.length ? "Una fecha que aparece en la historia" : "Sin efeméride narrativa para esta fecha"}</h2>
                {storyToday.length ? <>{storyToday.map((item) => <div className="home-event-summary" key={occurrenceRenderKey(item)}><strong>{item.event.title}</strong><span>{item.event.year} · {item.calendarLabel}</span><span>Proyección para {item.date.getFullYear()}: {civilDate(item.date)} · {model}</span></div>)}<p className="ephemeris-note">La coincidencia proyecta el día del calendario; el acontecimiento ocurrió en la Edad y el año internos indicados.</p></> : upcoming ? <p>La siguiente fecha del catálogo es <strong>{upcoming.event.title}</strong>, proyectada para {civilDate(upcoming.date)} con el modelo activo. Este calendario proyectado no implica que el acontecimiento ocurra de nuevo.</p> : <p>No hay una efeméride documentada en el catálogo para este período.</p>}
                <button type="button" className="text-button" onClick={() => props.navigate("efemerides")}>Explorar las efemérides ↗</button>
            </article>
            <article className="home-daily-panel community-panel">
                <span className="eyebrow">Tolkien y su legado</span>
                <h2>{civilToday.length ? "Una fecha para recordar" : civilUpcoming.length ? "La próxima fecha para recordar" : "Fechas de lectura, vida y publicaciones"}</h2>
                {civilToday.length
                    ? civilToday.map((item) => <div className="home-event-summary" key={occurrenceRenderKey(item)}><strong>{item.event.title}</strong><span>{civilCategoryLabel(item.event.category)} · {item.event.description}</span><span>Fecha gregoriana fija: {civilDate(item.date)}{item.yearsElapsed === undefined ? "" : ` · ${item.yearsElapsed} ${item.yearsElapsed === 1 ? "año" : "años"} desde el origen`}</span></div>)
                    : civilUpcoming.length
                        ? <>
                            <p>El siguiente día con una fecha de Tolkien o su legado es <strong>{civilDate(civilUpcoming[0].date)}</strong>.</p>
                            {civilUpcoming.map((item) => <div className="home-event-summary" key={occurrenceRenderKey(item)}><strong>{item.event.title}</strong><span>{civilCategoryLabel(item.event.category)} · {item.event.description}</span><span>Fecha gregoriana fija: {civilDate(item.date)}{item.yearsElapsed === undefined ? "" : ` · ${item.yearsElapsed} ${item.yearsElapsed === 1 ? "año" : "años"} desde el origen`}</span></div>)}
                        </>
                        : <p>No hay una fecha posterior registrada en el catálogo.</p>}
                <p className="ephemeris-note">Estas fechas de vida, publicación y comunidad siguen el calendario gregoriano y son independientes de las sincronizaciones de la Tierra Media.</p>
                <button type="button" className="text-button" onClick={() => props.navigate("efemerides")}>Ver el calendario de efemérides ↗</button>
            </article>
        </section>
        <div className="home-guide-links"><a href="#guia" onClick={(event) => { event.preventDefault(); props.navigate("guia"); }}>Aprende cómo funcionan los calendarios ↗</a><span>La introducción de Ororumer y la guía completa siguen disponibles en Calendarios y Guía.</span></div>
    </div>;
}

interface EphemeridesPageProps extends PageCommonProps {
    onOpenGuide: () => void;
}

export function EphemeridesPage(props: EphemeridesPageProps) {
    const [civilYearInput, setCivilYearInput] = useState(String(props.date.getFullYear()));
    const [criterion, setCriterion] = useState<"all" | "story" | "community" | "tolkien-life" | "publication">("all");
    const [eventId, setEventId] = useState("all");
    useEffect(() => setCivilYearInput(String(props.date.getFullYear())), [props.date.getFullYear()]);
    const parsedYear = Number(civilYearInput);
    const civilYear = civilYearInput.trim() !== "" && Number.isInteger(parsedYear) && parsedYear >= -275000 && parsedYear <= 275000
        ? parsedYear
        : props.date.getFullYear();
    const occurrences = useMemo(() => occurrencesForCivilYear(civilYear, props.options, props.names), [civilYear, props.options, props.names]);
    const activeModel = syncLabels("shire", props.options);
    const filtered = occurrences.filter((item) => {
        if (criterion === "story" && item.kind !== "story") return false;
        if (criterion !== "all" && criterion !== "story" && (item.kind !== "community" || item.event.category !== criterion)) return false;
        if (criterion === "community" && (item.kind !== "community" || item.event.category !== "community")) return false;
        if (eventId !== "all" && item.event.id !== eventId) return false;
        return true;
    });
    const modelIndex = props.options.shireSync;
    return <div className="ephemerides-page">
        <section className="ephemerides-intro">
            <span className="eyebrow">EFEMÉRIDES · RELATO, MODELO Y COMUNIDAD</span>
            <h1>Una historia, <em>varios calendarios.</em></h1>
            <p>Estas fechas ponen en diálogo la cronología interna de Tolkien, una equivalencia gregoriana calculada por el Almanaque y las conmemoraciones modernas. Cada capa tiene su propio significado. Las publicaciones se registran por su primera aparición británica en inglés, no por las fechas de sus traducciones al español.</p>
            <button type="button" className="text-button" onClick={props.onOpenGuide}>Leer la explicación sobre sincronizaciones en la Guía ↗</button>
        </section>
        <QueryDateForm {...props} idPrefix="ephemerides"/>
        {props.shareState && <ShareQueryControl state={props.shareState} initialError={props.shareError} />}
        <ToastCountdown mode="compact" />
        <section className="ephemeris-controls" aria-label="Filtros de efemérides">
            <label>Año gregoriano<input type="number" value={civilYearInput} onChange={(event) => setCivilYearInput(event.target.value)} aria-describedby="civil-year-help"/></label>
            <label>Tipo de fecha<select value={criterion} onChange={(event) => setCriterion(event.target.value as typeof criterion)}><option value="all">Todas</option><option value="story">Fechas del relato</option><option value="community">Conmemoraciones de la comunidad</option><option value="tolkien-life">Vida de J. R. R. Tolkien</option><option value="publication">Aniversarios de publicación</option></select></label>
            <label>Acontecimiento<select value={eventId} onChange={(event) => setEventId(event.target.value)}><option value="all">Todos los acontecimientos</option><optgroup label="En el relato">{storyEfemerides.map((event) => <option key={event.id} value={event.id}>{event.title}</option>)}</optgroup><optgroup label="Conmemoraciones de la comunidad">{civilEfemerides.filter((event) => event.category === "community").map((event) => <option key={event.id} value={event.id}>{event.title}</option>)}</optgroup><optgroup label="Vida de J. R. R. Tolkien">{civilEfemerides.filter((event) => event.category === "tolkien-life").map((event) => <option key={event.id} value={event.id}>{event.title}</option>)}</optgroup><optgroup label="Primeras publicaciones">{civilEfemerides.filter((event) => event.category === "publication").map((event) => <option key={event.id} value={event.id}>{event.title}</option>)}</optgroup></select></label>
            <label>Sincronización de Comarca y Gondor<select value={modelIndex} onChange={(event) => props.onOptionsChange(setShireScheme(props.options, Number(event.target.value)))}>{modelIndex < 0 && <option value={-1} disabled>Origen personalizado (actual)</option>}{shireSchemes.map((scheme, index) => <option key={scheme} value={index}>{scheme}</option>)}</select></label>
            <p className="ephemeris-active-model"><strong>Modelo activo:</strong> {activeModel}. La fecha del relato permanece fija; la equivalencia gregoriana cambia con el modelo.</p>
            <span className="sr-only" id="civil-year-help">Admite años negativos y el año cero con numeración astronómica.</span>
        </section>

        <section className="ephemeris-explanation-grid" aria-label="Cómo leer una efeméride">
            <article><span>A</span><h2>En el relato</h2><p>La fecha interna, el año y la Edad corresponden a la cronología de Tolkien. No dependen del lugar donde se encuentre quien consulta.</p></article>
            <article><span>B</span><h2>Según el modelo</h2><p>La equivalencia gregoriana se calcula para el año seleccionado. Es una proyección de consulta, no una fecha histórica establecida por Tolkien.</p></article>
            <article><span>C</span><h2>Conmemoración de la comunidad</h2><p>Fechas como el 25 de marzo y el 22 de septiembre se muestran aparte. Son días modernos de lectura o celebración, no conversiones automáticas.</p></article>
        </section>

        <section className="ephemeris-list" aria-labelledby="ephemeris-list-heading">
            <div className="section-title"><div><span className="eyebrow">Año gregoriano seleccionado · {civilYear}</span><h2 id="ephemeris-list-heading">Fechas para consultar</h2></div><span className="ephemeris-count">{filtered.length} {filtered.length === 1 ? "resultado" : "resultados"}</span></div>
            {filtered.length ? <div className="ephemeris-results">{filtered.map((item) => item.kind === "story" ? <StoryEventCard key={occurrenceRenderKey(item)} occurrence={item} year={civilYear} model={activeModel}/> : <CivilEventCard key={occurrenceRenderKey(item)} occurrence={item} year={civilYear}/>)}</div> : <p className="ephemeris-empty">No hay resultados para estos filtros en {civilYear}. Cambia el tipo de fecha o selecciona otro año.</p>}
        </section>
        <section className="lunar-sequence-card">
            <div className="ephemeris-card-heading"><span className="eyebrow">Cuaderno de Aglarond · itinerario de lectura</span><span className="spoiler-label">Puede incluir spoilers</span></div>
            <h2>«Bajo una misma Luna» no es una sola efeméride</h2>
            <p>Es una secuencia para releer capítulos relacionados y comparar las descripciones del relato con distintas reconstrucciones lunares. Las fechas y fases modernas dependen del modelo; la secuencia no afirma un único acontecimiento astronómico.</p>
            <button type="button" className="text-button" onClick={() => props.navigate("cuaderno/10")}>Abrir «Bajo una misma Luna» ↗</button>
        </section>
    </div>;
}
