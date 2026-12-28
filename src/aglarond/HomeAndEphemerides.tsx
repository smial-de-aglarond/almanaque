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

function LocalClock({ timeZone }: { timeZone: string }) {
    const [now, setNow] = useState(() => new Date());
    useEffect(() => {
        const refresh = () => setNow(new Date());
        const timer = window.setInterval(refresh, 60_000);
        const onVisibilityChange = () => {
            if (document.visibilityState === "visible") refresh();
        };
        window.addEventListener("focus", refresh);
        window.addEventListener("pageshow", refresh);
        document.addEventListener("visibilitychange", onVisibilityChange);
        return () => {
            window.clearInterval(timer);
            window.removeEventListener("focus", refresh);
            window.removeEventListener("pageshow", refresh);
            document.removeEventListener("visibilitychange", onVisibilityChange);
        };
    }, []);
    return <span className="home-local-time" aria-label={`Hora local ${new Intl.DateTimeFormat("es-MX", { hour: "2-digit", minute: "2-digit" }).format(now)}; zona horaria ${timeZone}`}>
        {new Intl.DateTimeFormat("es-MX", { hour: "2-digit", minute: "2-digit" }).format(now)} · {timeZone}
    </span>;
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
            <div><dt>Proyección civil · {year}</dt><dd>{occurrence.calendarLabel} → {civilDateLabel(occurrence.date)}</dd></div>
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
            <div><dt>Fecha civil fija · {year}</dt><dd>{civilDateLabel(occurrence.date)}</dd></div>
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
    const occurrences = useMemo(() => occurrencesForCivilYear(props.date.getFullYear(), props.options, props.names), [props.date.getFullYear(), props.options, props.names]);
    const dateKey = `${props.date.getFullYear()}-${props.date.getMonth()}-${props.date.getDate()}`;
    const dailyStory = useMemo(() => dailyStoryForDate(props.date, props.options, props.names), [props.date, props.options, props.names]);
    const storyToday = dailyStory.onDate;
    const civilToday = occurrences.filter((item): item is Extract<EfemerideOccurrence, { kind: "community" }> => item.kind === "community" && `${item.date.getFullYear()}-${item.date.getMonth()}-${item.date.getDate()}` === dateKey);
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
                const cal = getCalendar(props.date, entry.id, comparisonOptions);
                return { system: entry, cal, day: selectedDay(cal, props.date) };
            });
    }, [props.date, props.options, showSouthern, comparisonScheme]);
    return <div className="daily-home">
        <section className="home-hero">
            <div className="home-hero-copy">
                <span className="eyebrow">ALMANAQUE DE AGLAROND · EDICIÓN EN ESPAÑOL</span>
                <h1>El tiempo de la Tierra Media, <em>hoy.</em></h1>
                <p>Consulta una fecha, descubre cómo la cuentan los pueblos de Tolkien y sigue el hilo de la historia con referencias en español.</p>
                <div className="home-date-line"><strong>{civilDate(props.date)}</strong><LocalClock timeZone={props.timeZone}/></div>
                {props.mode === "manual" && <p className="home-manual-hint">Consulta manual · hoy en tu dispositivo: {civilDate(civilDateFromParts(props.today))}</p>}
            </div>
            <div className="home-query-box"><QueryDateForm {...props} idPrefix="home"/></div>
        </section>

        <DayStartExperience
            today={props.today}
            manual={props.mode === "manual"}
            options={props.options}
            names={props.names}
            onReturnToToday={props.onToday}
        />

        {props.shareState && <ShareQueryControl state={props.shareState} initialError={props.shareError} />}

        <ToastCountdown />

        <section className="home-calendars" aria-labelledby="home-calendar-heading">
            <div className="section-title"><div><span className="eyebrow">Una fecha, cinco tradiciones</span><h2 id="home-calendar-heading">{props.mode === "today" ? "¿Qué día es hoy en la Tierra Media?" : "¿Qué día corresponde a tu consulta?"}</h2></div><button type="button" className="text-button" onClick={() => props.onOpenCalendar()}>Abrir calendarios completos ↗</button></div>
            <p className="home-sync-note">Comarca y Gondor: <strong>{model}</strong>. Rivendel mantiene su propia sincronización y sus reglas. Cambiar una equivalencia no cambia las fechas internas del relato.</p>
            <div className="home-calendar-grid">
                {props.results.map((result) => <button key={result.system.id} className={`home-calendar-card ${props.activeSystem === result.system.id ? "is-active" : ""}`} type="button" aria-pressed={props.activeSystem === result.system.id} onClick={() => props.onOpenCalendar(result.system.id)}>
                    <span className="home-calendar-card-top"><CalendarIcon system={result.system.id}/><span>{result.system.short}</span></span>
                    <strong>{dayLabel(result.day, result.system.id, props.names)}</strong>
                    <span className="home-calendar-year">Año {result.cal.year.toLocaleString("es-MX", { useGrouping: false })}</span>
                    <span className="home-calendar-model">{syncLabels(result.system.id, props.options)}</span>
                    {result.system.id === "shire" && result.day.month === 1 && result.day.day === 30 && <span className="home-calendar-model">30 de Solmath es un día del calendario de la Comarca, no una fecha gregoriana.</span>}
                </button>)}
            </div>
            <div className="southern-comparison-control">
                <button type="button" className="text-button" aria-expanded={showSouthern} aria-controls="southern-comparison" onClick={() => setShowSouthern((value) => !value)}>
                    {showSouthern ? "Ocultar comparación de sincronización" : `Comparar con ${comparisonName}`}
                </button>
                <p>Es un contraste voluntario con {comparisonName}. Conserva las reglas {props.options.traditional ? "tradicionales" : "gregorianas"}, no cambia tus preferencias y no se elige por país ni zona horaria. Rivendel mantiene su sincronización independiente.</p>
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

        <section className="home-daily-grid" aria-label="Efemérides relacionadas con la fecha consultada">
            <article className="home-daily-panel">
                <span className="eyebrow">La fecha del relato</span>
                <h2>{storyToday.length ? "Una fecha que aparece en la historia" : "Sin efeméride narrativa para esta fecha"}</h2>
                {storyToday.length ? <>{storyToday.map((item) => <div className="home-event-summary" key={occurrenceRenderKey(item)}><strong>{item.event.title}</strong><span>{item.event.year} · {item.calendarLabel}</span><span>Proyección para {item.date.getFullYear()}: {civilDate(item.date)} · {model}</span></div>)}<p className="ephemeris-note">La coincidencia proyecta el día del calendario; el acontecimiento ocurrió en la Edad y el año internos indicados.</p></> : upcoming ? <p>La siguiente fecha del catálogo es <strong>{upcoming.event.title}</strong>, proyectada para {civilDate(upcoming.date)} con el modelo activo. Este calendario proyectado no implica que el acontecimiento ocurra de nuevo.</p> : <p>No hay una efeméride documentada en el catálogo para este período.</p>}
                <button type="button" className="text-button" onClick={() => props.navigate("efemerides")}>Explorar las efemérides ↗</button>
            </article>
            <article className="home-daily-panel community-panel">
                <span className="eyebrow">Efemérides civiles</span>
                <h2>{civilToday.length ? "Una fecha para recordar" : "Fechas de lectura, vida y publicaciones"}</h2>
                {civilToday.length ? civilToday.map((item) => <div className="home-event-summary" key={item.event.id}><strong>{item.event.title}</strong><span>{civilCategoryLabel(item.event.category)} · {item.event.description}</span><span>Fecha gregoriana fija: {civilDate(item.date)}{item.yearsElapsed === undefined ? "" : ` · ${item.yearsElapsed} ${item.yearsElapsed === 1 ? "año" : "años"} desde el origen`}</span></div>) : <p>Los cumpleaños y acontecimientos de la vida de Tolkien, las primeras publicaciones y las fechas de comunidad siguen el calendario gregoriano. No dependen de las sincronizaciones de la Tierra Media.</p>}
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
            <p>Estas fechas ponen en diálogo la cronología interna de Tolkien, una proyección civil calculada por el Almanaque y las conmemoraciones modernas. Cada capa tiene su propio significado. Las publicaciones se registran por su primera aparición británica en inglés, no por las fechas de sus traducciones al español.</p>
            <button type="button" className="text-button" onClick={props.onOpenGuide}>Leer la explicación sobre sincronizaciones en la Guía ↗</button>
        </section>
        <QueryDateForm {...props} idPrefix="ephemerides"/>
        {props.shareState && <ShareQueryControl state={props.shareState} initialError={props.shareError} />}
        <ToastCountdown mode="compact" />
        <section className="ephemeris-controls" aria-label="Filtros de efemérides">
            <label>Año civil<input type="number" value={civilYearInput} onChange={(event) => setCivilYearInput(event.target.value)} aria-describedby="civil-year-help"/></label>
            <label>Tipo de fecha<select value={criterion} onChange={(event) => setCriterion(event.target.value as typeof criterion)}><option value="all">Todas</option><option value="story">Fechas del relato</option><option value="community">Conmemoraciones de la comunidad</option><option value="tolkien-life">Vida de J. R. R. Tolkien</option><option value="publication">Aniversarios de publicación</option></select></label>
            <label>Acontecimiento<select value={eventId} onChange={(event) => setEventId(event.target.value)}><option value="all">Todos los acontecimientos</option><optgroup label="En el relato">{storyEfemerides.map((event) => <option key={event.id} value={event.id}>{event.title}</option>)}</optgroup><optgroup label="Conmemoraciones de la comunidad">{civilEfemerides.filter((event) => event.category === "community").map((event) => <option key={event.id} value={event.id}>{event.title}</option>)}</optgroup><optgroup label="Vida de J. R. R. Tolkien">{civilEfemerides.filter((event) => event.category === "tolkien-life").map((event) => <option key={event.id} value={event.id}>{event.title}</option>)}</optgroup><optgroup label="Primeras publicaciones">{civilEfemerides.filter((event) => event.category === "publication").map((event) => <option key={event.id} value={event.id}>{event.title}</option>)}</optgroup></select></label>
            <label>Sincronización de Comarca y Gondor<select value={modelIndex} onChange={(event) => props.onOptionsChange(setShireScheme(props.options, Number(event.target.value)))}>{modelIndex < 0 && <option value={-1} disabled>Origen personalizado (actual)</option>}{shireSchemes.map((scheme, index) => <option key={scheme} value={index}>{scheme}</option>)}</select></label>
            <p className="ephemeris-active-model"><strong>Modelo activo:</strong> {activeModel}. La fecha del relato permanece fija; esta proyección civil cambia con el modelo.</p>
            <span className="sr-only" id="civil-year-help">Admite años negativos y el año cero con numeración astronómica.</span>
        </section>

        <section className="ephemeris-explanation-grid" aria-label="Cómo leer una efeméride">
            <article><span>A</span><h2>En el relato</h2><p>La fecha interna, el año y la Edad corresponden a la cronología de Tolkien. No dependen del lugar donde se encuentre quien consulta.</p></article>
            <article><span>B</span><h2>Según el modelo</h2><p>La equivalencia gregoriana se calcula para el año civil seleccionado. Es una proyección de consulta, no una fecha histórica establecida por Tolkien.</p></article>
            <article><span>C</span><h2>Conmemoración civil</h2><p>Fechas como el 25 de marzo y el 22 de septiembre se muestran aparte. Son días modernos de lectura o celebración, no conversiones automáticas.</p></article>
        </section>

        <section className="ephemeris-list" aria-labelledby="ephemeris-list-heading">
            <div className="section-title"><div><span className="eyebrow">Año civil seleccionado · {civilYear}</span><h2 id="ephemeris-list-heading">Fechas para consultar</h2></div><span className="ephemeris-count">{filtered.length} {filtered.length === 1 ? "resultado" : "resultados"}</span></div>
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
