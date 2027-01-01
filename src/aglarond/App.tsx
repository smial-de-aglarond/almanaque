/** Presentación nueva de Aglarond. Cálculos originales: Paul Sarando (EPL-1.0). */
import React, { useState, useMemo, useEffect, useRef } from "react";
import {
    Calendar,
    CalendarDate,
    datesMatch,
    getNextDate,
    getPrevDate,
} from "../Utils";
import { RivendellRulesEnum } from "../RivendellReckoning";
import {
    System,
    Names,
    Options,
    systems,
    getCalendar,
    selectedDay,
    civilDate,
    civilMonths,
    monthName,
    weekdayNames,
    dayLabel,
    dateKey,
    days,
    searchGlossary,
    shireSchemes,
    shireSchemeDescriptions,
    rivendellSchemes,
    setShireScheme,
    setRivendellScheme,
    dateFromFields,
    GlossaryCategory,
} from "./calendar";
import logo from "./assets/aglarond-textura-optimized.png";
import society from "./assets/sociedad-tolkiendili-blanco-optimized.png";
import "./assets/favicon.ico";
import "./style.css";
import Introduction from "./editorial/Introduction";
import { Workshop } from "./legacy";
import {
    CalendarIcon,
    CalendarPanel as SharedCalendarPanel,
    WeekdayHeaderCell,
} from "./CalendarPresentation";
import TheoreticalContent from "./TheoreticalContent";
import { EphemeridesPage, HomePage } from "./HomeAndEphemerides";
import {
    restoreDefaultShireSync,
} from "./syncPreference";
import {
    defaultGeneralPreferences,
    loadGeneralPreferences,
    resetGeneralPreferences,
    saveGeneralPreferences,
} from "./preferences";
import {
    createDateTrackingState,
    civilDateFromParts,
    civilDateParts,
    localCivilDate,
    returnToToday,
    selectManualDate,
    updateLocalToday,
    useLocalToday,
    type CivilDateParts,
} from "./today";
import { resolvePageFromHash } from "./routes";
import { createShareUrl, parseShareUrl, ShareableCalendarState } from "./shareQuery";
import { ShareQueryControl } from "./ShareQueryControl";

const source = "https://github.com/psarando/shire-reckoning";
const authorProfile = "https://github.com/psarando";
const projectBlog = "https://shirereckoningproject.wordpress.com/";
const originalApplication = "https://psarando.github.io/shire-reckoning/";
const info = (s: System) => systems.find((x) => x.id === s)!;
function Badge() {
    return (
        <span className="emblem">
            <img src={logo} alt="Emblema texturizado del Smial Aglarond" />
        </span>
    );
}
function External({
    children,
    href,
}: {
    children: React.ReactNode;
    href: string;
}) {
    return (
        <a href={href} target="_blank" rel="noopener noreferrer">
            {children}
            <span aria-hidden="true"> ↗</span>
            <span className="sr-only"> (abre otra pestaña)</span>
        </a>
    );
}

function MonthGrid({
    cal,
    system,
    period,
    names,
    date,
    onSelect,
    vertical = false,
}: {
    cal: Calendar;
    system: System;
    period: number;
    names: Names;
    date: Date;
    onSelect: (d: Date) => void;
    vertical?: boolean;
}) {
    const labels = weekdayNames(system, names);
    const entries = cal.dates.filter((d) => d.month === period);
    const ordinary = entries.filter((d) => typeof d.day === "number");
    const special = entries.filter((d) => typeof d.day === "string");
    const weeks: (CalendarDate | null)[][] = [];
    let row: (CalendarDate | null)[] = Array(labels.length).fill(null);
    ordinary.forEach((d) => {
        if (row[d.weekDay]) {
            weeks.push(row);
            row = Array(labels.length).fill(null);
        }
        row[d.weekDay] = d;
        if (d.weekDay === labels.length - 1) {
            weeks.push(row);
            row = Array(labels.length).fill(null);
        }
    });
    if (row.some(Boolean)) weeks.push(row);
    const cell = (d: CalendarDate | null, key: string) => (
        <td key={key}>
            {d ? (
                <button
                    type="button"
                    className={`day-cell ${
                        datesMatch(d.gregorian, date) ? "is-selected" : ""
                    }`}
                    aria-pressed={datesMatch(d.gregorian, date)}
                    aria-label={`${dayLabel(d, system, names)}; ${civilDate(
                        d.gregorian
                    )}${
                        datesMatch(d.gregorian, date)
                            ? "; fecha consultada"
                            : ""
                    }`}
                    onClick={() => onSelect(d.gregorian)}
                >
                    <span className="day-number">{d.day}</span>
                    <span className="civil-small">
                        {civilDate(d.gregorian, true)}
                    </span>
                </button>
            ) : (
                <span className="blank-day" aria-hidden="true">
                    ·
                </span>
            )}
        </td>
    );
    return (
        <>
            {special.length > 0 && (
                <div className="intercalary">
                    <span className="eyebrow">Fuera de los meses</span>
                    <div>
                        {special.map((d) => (
                            <button
                                type="button"
                                key={dateKey(d.gregorian)}
                                className={
                                    datesMatch(d.gregorian, date)
                                        ? "special selected-special"
                                        : "special"
                                }
                                aria-pressed={datesMatch(d.gregorian, date)}
                                onClick={() => onSelect(d.gregorian)}
                            >
                                <span aria-hidden="true">✦</span>{" "}
                                <strong>{dayLabel(d, system, names)}</strong>
                                <span>{civilDate(d.gregorian, true)}</span>
                            </button>
                        ))}
                    </div>
                </div>
            )}
            <div className={vertical ? "calendar-table-scroll" : ""}>
                <table
                    className={`calendar-grid ${vertical ? "transposed" : ""}`}
                >
                    <caption className="sr-only">
                        {monthName(system, period, names)} del año {cal.year}.
                        Cada día incluye su correspondencia gregoriana.
                    </caption>
                    {vertical ? (
                        <>
                            <thead>
                                <tr>
                                    <th scope="col">Día</th>
                                    {weeks.map((_, i) => (
                                        <th scope="col" key={i}>
                                            Semana {i + 1}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {labels.map((l, i) => (
                                    <tr key={i}>
                                        <th scope="row">{l}</th>
                                        {weeks.map((w, j) =>
                                            cell(w[i], `${i}-${j}`)
                                        )}
                                    </tr>
                                ))}
                            </tbody>
                        </>
                    ) : (
                        <>
                            <thead>
                                <tr>
                                    {labels.map((l, i) => (
                                        <WeekdayHeaderCell key={i} name={l} />
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {weeks.map((w, i) => (
                                    <tr key={i}>
                                        {w.map((d, j) => cell(d, `${i}-${j}`))}
                                    </tr>
                                ))}
                            </tbody>
                        </>
                    )}
                </table>
            </div>
        </>
    );
}

function CalendarPanel({
    system,
    focus,
    date,
    options,
    names,
    onFocus,
    onSelect,
    compact = false,
}: {
    system: System;
    focus: Date;
    date: Date;
    options: Options;
    names: Names;
    onFocus: (d: Date) => void;
    onSelect: (d: Date) => void;
    compact?: boolean;
}) {
    const [yearView, setYearView] = useState(false);
    const [vertical, setVertical] = useState(false);
    const cal = useMemo(
        () => getCalendar(focus, system, options),
        [dateKey(focus), system, options]
    );
    const period = selectedDay(cal, focus).month;
    const count = system === "rivendell" ? 6 : 12;
    const periods = Array.from({ length: count }, (_, i) => i);
    function move(delta: number) {
        if (yearView) {
            onFocus(
                delta < 0
                    ? getPrevDate(cal.dates[0].gregorian)
                    : getNextDate(cal.dates[cal.dates.length - 1].gregorian)
            );
            return;
        }
        const next = period + delta;
        if (next >= 0 && next < count)
            onFocus(
                cal.dates.find(
                    (d) => d.month === next && typeof d.day === "number"
                )!.gregorian
            );
        else {
            const other = getCalendar(
                delta < 0
                    ? getPrevDate(cal.dates[0].gregorian)
                    : getNextDate(cal.dates[cal.dates.length - 1].gregorian),
                system,
                options
            );
            onFocus(
                other.dates.find(
                    (d) =>
                        d.month === (delta < 0 ? count - 1 : 0)
                        && typeof d.day === "number"
                )!.gregorian
            );
        }
    }
    return (
        <section
            className={`calendar-paper ${compact ? "compact-calendar" : ""}`}
            aria-label={`Calendario: ${info(system).name}`}
        >
            <div className="calendar-caption">
                <span className="eyebrow">{info(system).short}</span>
                <span>
                    AÑO{" "}
                    {cal.year.toLocaleString("es-MX", { useGrouping: false })}
                </span>
            </div>
            <div className="period-heading">
                <button
                    type="button"
                    className="arrow-button"
                    aria-label={yearView ? "Año anterior" : "Período anterior"}
                    onClick={() => move(-1)}
                >
                    ←
                </button>
                <div>
                    <span className="eyebrow">
                        {yearView
                            ? "El año completo"
                            : system === "rivendell"
                            ? "Estación del año"
                            : "Mes del año"}
                    </span>
                    <h2>
                        {yearView
                            ? `Año ${cal.year}`
                            : monthName(system, period, names)}
                    </h2>
                    <p>
                        {yearView
                            ? `${cal.dates.length} días en este cómputo`
                            : info(system).name}
                    </p>
                </div>
                <button
                    type="button"
                    className="arrow-button"
                    aria-label={
                        yearView ? "Año siguiente" : "Período siguiente"
                    }
                    onClick={() => move(1)}
                >
                    →
                </button>
            </div>
            <div className="view-controls">
                <label>
                    <span className="sr-only">
                        Elegir {system === "rivendell" ? "estación" : "mes"}
                    </span>
                    <select
                        value={period}
                        onChange={(e) => {
                            setYearView(false);
                            onFocus(
                                cal.dates.find(
                                    (d) =>
                                        d.month === Number(e.target.value)
                                        && typeof d.day === "number"
                                )!.gregorian
                            );
                        }}
                    >
                        {periods.map((p) => (
                            <option key={p} value={p}>
                                {monthName(system, p, names)}
                            </option>
                        ))}
                    </select>
                </label>
                <div
                    className="segmented"
                    aria-label="Extensión del calendario"
                >
                    <button
                        type="button"
                        aria-pressed={!yearView}
                        onClick={() => setYearView(false)}
                    >
                        {system === "rivendell" ? "Estación" : "Mes"}
                    </button>
                    <button
                        type="button"
                        aria-pressed={yearView}
                        onClick={() => setYearView(true)}
                    >
                        Año
                    </button>
                </div>
                <button
                    className="text-button return-date"
                    type="button"
                    onClick={() => onFocus(date)}
                >
                    Volver a mi fecha
                </button>
            </div>
            {yearView ? (
                <div className="year-grid">
                    {periods.map((p) => (
                        <section key={p} className="mini-period">
                            <button
                                className="mini-heading"
                                type="button"
                                onClick={() => {
                                    setYearView(false);
                                    onFocus(
                                        cal.dates.find(
                                            (d) =>
                                                d.month === p
                                                && typeof d.day === "number"
                                        )!.gregorian
                                    );
                                }}
                            >
                                {monthName(system, p, names)} <span>↗</span>
                            </button>
                            <MonthGrid
                                cal={cal}
                                system={system}
                                period={p}
                                names={names}
                                date={date}
                                onSelect={onSelect}
                            />
                        </section>
                    ))}
                </div>
            ) : (
                <MonthGrid
                    cal={cal}
                    system={system}
                    period={period}
                    names={names}
                    date={date}
                    onSelect={onSelect}
                    vertical={vertical}
                />
            )}
            <div className="calendar-foot">
                <span>
                    <i className="selected-dot" /> Fecha consultada{" "}
                    <span className="legend-star">✦</span> Día intercalado
                </span>
                {!yearView && (
                    <label className="orientation">
                        <span className="sr-only">Orientación de semanas</span>
                        <select
                            value={vertical ? "vertical" : "horizontal"}
                            onChange={(e) =>
                                setVertical(e.target.value === "vertical")
                            }
                        >
                            <option value="horizontal">Semanas en filas</option>
                            <option value="vertical">
                                Semanas en columnas
                            </option>
                        </select>
                    </label>
                )}
            </div>
        </section>
    );
}

function Learn({ navigate, chapter }: { navigate: (p: string) => void; chapter?: number }) {
    return <div className="reading-page"><TheoreticalContent part="guia" chapter={chapter} navigate={navigate} /></div>;
}

function Glossary({ navigate, initialQuery = "" }: { navigate: (p: string) => void; initialQuery?: string }) {
    const [query, setQuery] = useState(initialQuery);
    const [category, setCategory] = useState<GlossaryCategory | "Todas">("Todas");
    useEffect(() => setQuery(initialQuery), [initialQuery]);
    const terms = searchGlossary(query, category);
    const glossaryCategories: (GlossaryCategory | "Todas")[] = [
        "Todas", "Comarca y Bree", "Rivendel", "Gondor", "Festividades", "Conceptos cronológicos",
    ];
    return <div className="reading-page glossary-page">
        <span className="eyebrow">PALABRAS PARA CONSULTAR</span>
        <h1>Glosario del almanaque</h1>
        <p className="lead">Busca nombres en español, nombres hobbits, términos en quenya y sindarin, y sus variantes. Cada ficha distingue el término de Tolkien, la nomenclatura publicada y nuestra equivalencia editorial.</p>
        <div className="glossary-tools"><label>Buscar un término<input type="search" placeholder="Yule, Enderi, Afteryule…" value={query} onChange={(e) => setQuery(e.target.value)} /></label>
            <div className="glossary-categories" aria-label="Filtrar glosario por categoría">
                {glossaryCategories.map((item) => <button type="button" key={item} aria-pressed={category === item} className={category === item ? "category-filter active" : "category-filter"} onClick={() => setCategory(item)}>{item}</button>)}
            </div>
        </div>
        <p className="search-count" aria-live="polite">{terms.length} {terms.length === 1 ? "término" : "términos"}</p>
        <div className="glossary-list">{terms.map((t, i) => <details key={`${t.original}-${i}`}><summary><strong>{t.label}</strong><span>{t.forms}</span></summary><div><p>{t.note}</p><p><strong>Forma inglesa de referencia:</strong> {t.original}</p><p className="category-tags"><strong>Categoría:</strong> {t.categories.join(" · ")}</p>{!!t.positions?.length && <p><strong>Posición semanal:</strong> {t.positions.map(({ calendar, day }) => `${calendar}: día ${day}`).join(" · ")}</p>}{!!t.aliases?.length && <p><strong>Variantes de búsqueda:</strong> {t.aliases.join(" · ")}</p>}<p className="source-label">{t.source}{t.sourceUrl && <> · <External href={t.sourceUrl}>{t.sourceLinkLabel || "Respuesta pública de Elaran en r/sindarin"}</External></>}</p></div></details>)}</div>
        {!terms.length && <p>No encontramos ese término. Prueba con otra forma del nombre.</p>}
        <p><button type="button" className="text-button" onClick={() => navigate("guia")}>← Volver a la Guía</button></p>
    </div>;
}

function Notebook({ navigate, chapter }: { navigate: (route: string) => void; chapter?: number }) {
    return <div className="reading-page">
        <TheoreticalContent part="cuaderno" chapter={chapter} navigate={navigate} />
        {!chapter && <section className="community"><Badge /><div><span className="eyebrow">Una página abierta al encuentro</span><h2>El almanaque también puede crecer con la comunidad.</h2><p>Este espacio queda preparado para futuras notas, lecturas y aportaciones de Aglarond. Los contenidos y actividades se incorporarán cuando estén acordados.</p></div></section>}
    </div>;
}
function About() {
    return (
        <div className="reading-page">
            <span className="eyebrow">Autoría, fuentes y agradecimientos</span>
            <h1>
                Un almanaque
                <br />
                compartido.
            </h1>
            <div className="about-identity">
                <Badge />
                <img
                    className="society-about"
                    src={society}
                    alt="Logo de la Sociedad Tolkiendili de México, A.C."
                />
            </div>
            <p className="lead">
                Una propuesta en español desde el Smial Aglarond, para acompañar
                la lectura de los calendarios descritos por J. R. R. Tolkien.
            </p>
            <section className="project-independence-notice" aria-labelledby="independence-notice-title">
                <h2 id="independence-notice-title">Aviso de independencia y derechos</h2>
                <p>El Almanaque de Aglarond es una iniciativa independiente dedicada al estudio y la divulgación de la obra de J. R. R. Tolkien. No es una publicación oficial ni está afiliada, patrocinada o avalada por Tolkien Estate, Middle-earth Enterprises o los titulares de los derechos editoriales de sus obras.</p>
                <p>Las referencias a nombres, obras, lugares y conceptos del legendarium tienen fines de consulta, estudio y divulgación. Los derechos sobre las obras y marcas de terceros pertenecen a sus respectivos titulares. Las licencias y atribuciones correspondientes al código, los materiales editoriales y las aportaciones de terceros se detallan en nuestros avisos de autoría y procedencia.</p>
            </section>
            <h2 id="paul-sarando"><External href={authorProfile}>Paul Sarando</External> y el proyecto original</h2>
            <p>
                Esta edición en español adapta y presenta Shire Reckoning con
                autorización de su autor. Conservamos los avisos de copyright y
                licencia que corresponden al código reutilizado.
            </p>
            <ul className="project-resource-list" aria-label="Recursos oficiales de Paul Sarando y Shire Reckoning">
                <li>
                    <External href={authorProfile}>Perfil del autor en GitHub</External>
                    <p>Información pública del perfil de Paul Sarando.</p>
                </li>
                <li>
                    <External href={source}>Código fuente del proyecto original</External>
                    <p>Repositorio de Shire Reckoning, con código, historial y avisos de licencia.</p>
                </li>
                <li>
                    <External href={originalApplication}>Aplicación original Shire Reckoning</External>
                    <p>Consulta interactiva de los calendarios y sus opciones.</p>
                </li>
                <li>
                    <External href={projectBlog}>Blog The Shire Reckoning Project (en inglés)</External>
                    <p>Entradas sobre la relectura lunar, observaciones del cielo y novedades del proyecto.</p>
                </li>
            </ul>
            <p>
                Los módulos de cálculo se conservan sin cambios. Esta
                presentación, sus controles en español y las notas identificadas
                como propuestas editoriales son aportaciones de la edición de
                Aglarond.
            </p>
            <h2>Cómo leemos nuestras fuentes</h2>
            <dl className="sources">
                <dt>Texto de Tolkien</dt>
                <dd>
                    Reglas y nombres del Apéndice D de{" "}
                    <em>El Señor de los Anillos</em>. La guía usa la edición
                    revisada de <em>El retorno del Rey</em>, traducida por Luis
                    Domènech y Matilde Horne, Minotauro (Editorial Planeta). Los
                    créditos de esta copia Kindle indican © 1980, 2024
                    Editorial Planeta y primera edición
                    electrónica EPUB de julio de 2010, ISBN 978-84-450-7793-1
                    (p. Kindle 755). Las páginas de consulta y sus límites se
                    explican en la guía del apéndice.{" "}
                    <External href="https://www.planetadelibros.com/libro-el-senor-de-los-anillos-3-el-retorno-del-rey/356025?soporte=47931">
                        Ficha editorial del ebook, ISBN 978-84-450-7793-1
                    </External>
                    .
                </dd>
                <dt>Fuentes publicadas</dt>
                <dd>
                    Referencias bibliográficas recogidas en el proyecto
                    original, entre ellas el <em>Reader’s Companion</em> de
                    Hammond y Scull. Sus datos se distinguen de las propuestas
                    de implementación.
                </dd>
                <dt>Interpretación de Paul Sarando</dt>
                <dd>
                    Las opciones de sincronización, algunas reconstrucciones
                    históricas y las reglas reformadas de Rivendel proceden de
                    su proyecto. Aquí se distinguen del texto de Tolkien y de
                    la redacción de Aglarond.
                </dd>
                <dt>Edición de Aglarond</dt>
                <dd>
                    Adaptación y coordinación editorial: Ororumer · Smial de
                    Aglarond, Sociedad Tolkiendili de México, A.C. Este crédito
                    reconoce la participación en esta edición sin atribuir
                    titularidad institucional ni derechos no confirmados.
                </dd>
                <dt>Catálogo de localidades GeoNames</dt>
                <dd>
                    El buscador solar incorpora una selección de GeoNames{" "}
                    <em>cities500</em> (corte del 31 de diciembre de 2026). Los
                    registros seleccionados se normalizaron al formato del
                    Almanaque y se comprimieron para cargarse bajo demanda al
                    buscar una ciudad o pedir una sugerencia.{" "}
                    <External href="https://www.geonames.org/export/">
                        Fuente y atribución: GeoNames
                    </External>
                    . El conjunto de datos se distribuye bajo{" "}
                    <External href="https://creativecommons.org/licenses/by/4.0/">
                        Creative Commons Atribución 4.0 Internacional (CC BY 4.0)
                    </External>
                    . Esta licencia corresponde a los datos GeoNames; no se
                    extiende al resto de los contenidos o recursos del Almanaque.
                </dd>
            </dl>
            <h2>Licencias y emblemas</h2>
            <p>
                El código original se distribuye bajo{" "}
                <External href="https://www.eclipse.org/legal/epl/epl-v10.html">
                    Eclipse Public License 1.0
                </External>
                . Se conservan sus avisos de copyright y el texto íntegro de la
                licencia en esta copia.
            </p>
            <ul className="project-resource-list" aria-label="Materiales de licencia y código de esta beta">
                <li>
                    <a href="./THIRD-PARTY-NOTICES.md" target="_blank" rel="noopener noreferrer">Avisos de terceros</a>
                    <p>Procedencia y avisos de los componentes, textos e imágenes incluidos.</p>
                </li>
                <li>
                    <a href="./licenses/EPL-1.0.html" target="_blank" rel="noopener noreferrer">Texto de la licencia EPL-1.0</a>
                    <p>Copia íntegra de la licencia aplicable al código reutilizado.</p>
                </li>
                <li>
                    <a href="./aglarond-source.zip">Código fuente de esta edición beta</a>
                    <p>Fuentes de la interfaz y componentes de calendario adaptados.</p>
                </li>
            </ul>
            <p>
                El emblema texturizado pertenece al Smial de Aglarond y el logo
                blanco pertenece a la Sociedad Tolkiendili de México, A.C. Ambos
                se utilizan en el Almanaque con autorización de sus titulares.
                Los emblemas no están cubiertos por la licencia EPL-1.0 del
                software ni se ofrecen bajo una licencia abierta. El ZIP fuente
                incluye únicamente sus derivados optimizados, necesarios para
                reproducir esta compilación.
            </p>
            <h2>Estado de esta edición</h2>
            <p>
                Versión beta de consulta, en revisión. La página principal,
                sus controles y la guía están en español; el taller conserva
                herramientas del proyecto de cálculo y algunos controles en
                inglés. El estado de las pruebas y sus límites está en el
                informe de verificación.
            </p>
        </div>
    );
}

export default function App() {
    const route = location.hash.slice(1).split("/");
    const [startup] = useState(() => {
        const shared = parseShareUrl(window.location.href);
        const hasShareMarker = new URLSearchParams(window.location.search).has("ag_v");
        return { preferences: loadGeneralPreferences(), shared, invalidShared: hasShareMarker && !shared };
    });
    const initialPreferences: ShareableCalendarState | ReturnType<typeof loadGeneralPreferences> = startup.shared || startup.preferences;
    const initialShare = startup.shared;
    const [sharedQueryActive, setSharedQueryActive] = useState(Boolean(initialShare));
    const skipPreferenceSave = useRef(false);
    const [page, setPage] = useState(() => initialShare && !location.hash ? "calendarios" : resolvePageFromHash(location.hash));
    const [workshopInitialView, setWorkshopInitialView] = useState(route[1] || "comparador");
    const [workshopPath, setWorkshopPath] = useState(location.hash.slice(1));
    const [readerSegment, setReaderSegment] = useState(route[1] || "");
    const { today, timeZone, refresh: refreshToday } = useLocalToday();
    const [dateTracking, setDateTracking] = useState(() =>
        initialShare
            ? selectManualDate(createDateTrackingState(new Date()), initialShare.date)
            : createDateTrackingState(new Date())
    );
    const date = useMemo(
        () => civilDateFromParts(dateTracking.query),
        [dateTracking.query.year, dateTracking.query.month, dateTracking.query.day, timeZone]
    );
    const [focus, setFocus] = useState<CivilDateParts>(() =>
        initialShare?.date ?? civilDateParts(localCivilDate())
    );
    const [secondFocus, setSecondFocus] = useState<CivilDateParts>(() =>
        initialShare?.date ?? civilDateParts(localCivilDate())
    );
    const [system, setSystem] = useState<System>(initialPreferences.system);
    const [names, setNames] = useState<Names>(initialPreferences.names);
    const [storedOptions, setStoredOptions] = useState<Options>(initialPreferences.options);
    const [originDates, setOriginDates] = useState(() => ({
        shire: civilDateParts(initialPreferences.options.shireEpoch),
        rivendell: civilDateParts(initialPreferences.options.rivendellEpoch),
    }));
    const options = useMemo(
        () => ({
            ...storedOptions,
            shireEpoch: civilDateFromParts(originDates.shire),
            rivendellEpoch: civilDateFromParts(originDates.rivendell),
        }),
        [storedOptions, originDates, timeZone]
    );
    const updateOptions = (next: Options) => {
        setStoredOptions(next);
        setOriginDates({
            shire: civilDateParts(next.shireEpoch),
            rivendell: civilDateParts(next.rivendellEpoch),
        });
    };
    const [day, setDay] = useState(String(date.getDate()));
    const [month, setMonth] = useState(String(date.getMonth()));
    const [year, setYear] = useState(String(date.getFullYear()));
    const [error, setError] = useState("");
    const [compare, setCompare] = useState(initialPreferences.compare);
    const [second, setSecond] = useState<System>(initialPreferences.second);
    const [yearView, setYearView] = useState(initialPreferences.yearView);
    const [vertical, setVertical] = useState(initialPreferences.vertical);
    const [secondYearView, setSecondYearView] = useState(initialPreferences.secondYearView);
    const [secondVertical, setSecondVertical] = useState(initialPreferences.secondVertical);
    const [customShire, setCustomShire] = useState({
        d: "21",
        m: "11",
        y: "0",
    });
    const [customRivendell, setCustomRivendell] = useState({
        d: "22",
        m: "2",
        y: "1",
    });
    const [customError, setCustomError] = useState("");
    useEffect(() => {
        const updated = updateLocalToday(dateTracking, today);
        if (updated !== dateTracking) {
            setDateTracking(updated);
            if (dateTracking.mode === "today") setFocus(updated.query);
        }
    }, [today, dateTracking]);
    useEffect(() => {
        setDay(String(date.getDate()));
        setMonth(String(date.getMonth()));
        setYear(String(date.getFullYear()));
        setSecondFocus(civilDateParts(date));
    }, [dateKey(date)]);
    useEffect(() => {
        if (sharedQueryActive) {
            skipPreferenceSave.current = false;
            return;
        }
        if (skipPreferenceSave.current) {
            skipPreferenceSave.current = false;
            return;
        }
        saveGeneralPreferences({
            options,
            names,
            system,
            compare,
            second,
            yearView,
            vertical,
            secondYearView,
            secondVertical,
        });
    }, [options, names, system, compare, second, yearView, vertical, secondYearView, secondVertical, sharedQueryActive]);
    useEffect(() => {
        setCustomShire({
            d: String(options.shireEpoch.getDate()),
            m: String(options.shireEpoch.getMonth()),
            y: String(options.shireEpoch.getFullYear()),
        });
        setCustomRivendell({
            d: String(options.rivendellEpoch.getDate()),
            m: String(options.rivendellEpoch.getMonth()),
            y: String(options.rivendellEpoch.getFullYear()),
        });
    }, [dateKey(options.shireEpoch), dateKey(options.rivendellEpoch)]);
    useEffect(() => {
        const onRouteChange = () => {
            const path = location.hash.slice(1);
            const [nextPage, nextSegment] = path.split("/");
            setPage(resolvePageFromHash(location.hash));
            setWorkshopInitialView(nextSegment || "comparador");
            setReaderSegment(nextSegment || "");
            setWorkshopPath(path);
        };
        window.addEventListener("hashchange", onRouteChange);
        window.addEventListener("popstate", onRouteChange);
        return () => { window.removeEventListener("hashchange", onRouteChange); window.removeEventListener("popstate", onRouteChange); };
    }, []);
    const results = useMemo(
        () =>
            systems.map((s) => {
                const cal = getCalendar(date, s.id, options);
                return { system: s, cal, day: selectedDay(cal, date) };
            }),
        [dateKey(date), options]
    );
    const selected = results.find((r) => r.system.id === system)!;
    const special =
        typeof selected.day.day === "string"
            ? days[selected.day.day]
            : undefined;
    const navigate = (p: string) => {
        const [nextPage, nextView] = p.split("/");
        setPage(nextPage);
        setReaderSegment(nextView || "");
        if (nextPage === "taller") {
            setWorkshopInitialView(nextView || "comparador");
            setWorkshopPath(p);
        }
        history.pushState(null, "", `#${p}`);
        window.scrollTo({ top: 0, behavior: "auto" });
    };
    const shareState: ShareableCalendarState = {
        date: dateTracking.query,
        options,
        names,
        system,
        compare,
        second,
        yearView,
        vertical,
        secondYearView,
        secondVertical,
    };
    const openWorkshopDate = (nextDate: Date, nextSystem: System, nextOptions?: Options, nextNames?: Names) => {
        if (nextOptions) {
            skipPreferenceSave.current = true;
            updateOptions(nextOptions);
        }
        if (nextNames) setNames(nextNames);
        chooseDate(nextDate);
        chooseSystem(nextSystem);
        navigate("calendarios");
    };
    const chooseDate = (d: Date) => {
        setDateTracking((current) => selectManualDate(current, d));
        setFocus(civilDateParts(d));
        setDay(String(d.getDate()));
        setMonth(String(d.getMonth()));
        setYear(String(d.getFullYear()));
        setError("");
    };
    const chooseToday = () => {
        const currentToday = refreshToday();
        setDateTracking((current) => returnToToday(current, currentToday));
        setFocus(currentToday);
        setError("");
    };
    const restorePreferences = () => {
        const wasShared = sharedQueryActive;
        const restored = wasShared ? defaultGeneralPreferences() : resetGeneralPreferences();
        updateOptions(restored.options);
        setNames(restored.names);
        setSystem(restored.system);
        setCompare(restored.compare);
        setSecond(restored.second);
        setYearView(restored.yearView);
        setVertical(restored.vertical);
        setSecondYearView(restored.secondYearView);
        setSecondVertical(restored.secondVertical);
        setFocus(dateTracking.query);
        setSecondFocus(dateTracking.query);
        if (wasShared) {
            // A reset inside an imported link is temporary: preserve the
            // reader's saved settings and keep the URL aligned with the view.
            const url = createShareUrl(window.location.href, {
                ...restored,
                date: dateTracking.query,
            });
            if (url) history.replaceState(null, "", `${new URL(url).pathname}${new URL(url).search}${new URL(url).hash}`);
        }
    };
    const restoreOwnPreferences = () => {
        const restored = loadGeneralPreferences();
        updateOptions(restored.options);
        setNames(restored.names);
        setSystem(restored.system);
        setCompare(restored.compare);
        setSecond(restored.second);
        setYearView(restored.yearView);
        setVertical(restored.vertical);
        setSecondYearView(restored.secondYearView);
        setSecondVertical(restored.secondVertical);
        setFocus(dateTracking.query);
        setSecondFocus(dateTracking.query);
        setSharedQueryActive(false);
        const url = new URL(window.location.href);
        for (const key of Array.from(url.searchParams.keys())) {
            if (key.startsWith("ag_")) url.searchParams.delete(key);
        }
        history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
    };
    const chooseSystem = (s: System) => {
        setSystem(s);
        setFocus(dateTracking.query);
    };
    function applyDate(e: React.FormEvent) {
        e.preventDefault();
        const d = dateFromFields(day, month, year);
        if (d) chooseDate(d);
        else
            setError(
                "Revisa la fecha: ese día no existe en el mes y año indicados."
            );
    }
    function customEpoch() {
        const sh = dateFromFields(customShire.d, customShire.m, customShire.y);
        const rv = dateFromFields(
            customRivendell.d,
            customRivendell.m,
            customRivendell.y
        );
        if (!sh || !rv) {
            setCustomError("Revisa las fechas de origen.");
            return;
        }
        setCustomError("");
        updateOptions({
            ...options,
            shireSync: -1,
            rivendellSync: -1,
            shireEpoch: sh,
            rivendellEpoch: rv,
        });
        setFocus(dateTracking.query);
    }
    return (
        <>
            <a
                className="skip-link"
                href="#contenido"
                onClick={(event) => {
                    event.preventDefault();
                    const content = document.getElementById("contenido");
                    if (content) {
                        window.requestAnimationFrame(() => {
                            content.focus({ preventScroll: true });
                            content.scrollIntoView({ block: "start" });
                        });
                    }
                }}
            >
                Saltar al contenido
            </a>
            <header className="masthead">
                <a
                    href="#inicio"
                    className="brand"
                    onClick={(e) => {
                        e.preventDefault();
                        navigate("inicio");
                    }}
                >
                    <Badge />
                    <span>
                        <strong>Aglarond</strong>
                        <span>ALMANAQUE DE LA TIERRA MEDIA</span>
                    </span>
                </a>
                <nav aria-label="Navegación principal">
                    {[
                        ["inicio", "Inicio"],
                        ["calendarios", "Calendarios"],
                        ["efemerides", "Efemérides"],
                        ["guia", "Guía de los calendarios"],
                        ["glosario", "Glosario"],
                        ["taller", "Taller"],
                        ["cuaderno", "Cuaderno"],
                        ["proyecto", "El proyecto"],
                    ].map(([id, label]) => (
                        <a
                            key={id}
                            href={`#${id}`}
                            aria-current={page === id ? "page" : undefined}
                            onClick={(e) => {
                                e.preventDefault();
                                navigate(id);
                            }}
                        >
                            {label}
                        </a>
                    ))}
                </nav>
                <span className="local-label" aria-label="Almanaque de Aglarond · v1.1 beta «Arien»">
                    <i /> v1.1 beta «Arien»
                </span>
            </header>
            <main id="contenido" tabIndex={-1}>
                {sharedQueryActive && (
                    <aside className="shared-query-session" aria-label="Consulta compartida">
                        <p>
                            Estás usando una consulta compartida. Sus ajustes son temporales y no reemplazan las preferencias guardadas en este dispositivo.
                        </p>
                        <button type="button" className="text-button" onClick={restoreOwnPreferences}>
                            Volver a mis preferencias guardadas
                        </button>
                    </aside>
                )}
                {startup.invalidShared && !["inicio", "calendarios", "efemerides"].includes(page) && <p className="share-query-warning" role="status">El enlace compartido no era válido; se abrió la página de forma segura con la fecha y preferencias locales.</p>}
                {page === "taller" ? (
                    <Workshop
                        embedded
                        initialView={workshopInitialView}
                        route={workshopPath}
                        initialDate={date}
                        initialOptions={options}
                        initialNames={names}
                        initialSystem={system}
                        initialSecond={second}
                        initialCompare={compare}
                        initialYearView={yearView}
                        initialVertical={vertical}
                        initialSecondYearView={secondYearView}
                        initialSecondVertical={secondVertical}
                        onOpenDate={openWorkshopDate}
                        initialShireSyncScheme={
                            options.shireSync >= 0
                                ? options.shireSync
                                : -1
                        }
                        initialShireStartDate={options.shireSync < 0 ? options.shireEpoch : undefined}
                    />
                ) : page === "inicio" ? (
                    <HomePage
                        date={date}
                        today={today}
                        timeZone={timeZone}
                        mode={dateTracking.mode}
                        day={day}
                        month={month}
                        year={year}
                        error={error}
                        idPrefix="home"
                        onDayChange={setDay}
                        onMonthChange={setMonth}
                        onYearChange={setYear}
                        onSubmit={applyDate}
                        onToday={chooseToday}
                        options={options}
                        names={names}
                        results={results}
                        activeSystem={system}
                        onOpenCalendar={(nextSystem) => {
                            if (nextSystem) chooseSystem(nextSystem);
                            navigate("calendarios");
                        }}
                        onOptionsChange={updateOptions}
                        onChooseSystem={chooseSystem}
                        navigate={navigate}
                        shareState={shareState}
                        shareError={startup.invalidShared}
                    />
                ) : page === "efemerides" ? (
                    <EphemeridesPage
                        date={date}
                        today={today}
                        timeZone={timeZone}
                        mode={dateTracking.mode}
                        day={day}
                        month={month}
                        year={year}
                        error={error}
                        idPrefix="ephemerides"
                        onDayChange={setDay}
                        onMonthChange={setMonth}
                        onYearChange={setYear}
                        onSubmit={applyDate}
                        onToday={chooseToday}
                        options={options}
                        names={names}
                        results={results}
                        activeSystem={system}
                        onOpenCalendar={(nextSystem) => {
                            if (nextSystem) chooseSystem(nextSystem);
                            navigate("calendarios");
                        }}
                        onOptionsChange={updateOptions}
                        onChooseSystem={chooseSystem}
                        navigate={navigate}
                        onOpenGuide={() => navigate("guia/8")}
                        shareState={shareState}
                        shareError={startup.invalidShared}
                    />
                ) : page === "calendarios" ? (
                    <>
                        <section className="hero">
                            <div>
                                <div className="eyebrow hero-kicker">
                                    <span /> CALENDARIOS DE TOLKIEN · EDICIÓN EN
                                    ESPAÑOL
                                </div>
                                <h1>
                                    El tiempo en
                                    <br />
                                    la <em>Tierra Media.</em>
                                </h1>
                                <p>
                                    Hay días para contar y días para celebrar.
                                    <br className="desktop-break" /> Encuentra
                                    tu fecha entre los calendarios de la
                                    Comarca, Rivendel y Gondor.
                                </p>
                            </div>
                            <div className="hero-seal">
                                <span className="seal-line" />
                                <Badge />
                                <span className="seal-caption">
                                    DESDE EL SMIAL
                                    <br />
                                    <strong>AGLAROND</strong>
                                </span>
                                <span className="seal-line" />
                            </div>
                            <span className="hero-index" aria-hidden="true">
                                APÉNDICE
                                <br />
                                <b>D</b>
                            </span>
                        </section>
                        <Introduction />
                        <section
                            className="consultation"
                            aria-label="Consultar una fecha"
                        >
                            <div>
                                <span className="eyebrow">
                                    El punto de partida
                                </span>
                                <h2>Elige un día de nuestro calendario</h2>
                                <p className="date-mode-status" aria-live="polite">
                                    {dateTracking.mode === "today" ? (
                                        <><strong>Hoy · seguimiento activo.</strong> Se actualizará con la fecha local del dispositivo.</>
                                    ) : (
                                        <><strong>Consulta manual.</strong> Hoy es {civilDate(civilDateFromParts(today))}; la fecha consultada se mantendrá hasta que elijas otra o pulses Hoy.</>
                                    )}
                                </p>
                            </div>
                            <form onSubmit={applyDate}>
                                <label>
                                    Día
                                    <input
                                        name="day"
                                        type="number"
                                        value={day}
                                        onChange={(e) => setDay(e.target.value)}
                                        required
                                        aria-describedby={
                                            error ? "date-error" : undefined
                                        }
                                    />
                                </label>
                                <label>
                                    Mes
                                    <select
                                        name="month"
                                        value={month}
                                        onChange={(e) =>
                                            setMonth(e.target.value)
                                        }
                                    >
                                        {civilMonths.map((m, i) => (
                                            <option key={i} value={i}>
                                                {m}
                                            </option>
                                        ))}
                                    </select>
                                </label>
                                <label>
                                    Año
                                    <input
                                        name="year"
                                        type="number"
                                        value={year}
                                        onChange={(e) =>
                                            setYear(e.target.value)
                                        }
                                        required
                                    />
                                </label>
                                <button
                                    className="primary-button"
                                    type="submit"
                                >
                                    Consultar <span aria-hidden="true">→</span>
                                </button>
                                <button
                                    type="button"
                                    className="today-button"
                                    aria-pressed={dateTracking.mode === "today"}
                                    onClick={chooseToday}
                                >
                                    Hoy
                                </button>
                            </form>
                            {error && (
                                <p
                                    className="form-error"
                                    id="date-error"
                                    role="alert"
                                >
                                    {error}
                                </p>
                            )}
                        </section>
                        <ShareQueryControl state={shareState} initialError={startup.invalidShared} />
                        <div className="section-title calendar-section-title">
                            <div>
                                <span className="eyebrow">
                                    Un día, cinco cómputos
                                </span>
                                <h2>Tu viaje por el calendario</h2>
                            </div>
                            <button
                                type="button"
                                className={`compare-button ${
                                    compare ? "active" : ""
                                }`}
                                aria-pressed={compare}
                                aria-label={
                                    compare
                                        ? "Cerrar comparación"
                                        : "Comparar calendarios"
                                }
                                onClick={() => setCompare(!compare)}
                            >
                                <span aria-hidden="true">▤</span>{" "}
                                {compare
                                    ? "Cerrar comparación"
                                    : "Comparar calendarios"}
                            </button>
                        </div>
                        <div
                            className="system-tabs"
                            role="group"
                            aria-label="Elegir calendario"
                        >
                            {systems.map((s) => (
                                <button
                                    type="button"
                                    key={s.id}
                                    className={system === s.id ? "active" : ""}
                                    aria-pressed={system === s.id}
                                    onClick={() => chooseSystem(s.id)}
                                >
                                    <CalendarIcon system={s.id} />
                                    {s.short}
                                </button>
                            ))}
                        </div>
                        {names === "es" && (
                            <p className="naming-note">
                                Nombres de la opción inglesa traducidos al
                                español. Los meses y días hobbits no coinciden
                                necesariamente con los gregorianos del mismo
                                nombre.
                            </p>
                        )}
                        {names === "appendixD" && (
                            <p className="naming-note">
                                En la Comarca se muestran las formas documentadas
                                en la tabla del Apéndice D de ediciones revisadas
                                en español. En Rivendel y Gondor se conservan los
                                rótulos de interfaz en español; el glosario ofrece
                                las grafías inglesas como apoyo. Esto no altera el
                                cómputo ni la sincronización.
                            </p>
                        )}
                        {names === "bree" && (
                            <p className="naming-note">
                                Esta opción cambia los nombres de Bree; no
                                selecciona otro cómputo ni modifica las reglas
                                del calendario.
                            </p>
                        )}
                        <div
                            className={`workspace ${
                                compare ? "comparison-workspace" : ""
                            }`}
                        >
                            <div className="calendar-column">
                                <div className="nomenclature">
                                    <label>
                                        Nombres del calendario
                                        <select
                                            value={names}
                                            onChange={(e) =>
                                                setNames(
                                                    e.target.value as Names
                                                )
                                            }
                                        >
                                            <option value="es">
                                                Español · a partir del inglés
                                            </option>
                                            <option value="appendixD">
                                                Nomenclatura del Apéndice D en español · recomendada
                                            </option>
                                            <option value="original">
                                                Originales · nombres hobbits y quenya
                                            </option>
                                            <option value="sindarin">
                                                Sindarin · hobbit en Comarca
                                            </option>
                                            <option value="english">
                                                Inglés del proyecto original
                                            </option>
                                            <option value="bree">
                                                Nombres de Bree · solo cambia la nomenclatura
                                            </option>
                                        </select>
                                    </label>
                                    <span>
                                        {options.traditional
                                            ? "Reglas tradicionales"
                                            : "Consulta moderna"}{" "}
                                        <span aria-hidden="true">·</span>{" "}
                                        {system === "rivendell"
                                            ? options.rivendellSync < 0
                                                ? "Origen personalizado"
                                                : rivendellSchemes[
                                                      options.rivendellSync
                                                  ]
                                            : options.shireSync < 0
                                            ? "Origen personalizado"
                                            : shireSchemes[options.shireSync]}
                                    </span>
                                </div>
                                <div
                                    className={
                                        compare ? "comparison-calendars" : ""
                                    }
                                >
                                    <SharedCalendarPanel
                                        system={system}
                                        focus={civilDateFromParts(focus)}
                                        date={date}
                                        options={options}
                                        names={names}
                                        onFocus={(nextFocus) => setFocus(civilDateParts(nextFocus))}
                                        onSelect={chooseDate}
                                        yearView={yearView}
                                        vertical={vertical}
                                        onYearViewChange={setYearView}
                                        onVerticalChange={setVertical}
                                    />
                                    {compare && (
                                        <div className="second-calendar">
                                            <label>
                                                Comparar con
                                                <select
                                                    value={second}
                                                    onChange={(e) =>
                                                        setSecond(
                                                            e.target
                                                                .value as System
                                                        )
                                                    }
                                                >
                                                    {systems.map((s) => (
                                                        <option
                                                            key={s.id}
                                                            value={s.id}
                                                        >
                                                            {s.name}
                                                        </option>
                                                    ))}
                                                </select>
                                            </label>
                                            <SharedCalendarPanel
                                                system={second}
                                                focus={civilDateFromParts(secondFocus)}
                                                date={date}
                                                options={options}
                                                names={names}
                                                onFocus={(nextFocus) => setSecondFocus(civilDateParts(nextFocus))}
                                                onSelect={chooseDate}
                                                compact
                                                yearView={secondYearView}
                                                vertical={secondVertical}
                                                onYearViewChange={setSecondYearView}
                                                onVerticalChange={setSecondVertical}
                                            />
                                        </div>
                                    )}
                                </div>
                                <details className="advanced">
                                    <summary>
                                        <span>
                                            <span aria-hidden="true">⚙</span>{" "}
                                            Sincronización y opciones avanzadas
                                        </span>
                                        <span className="summary-hint">
                                            Ajustar la relación entre
                                            calendarios
                                        </span>
                                    </summary>
                                    <div className="advanced-body">
                                        <p>
                                            Estas opciones permiten explorar
                                            distintas relaciones entre
                                            calendarios. Las sincronizaciones
                                            actuales y las reglas reformadas de
                                            Rivendel son propuestas
                                            interpretativas, no fechas
                                            históricas absolutas. Su autoría y
                                            procedencia se explican en
                                            «Autoría, fuentes y licencias».
                                        </p>
                                        <div className="advanced-grid">
                                            <div className="sync-setting">
                                                <label>
                                                    Comarca y Gondor
                                                    <select
                                                    value={options.shireSync}
                                                    onChange={(e) => {
                                                        const scheme = Number(e.target.value);
                                                        updateOptions(
                                                            setShireScheme(
                                                                options,
                                                                scheme
                                                            )
                                                        );
                                                        setFocus(dateTracking.query);
                                                    }}
                                                >
                                                    {options.shireSync < 0 && (
                                                        <option value={-1}>
                                                            Personalizada
                                                        </option>
                                                    )}
                                                    {shireSchemes.map(
                                                        (s, i) => (
                                                            <option
                                                                key={i}
                                                                value={i}
                                                            >
                                                                {s}
                                                            </option>
                                                        )
                                                    )}
                                                    </select>
                                                </label>
                                                <span className="sync-explanation">
                                                    {shireSchemeDescriptions[options.shireSync]
                                                        || "Origen personalizado: equivalencia definida por el lector."}{" "}
                                                    <button
                                                        type="button"
                                                        className="text-button"
                                                        onClick={() => navigate("guia/8")}
                                                    >
                                                        Lee la explicación ampliada en la Guía
                                                    </button>
                                                </span>
                                                <button
                                                    type="button"
                                                    className="text-button sync-reset"
                                                    onClick={() => {
                                                        const restored = restoreDefaultShireSync(options);
                                                        updateOptions(restored);
                                                        setFocus(dateTracking.query);
                                                    }}
                                                >
                                                    Restablecer referencia predeterminada del Apéndice D
                                                </button>
                                            </div>
                                            <label>
                                                Rivendel
                                                <select
                                                    value={
                                                        options.rivendellSync
                                                    }
                                                    onChange={(e) => {
                                                        updateOptions(
                                                            setRivendellScheme(
                                                                options,
                                                                Number(
                                                                    e.target
                                                                        .value
                                                                )
                                                            )
                                                        );
                                                        setFocus(dateTracking.query);
                                                    }}
                                                >
                                                    {options.rivendellSync
                                                        < 0 && (
                                                        <option value={-1}>
                                                            Personalizada
                                                        </option>
                                                    )}
                                                    {rivendellSchemes.map(
                                                        (s, i) => (
                                                            <option
                                                                key={i}
                                                                value={i}
                                                            >
                                                                {s}
                                                            </option>
                                                        )
                                                    )}
                                                </select>
                                            </label>
                                            <label>
                                                Reglas de Comarca y Gondor
                                                <select
                                                    value={
                                                        options.traditional
                                                            ? "traditional"
                                                            : "modern"
                                                    }
                                                    onChange={(e) =>
                                                        updateOptions({
                                                            ...options,
                                                            traditional:
                                                                e.target.value
                                                                === "traditional",
                                                        })
                                                    }
                                                >
                                                    <option value="modern">
                                                        Adaptación moderna ·
                                                        bisiestos gregorianos
                                                    </option>
                                                    <option value="traditional">
                                                        Reglas tradicionales del
                                                        motor
                                                    </option>
                                                </select>
                                            </label>
                                            <label>
                                                Reglas de Rivendel
                                                <select
                                                    value={
                                                        options.rivendellRules
                                                    }
                                                    onChange={(e) =>
                                                        updateOptions({
                                                            ...options,
                                                            rivendellRules: e
                                                                .target
                                                                .value as RivendellRulesEnum,
                                                        })
                                                    }
                                                >
                                                    <option value="traditional">
                                                        Reglas tradicionales
                                                    </option>
                                                    <option value="reformed">
                                                        Reglas reformadas
                                                    </option>
                                                </select>
                                            </label>
                                        </div>
                                        <details className="epoch-details">
                                            <summary>
                                                Elegir fechas iniciales
                                                personalizadas
                                            </summary>
                                            <p>
                                                Son las fechas gregorianas desde
                                                las que comienza el cómputo.
                                                Admiten años negativos y año
                                                cero.
                                            </p>
                                            {[
                                                {
                                                    id: "shire",
                                                    name: "Origen de Comarca y Gondor",
                                                    value: customShire,
                                                    set: setCustomShire,
                                                },
                                                {
                                                    id: "rivendell",
                                                    name: "Origen de Rivendel",
                                                    value: customRivendell,
                                                    set: setCustomRivendell,
                                                },
                                            ].map((x) => (
                                                <fieldset key={x.id}>
                                                    <legend>{x.name}</legend>
                                                    <label>
                                                        Día
                                                        <input
                                                            type="number"
                                                            value={x.value.d}
                                                            onChange={(e) =>
                                                                x.set({
                                                                    ...x.value,
                                                                    d: e.target
                                                                        .value,
                                                                })
                                                            }
                                                        />
                                                    </label>
                                                    <label>
                                                        Mes
                                                        <select
                                                            value={x.value.m}
                                                            onChange={(e) =>
                                                                x.set({
                                                                    ...x.value,
                                                                    m: e.target
                                                                        .value,
                                                                })
                                                            }
                                                        >
                                                            {civilMonths.map(
                                                                (m, i) => (
                                                                    <option
                                                                        key={i}
                                                                        value={
                                                                            i
                                                                        }
                                                                    >
                                                                        {m}
                                                                    </option>
                                                                )
                                                            )}
                                                        </select>
                                                    </label>
                                                    <label>
                                                        Año
                                                        <input
                                                            type="number"
                                                            value={x.value.y}
                                                            onChange={(e) =>
                                                                x.set({
                                                                    ...x.value,
                                                                    y: e.target
                                                                        .value,
                                                                })
                                                            }
                                                        />
                                                    </label>
                                                </fieldset>
                                            ))}
                                            <button
                                                type="button"
                                                className="primary-button"
                                                onClick={customEpoch}
                                            >
                                                Aplicar orígenes
                                            </button>
                                            {customError && (
                                                <p role="alert">
                                                    {customError}
                                                </p>
                                            )}
                                        </details>
                                        <div className="original-tools">
                                            <strong>
                                                Taller de <External href={authorProfile}>Paul Sarando</External>
                                            </strong>
                                            <p>
                                                Sus 24 demostraciones se agrupan
                                                por comparación, calendario,
                                                historia y exportación. Se
                                                conserva cada herramienta una
                                                sola vez; algunos controles
                                                internos siguen en inglés.
                                            </p>
                                            <div>
                                                <External href="./original.html?vista=simulacion">
                                                    Abrir el taller
                                                </External>
                                            </div>
                                        </div>
                                        <div className="preferences-reset">
                                            <div>
                                                <strong>Preferencias de este dispositivo</strong>
                                                <p>{sharedQueryActive
                                                    ? "Esta consulta compartida está aislada. Restablecerla aplica los valores predeterminados solo a esta vista; tus preferencias guardadas no cambian."
                                                    : "La sincronización, los nombres, el cómputo y las vistas se guardan aquí. La fecha consultada no se conserva al recargar."}</p>
                                            </div>
                                            <button type="button" className="text-button" onClick={restorePreferences}>
                                                {sharedQueryActive ? "Restablecer temporalmente esta consulta" : "Restablecer configuración general"}
                                            </button>
                                        </div>
                                    </div>
                                </details>
                            </div>
                            <aside className="date-sidebar">
                                <div className="date-summary">
                                    <span className="eyebrow">
                                        La fecha que consultas
                                    </span>
                                    <p className="date-civil">
                                        {civilDate(date)}
                                    </p>
                                    <span className="civil-weekday">
                                        {new Intl.DateTimeFormat("es-MX", {
                                            weekday: "long",
                                        }).format(date)}
                                    </span>
                                    <div
                                        className="date-results"
                                        aria-live="polite"
                                    >
                                        {results.map((r) => (
                                            <button
                                                type="button"
                                                key={r.system.id}
                                                aria-pressed={
                                                    system === r.system.id
                                                }
                                                className={
                                                    system === r.system.id
                                                        ? "result active"
                                                        : "result"
                                                }
                                                onClick={() =>
                                                    chooseSystem(r.system.id)
                                                }
                                            >
                                                <span className="result-symbol" aria-hidden="true">
                                                    <CalendarIcon system={r.system.id} />
                                                </span>
                                                <span>
                                                    <span className="result-name">
                                                        {r.system.short}
                                                    </span>
                                                    <strong className="result-date">
                                                        {dayLabel(
                                                            r.day,
                                                            r.system.id,
                                                            names
                                                        )}
                                                    </strong>
                                                    <span className="result-year">
                                                        Año {r.cal.year}
                                                    </span>
                                                    {r.system.id === "shire" && r.day.month === 1 && r.day.day === 30 && (
                                                        <span className="result-note">Día 30 de Solmath, mes de la Comarca; no es fecha gregoriana.</span>
                                                    )}
                                                </span>
                                                <span
                                                    className="result-arrow"
                                                    aria-hidden="true"
                                                >
                                                    ↗
                                                </span>
                                            </button>
                                        ))}
                                    </div>
                                    <p className="numbering-note">
                                        La numeración depende del origen
                                        elegido; no indica automáticamente una
                                        Edad de la Tierra Media.
                                    </p>
                                </div>
                                <div className="day-note">
                                    <span className="eyebrow">
                                        {special
                                            ? "Un día para celebrar"
                                            : "Entre las páginas del almanaque"}
                                    </span>
                                    <h3>
                                        {special
                                            ? dayLabel(
                                                  selected.day,
                                                  system,
                                                  names
                                              )
                                            : system === "rivendell"
                                            ? "Un año de seis estaciones"
                                            : "Los días que quedan entre meses"}
                                    </h3>
                                    <p>
                                        {special?.note
                                            || "En estos calendarios, algunos días tienen nombre propio y quedan fuera de los meses. Su lugar en el año es parte de la historia que cuenta cada cómputo."}
                                    </p>
                                    <span className="source-label">
                                        {special?.origin
                                            || "Texto de Tolkien · Apéndice D"}
                                    </span>
                                    <button
                                        type="button"
                                        className="text-button"
                                        onClick={() => navigate("guia")}
                                    >
                                        Abrir la guía{" "}
                                        <span aria-hidden="true">→</span>
                                    </button>
                                </div>
                            </aside>
                        </div>
                        <section className="bottom-note">
                            <span aria-hidden="true">✧</span>
                            <p>
                                <strong>Una puerta al Apéndice D.</strong>{" "}
                                Consulta una fecha, explora otra tradición o
                                detente a conocer sus nombres.
                            </p>
                            <button
                                type="button"
                                onClick={() => navigate("cuaderno")}
                            >
                                Visitar el cuaderno →
                            </button>
                        </section>
                    </>
                ) : page === "guia" ? (
                    <Learn navigate={navigate} chapter={Number(readerSegment) || undefined} />
                ) : page === "glosario" ? (
                    <Glossary navigate={navigate} initialQuery={readerSegment ? decodeURIComponent(readerSegment) : ""} />
                ) : page === "cuaderno" ? (
                    <Notebook navigate={navigate} chapter={Number(readerSegment) || undefined} />
                ) : (
                    <About />
                )}
            </main>
            <footer className="site-footer">
                <div className="footer-identity">
                    <Badge />
                    <div>
                        <strong>Smial Aglarond</strong>
                        <span>Sociedad Tolkiendili de México, A.C.</span>
                    </div>
                    <img
                        src={society}
                        alt="Logo de la Sociedad Tolkiendili de México, A.C."
                    />
                </div>
                <div className="footer-credit">
                    <p>
                        Motor de cálculo de los calendarios:{" "}
                        <External href={authorProfile}>Paul Sarando</External>.
                    </p>
                    <p>
                        Edición en español basada en Shire Reckoning, con
                        autorización de su autor.
                    </p>
                    <External href={source}>
                        Código fuente original y crédito
                    </External>
                </div>
                <div className="footer-last">
                    <span>Un almanaque para lectores de Tolkien.</span>
                    <button type="button" onClick={() => navigate("proyecto")}>
                        Autoría, fuentes y licencias →
                    </button>
                </div>
            </footer>
        </>
    );
}
