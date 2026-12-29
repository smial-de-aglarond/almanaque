/**
 * Galería local: integra sin modificar los componentes y ejemplos de Paul Sarando.
 * Código original y ejemplos: Copyright (C) Paul Sarando, EPL-1.0.
 */
import React, { Suspense, lazy, useEffect, useState } from "react";
import { CalendarIcon, CalendarPanel } from "./CalendarPresentation";
import { GondorLeapYearRuleEnum } from "../GondorReckoning";
import { Names, Options, System, civilDate, defaults, shireSchemes, systems } from "./calendar";
import { ExercisePreset, presetDate, workshopRoute } from "./exercisePresets";
import "./legacy.css";

type HistoricalEvent = NonNullable<ExercisePreset["event"]>;
const historicalEventDates: Record<Exclude<HistoricalEvent, "rethe-24">, string> = {
    "elf-new-year": "III 3019 Astron 6",
    "rethe-8": "III 3019 Rethe 8",
};

function loadHistoricalExample(defaultModel: number, defaultEvent?: Exclude<HistoricalEvent, "rethe-24">) {
    return () => Promise.all([
        import("../examples/simulation/TolkienCalendars"),
        import("../examples/simulation/DatesOfInterest"),
    ]).then(([simulation, chronology]) => ({
        default: ({ preset }: { preset?: ExercisePreset }) => {
            const calendarRules = preset?.calendarRules ?? defaultModel;
            const event = preset?.event ?? defaultEvent;
            const eventDate = event === "rethe-24" ? "III 3019 Rethe 25" : event && historicalEventDates[event];
            const eventIndex = eventDate
                ? chronology.DatesOfInterest.findIndex((item) => item.displayDate === eventDate)
                : -1;
            if (eventDate && eventIndex < 0) throw new Error(`No se encontró la fecha interna ${eventDate}`);
            let date: Date | undefined;
            if (event === "rethe-24") {
                const start = chronology.SyncAges[calendarRules]?.startDates;
                if (!start) throw new Error("Modelo histórico no disponible");
                date = chronology.adjustDateForCurrentEvent(new Date(2021, 0, 1), eventIndex, start.shire, start.rivendell);
                date = new Date(date);
                date.setDate(date.getDate() - 1);
            }
            return <simulation.SimulatedTolkienCalendars
                calendarRules={calendarRules}
                selectedEvent={event === "rethe-24" ? -1 : eventIndex}
                date={date}
                exactDate={event === "rethe-24"}
                exactInternalDate={event === "rethe-24" ? "III 3019 Rethe 24" : undefined}
                timeOfDay={preset?.timeOfDay}
            />;
        },
    }));
}

function ShireYearExercise({ date, Original }: { date?: Date; Original: React.ComponentType<{ date?: Date; startDate?: Date; calendarRules?: GondorLeapYearRuleEnum }> }) {
    const [selected, setSelected] = useState(date || new Date());
    const [focus, setFocus] = useState(date || new Date());
    const [traditional, setTraditional] = useState(false);
    const [names, setNames] = useState<Names>("es");
    const options = { ...defaults(), traditional };
    const calendarRules = traditional
        ? GondorLeapYearRuleEnum.TRADITIONAL
        : GondorLeapYearRuleEnum.GREGORIAN;
    const onSelect = (next: Date) => { setSelected(next); setFocus(next); };
    return <section className="historical-workbench" aria-label="Ejercicio anual de la Comarca">
        <div className="historical-controls">
            <label>Año gregoriano de referencia<input type="number" min="1" max="9999" value={selected.getFullYear()} onChange={(event) => {
                const year = Number(event.target.value);
                if (!Number.isInteger(year) || year < 1 || year > 9999) return;
                const next = new Date(year, selected.getMonth(), selected.getDate());
                onSelect(next);
            }}/></label>
            <label>Regla de años bisiestos<select value={traditional ? "traditional" : "modern"} onChange={(event) => setTraditional(event.target.value === "traditional")}><option value="modern">Regla gregoriana para consultas modernas</option><option value="traditional">Regla tradicional del Cómputo de la Comarca</option></select></label>
            <label>Nombres de meses y días<select value={names} onChange={(event) => setNames(event.target.value as Names)}><option value="es">Español de la interfaz</option><option value="appendixD">Nomenclatura del Apéndice D en español · recomendada</option><option value="original">Nombres hobbits de la Comarca</option><option value="bree">Nombres de Bree · solo cambia la nomenclatura</option></select></label>
        </div>
        {names === "appendixD" && <p>En la Comarca se muestran las formas documentadas en la tabla del Apéndice D de ediciones revisadas en español; la forma inglesa se conserva como apoyo en el glosario. El cómputo y sus fechas permanecen iguales.</p>}
        {names === "bree" && <p>La opción de Bree cambia los nombres; conserva el mismo cómputo y las mismas reglas de la Comarca.</p>}
        <p>Fecha consultada: <strong>{civilDate(selected)}</strong>. Cambiar la regla modifica los años intercalados; conserva el mismo origen gregoriano.</p>
        <CalendarPanel system="shire" focus={focus} date={selected} options={options} names={names} onFocus={setFocus} onSelect={onSelect} initialYearView />
        <details className="historical-advanced"><summary>Ver la comparación anual original de las tres nomenclaturas</summary><Original key={selected.toDateString()} date={selected} startDate={options.shireEpoch} calendarRules={calendarRules}/></details>
    </section>;
}

const samples = [
    {
        id: "resumen-cinco",
        name: "Cinco cómputos · resumen y comparación",
        load: () => import("./FiveCalendarsOverview").then((m) => ({ default: m.FiveCalendarsOverview })),
    },
    {
        id: "busqueda-inversa",
        name: "Búsqueda inversa · fecha de la Tierra Media",
        load: () => import("./InverseSearch").then((m) => ({ default: m.InverseSearch })),
    },
    {
        id: "comparador",
        name: "Comparador original · cuatro paneles configurables",
        load: () =>
            import("../examples/TolkienCalendars").then((m) => ({
                default: m.TolkienCalendarsExample,
            })),
    },
    {
        id: "simulacion",
        name: "Simulación histórica · todas las opciones",
        load: loadHistoricalExample(2),
    },
    {
        id: "nuevo-elfico",
        name: "Reconstrucción de Yestarë · T. E. 3019",
        load: loadHistoricalExample(0, "elf-new-year"),
    },
    {
        id: "luna-1941",
        name: "Simulación lunar · 1941–42",
        load: loadHistoricalExample(4, "rethe-8"),
    },
    {
        id: "luna-2017",
        name: "Simulación lunar · 2017–18",
        load: loadHistoricalExample(3, "rethe-8"),
    },
    {
        id: "historia",
        name: "Perspectiva histórica · tabla de sucesos",
        load: () =>
            import("../examples/simulation/history-perspective-table").then(
                (m) => ({ default: m.HistoryPerspective.render })
            ),
    },
    {
        id: "icalendar",
        name: "Exportar fechas del calendario · iCalendar",
        load: () => import("./iCalendarExport").then((m) => ({ default: m.ICalendarExport })),
    },
    {
        id: "comarca-anual",
        name: "Comarca · año · tres nomenclaturas",
        load: () =>
            import("../examples/shire/year-view/side-by-side").then((m) => ({
                default: ({ date }: { date?: Date }) => <ShireYearExercise date={date} Original={m.ShireCalendarYearViewExample}/>,
            })),
    },
    {
        id: "comarca-mes",
        name: "Comarca · mes vertical",
        load: () =>
            import("../examples/shire/month-view/side-by-side").then((m) => ({
                default: m.ShireCalendarMonthViewVerticalExample,
            })),
    },
    {
        id: "comarca-horizontal",
        name: "Comarca · mes horizontal",
        load: () =>
            import("../examples/shire/month-view-horizontal/side-by-side").then(
                (m) => ({ default: m.ShireCalendarMonthViewHorizontalExample })
            ),
    },
    {
        id: "comarca-estacional",
        name: "Comarca · mismo punto estacional",
        load: () =>
            import("../examples/shire/new-years-day-sync/side-by-side").then(
                (m) => ({ default: m.ShireCalendarNewYearsDaySyncExample })
            ),
    },
    {
        id: "comarca-historico",
        name: "Comarca y Bree · reglas tradicionales",
        load: () =>
            import("../examples/shire/traditional-rules/side-by-side").then(
                (m) => ({ default: m.ShireCalendarTraditionalRulesExample })
            ),
    },
    {
        id: "gondor-anual",
        name: "Gondor · año · tres cómputos",
        load: () =>
            import("../examples/gondor/year-view/side-by-side").then((m) => ({
                default: m.GondorCalendarYearViewExample,
            })),
    },
    {
        id: "gondor-mes",
        name: "Gondor · mes vertical",
        load: () =>
            import("../examples/gondor/month-view/side-by-side").then((m) => ({
                default: m.GondorCalendarMonthViewExample,
            })),
    },
    {
        id: "gondor-horizontal",
        name: "Gondor · mes horizontal",
        load: () =>
            import(
                "../examples/gondor/month-view-horizontal/side-by-side"
            ).then((m) => ({
                default: m.GondorCalendarMonthViewHorizontalExample,
            })),
    },
    {
        id: "gondor-estacional",
        name: "Gondor · mismo punto estacional",
        load: () =>
            import("../examples/gondor/new-years-day-sync/side-by-side").then(
                (m) => ({ default: m.GondorCalendarNewYearsDaySyncExample })
            ),
    },
    {
        id: "gondor-historico",
        name: "Gondor · reglas tradicionales",
        load: () =>
            import("../examples/gondor/traditional-rules/side-by-side").then(
                (m) => ({ default: m.GondorCalendarTraditionalRulesExample })
            ),
    },
    {
        id: "deficits",
        name: "Gondor · tablas de déficit",
        load: () =>
            import("../examples/gondor/deficits").then((m) => ({
                default: m.Deficits.render,
            })),
    },
    {
        id: "rivendel-historico",
        name: "Rivendel · posibles calendarios históricos",
        load: () =>
            import("../examples/rivendell/historic/side-by-side").then((m) => ({
                default: m.RivendellCalendarHistoricExample,
            })),
    },
    {
        id: "rivendel-anual",
        name: "Rivendel · año · reglas e idiomas",
        load: () =>
            import("../examples/rivendell/year-view/side-by-side").then(
                (m) => ({ default: m.RivendellCalendarYearViewExample })
            ),
    },
    {
        id: "rivendel-estacion",
        name: "Rivendel · estaciones",
        load: () =>
            import("../examples/rivendell/season-view/side-by-side").then(
                (m) => ({ default: m.RivendellCalendarSeasonViewExample })
            ),
    },
    {
        id: "rivendel-gregoriano",
        name: "Rivendel · Año Nuevo frente al gregoriano",
        load: () =>
            import("../examples/rivendell/yestare-tables").then((m) => ({
                default: m.ForGregorianDates.render,
            })),
    },
    {
        id: "rivendel-comarca",
        name: "Rivendel · Año Nuevo frente a la Comarca",
        load: () =>
            import("../examples/rivendell/yestare-tables").then((m) => ({
                default: m.ForShireDates.render,
            })),
    },
    {
        id: "rivendel-alineaciones",
        name: "Rivendel · posibles alineaciones",
        load: () =>
            import("../examples/rivendell/yestare-tables").then((m) => ({
                default: m.PossibleShireAlignments.render,
            })),
    },
];
const components = samples.map((s) => lazy(s.load as any));
const workshopGroups = [
    {
        name: "Comparar y consultar fechas",
        ids: ["resumen-cinco", "comparador", "busqueda-inversa", "comarca-anual", "gondor-anual", "rivendel-anual"],
    },
    {
        name: "Explorar meses, estaciones y vistas",
        ids: ["comarca-mes", "comarca-horizontal", "comarca-estacional", "gondor-mes", "gondor-horizontal", "gondor-estacional", "rivendel-estacion"],
    },
    {
        name: "Reglas, ciclos y deriva",
        ids: ["comarca-historico", "gondor-historico", "deficits", "rivendel-historico", "rivendel-gregoriano", "rivendel-comarca", "rivendel-alineaciones"],
    },
    {
        name: "Historia y simulaciones",
        ids: ["simulacion", "nuevo-elfico", "luna-1941", "luna-2017", "historia"],
    },
    { name: "Exportar", ids: ["icalendar"] },
];
const workshopDescriptions: Record<string, React.ReactNode> = {
    "resumen-cinco": "Resume una misma fecha gregoriana en los cinco cómputos. Abre cualquiera de ellos en detalle y compara dos calendarios lado a lado; navegar por sus períodos no cambia la fecha consultada.",
    "busqueda-inversa": "Parte de un día interno, una fiesta o un día intercalario y busca sus equivalencias gregorianas con el motor original. Revisa el año interno y la sincronización antes de interpretar cada resultado.",
    comparador: "Conserva el comparador original de cuatro paneles: Comarca, Rivendel, Cómputo de los Senescales y Nuevo Cómputo. Puedes cambiar fechas y sincronizaciones, y ajustar por separado los dos anclajes de Gondor. Para un resumen de los cinco cómputos, incluido el de los Reyes, usa «Cinco cómputos · resumen y comparación».",
    simulacion: <>Esta herramienta reúne tres preguntas distintas: la cronología interna de la Tierra Media, descrita principalmente en el Apéndice B; las relaciones entre calendarios, explicadas en el Apéndice D; y su posible correspondencia con fechas gregorianas. El Apéndice B fecha el encuentro de Celeborn y Thranduil el 6 de abril de 3019; su nota 32 aclara que los meses y días se expresan según la Comarca, por lo que la nomenclatura traducida da 6 de Astron. El Apéndice D relaciona de forma aproximada esa fecha con el Yestarë anual de Imladris, cuyo cómputo depende de su propio anclaje y reglas. El 6 de Astron no es un inicio universal del año élfico; la fecha gregoriana mostrada pertenece al modelo seleccionado. Los esquemas lunares 1941–42, 2017–18 y 2020–21 ensayan fases que el relato describe para acompañar una relectura y la observación del cielo. Otros modelos: Beda alinea el primer año de la Cuarta Edad con 3952 a. C.; James Strom usa cálculos de Stellarium para situar el Día de Año Medio de 3019 en 4008 a. C.; Joe Bartram alinea el año hobbit 8077 con una reconstrucción publicada en 2015; y <a href="https://github.com/psarando" target="_blank" rel="noopener noreferrer">Paul Sarando<span aria-hidden="true"> ↗</span><span className="sr-only"> (abre en una pestaña nueva)</span></a> ensaya otro anclaje con Stellarium y una observación de <em>The Nature of Middle-earth</em>. Son propuestas de autores modernos, no fechas históricas establecidas por Tolkien.</>,
    "nuevo-elfico": "Reúne una reconstrucción de Yestarë en T. E. 3019 con un hito fechado por Tolkien: el encuentro de Celeborn y Thranduil el 6 de Astron. El Apéndice D da una relación aproximada con Yestarë de Imladris; el año nuevo élfico anual se calcula con el anclaje y las reglas de Rivendel. El 6 de Astron no es una fecha universal para todos los Yestarë. La equivalencia gregoriana cambia con el modelo seleccionado.",
    "luna-1941": "Relaciona fechas del relato con fases lunares reales de 1941–42. La propuesta parte de un análisis del Reader’s Companion sobre fases que Tolkien habría tenido presentes al escribir. Permite releer en paralelo con el cielo; el anclaje del año de la historia a esas fechas reales es una reconstrucción.",
    "luna-2017": "Usa que las fases de 2017–18 repiten aproximadamente las de 1941–42 tras un ciclo de 19 años. El modelo desplaza un día la alineación para colocar la luna llena importante cerca de Rethe 7/8; otras fases descritas quedan menos ajustadas. Sirve para una relectura acompañada de observación lunar, no para fechar históricamente los sucesos.",
    historia: "Ordena sucesos narrados y fechas de los apéndices para recorrer la cronología interna de la Tierra Media. Ayuda a estudiar qué ocurre antes y después; sus correspondencias gregorianas cambian con el modelo y no deben leerse como datación histórica de Tolkien.",
    "icalendar": "Prepara un archivo iCalendar con fechas concretas del año gregoriano elegido y los cómputos seleccionados. Las fechas se calculan con la sincronización y las reglas activas; el archivo no usa recurrencias anuales que oculten los desplazamientos.",
    "comarca-anual": "Presenta el año hobbit completo y permite contrastar los nombres narrativos, los de la Comarca y los de Bree. Úsalo para observar cómo se reparten meses, fiestas y días fuera de los meses; no equipara meses homónimos con meses gregorianos.",
    "comarca-mes": "Muestra un mes hobbit y sus días en una cuadrícula vertical. Cada casilla conserva la correspondencia que produce el motor bajo la sincronización activa.",
    "comarca-horizontal": "Presenta el mismo tipo de mes hobbit en una cuadrícula horizontal. La orientación cambia la lectura visual, no las reglas ni las fechas calculadas.",
    "comarca-estacional": "Compara el inicio del año hobbit con un punto estacional de nuestro calendario. Sirve para estudiar una conversión moderna; el solsticio elegido no es una equivalencia establecida por Tolkien.",
    "comarca-historico": "Contrasta la reforma del calendario de la Comarca con las reglas de Bree. Permite ver cómo cambian las fechas de los años bisiestos y los días intercalados según el cómputo descrito en el Apéndice D.",
    "gondor-anual": "Alinea los años del Cómputo de los Reyes, el de los Senescales y el Nuevo Cómputo. Úsalo para seguir cómo cambia el inicio del año y la disposición de los días; la columna gregoriana depende de una sincronización elegida.",
    "gondor-mes": "Explora un mes de Gondor en vista vertical y observa sus días frente a la fecha gregoriana configurada. La cuadrícula presenta el cómputo seleccionado, no un calendario gregoriano renombrado.",
    "gondor-horizontal": "Explora un mes de Gondor en vista horizontal. Cambia la disposición de la cuadrícula, pero conserva las reglas del cómputo seleccionado.",
    "gondor-estacional": "Compara el comienzo del año de Gondor con un anclaje estacional moderno. Ayuda a visualizar la conversión; el anclaje no es una fecha histórica afirmada por Tolkien.",
    "gondor-historico": "Activa las reglas tradicionales de los calendarios de Gondor para estudiar sus años y días intercalados. La salida muestra las reglas descritas en el Apéndice D, mientras que el anclaje gregoriano sigue siendo una elección del modelo.",
    deficits: "Representa el déficit que se acumula al comparar la duración calendárica con el año solar. Sirve para entender por qué se propusieron ajustes; las conclusiones dependen de las reglas y del período representado.",
    "rivendel-historico": "Reúne alineaciones posibles del calendario de Imladris con los cómputos de la Comarca y Gondor. Tolkien da una relación conocida para T. E. 3019; extenderla a muchos siglos requiere supuestos que esta simulación muestra como hipótesis.",
    "rivendel-anual": "Explora el loa de Imladris con sus seis estaciones, días intercalados y nombres. Permite estudiar el orden interno descrito en el Apéndice D; su posición frente al calendario gregoriano depende de la sincronización.",
    "rivendel-estacion": "Centra la vista en las seis estaciones del loa. Ayuda a comparar duración y secuencia, sin convertirlas en seis meses gregorianos.",
    "rivendel-gregoriano": "Sigue las fechas de Yestarë en años gregorianos bajo distintos anclajes. Es una comparación entre calendarios y sus reglas; no una afirmación de que Tolkien fijara esas fechas gregorianas.",
    "rivendel-comarca": "Compara Yestarë con el inicio de año de la Comarca para ver cómo se relacionan dos cómputos. El resultado anual puede variar con la sincronización elegida.",
    "rivendel-alineaciones": "Reúne propuestas de alineación entre el Año Nuevo de Imladris y el de la Comarca. Úsalo para contrastar supuestos explícitos; cada alineación moderna debe distinguirse de la relación puntual que Tolkien da para T. E. 3019.",
};
function calendarIconsForTool(id: string): System[] {
    if (id === "comparador" || id === "resumen-cinco" || id === "busqueda-inversa" || id === "simulacion" || id === "historia" || id.startsWith("luna-")) {
        return systems.map((item) => item.id);
    }
    if (id.startsWith("gondor") || id === "deficits") {
        return ["stewards", "new", "kings"];
    }
    if (id === "nuevo-elfico" || id.startsWith("rivendel")) return ["rivendell"];
    if (id.startsWith("shire") || id === "icalendar") return ["shire"];
    return ["shire"];
}

function WorkshopCalendarMark({ view }: { view: string }) {
    const iconSystems = calendarIconsForTool(view);
    if (iconSystems.length === 1) return <CalendarIcon system={iconSystems[0]} />;
    return <span className="workshop-tool-icons" aria-hidden="true">
        {iconSystems.map((system) => <CalendarIcon key={system} system={system} />)}
    </span>;
}
export function Workshop({ embedded = false, initialView, route, initialShireSyncScheme, initialShireStartDate, initialDate, initialOptions, initialNames, initialSystem, initialSecond, initialCompare, initialYearView, initialVertical, initialSecondYearView, initialSecondVertical, onOpenDate }: { embedded?: boolean; initialView?: string; route?: string; initialShireSyncScheme?: number; initialShireStartDate?: Date; initialDate?: Date; initialOptions?: Options; initialNames?: Names; initialSystem?: System; initialSecond?: System; initialCompare?: boolean; initialYearView?: boolean; initialVertical?: boolean; initialSecondYearView?: boolean; initialSecondVertical?: boolean; onOpenDate?: (date: Date, system: System, options?: Options, names?: Names) => void } = {}) {
    const initial = new URLSearchParams(location.search).get("vista");
    const [view, setView] = useState(
        samples.some((s) => s.id === initialView)
            ? initialView!
            : samples.some((s) => s.id === initial) ? initial! : "comparador"
    );
    const [activeRoute, setActiveRoute] = useState(route || location.hash.slice(1));
    useEffect(() => {
        if (samples.some((sample) => sample.id === initialView)) setView(initialView!);
    }, [initialView]);
    useEffect(() => setActiveRoute(route || location.hash.slice(1)), [route]);
    const index = samples.findIndex((s) => s.id === view);
    const Example = components[index] as React.ComponentType<Record<string, unknown>>;
    const historicalFocused = view === "nuevo-elfico" || view === "simulacion";
    const parsedRoute = workshopRoute(activeRoute);
    const preset = parsedRoute.view === view ? parsedRoute.preset : undefined;
    const returnSegment = parsedRoute.returnSegment;
    const returnMatch = /^(guia|cuaderno)-(\d+)$/.exec(returnSegment || "");
    const returnHref = returnMatch ? `#${returnMatch[1]}/${returnMatch[2]}` : null;
    const CanvasTag = embedded ? "section" : "main";
    return (
        <div className={`${embedded ? "workshop-shell embedded" : "workshop-shell"}${historicalFocused ? " historical-focused" : ""}`}>
            <header className="workshop-header">
                {!embedded && <a href="./index.html">← Volver al almanaque de Aglarond</a>}
                {embedded && returnHref && <a className="workshop-return" href={returnHref}>← Volver a la lectura</a>}
                <span className="eyebrow">EXPLORACIÓN INTERACTIVA</span>
                <h1>El Taller de los calendarios</h1>
                <p>
                    Compara cómputos, prueba modelos de sincronización y recorre
                    ejemplos históricos. Cada resultado sigue las reglas del
                    calendario elegido; una fecha gregoriana es una equivalencia
                    del modelo seleccionado. Consulta también la{" "}
                    <a href="https://psarando.github.io/shire-reckoning/Middle-earth-simulation.html" target="_blank" rel="noopener noreferrer">
                        explicación original de la simulación histórica (en inglés)
                    </a>{" "}
                    y la{" "}
                    <a href="https://psarando.github.io/shire-reckoning/Lunar_Readalong.html" target="_blank" rel="noopener noreferrer">
                        guía lunar original (en inglés)
                    </a>.
                </p>
                <label>
                    Elegir herramienta o ejemplo
                    <select
                        value={view}
                        onChange={(e) => {
                            setView(e.target.value);
                            const nextRoute = `taller/${e.target.value}${returnSegment ? `/${returnSegment}` : ""}`;
                            setActiveRoute(nextRoute);
                            history.replaceState(null, "", embedded ? `#${nextRoute}` : `?vista=${e.target.value}`);
                        }}
                    >
                        {workshopGroups.map((group) => (
                            <optgroup key={group.name} label={group.name}>
                                {group.ids.map((id) => {
                                    const s = samples.find((item) => item.id === id)!;
                                    return <option key={s.id} value={s.id}>{s.name}</option>;
                                })}
                            </optgroup>
                        ))}
                    </select>
                </label>
                <div className="workshop-explanation" aria-live="polite">
                    <div className="workshop-tool-title"><WorkshopCalendarMark view={view} /><strong>{samples[index]?.name}</strong></div>
                    <p>{workshopDescriptions[view]}</p>
                </div>
                <p className="workshop-credit">
                    Código de los calendarios y ejemplos: <a href="https://github.com/psarando" target="_blank" rel="noopener noreferrer">Paul Sarando ↗<span className="sr-only"> (abre en una pestaña nueva)</span></a> · EPL-1.0
                    ·{" "}
                    <a
                        href="https://github.com/psarando/shire-reckoning"
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        Repositorio original ↗
                    </a>
                </p>
                {view === "icalendar" && (
                    <p className="workshop-notice">
                        Esta herramienta exporta fechas concretas para el año
                        elegido; no crea recurrencias anuales. La advertencia
                        del generador original sobre Lithe 2 y Sobrelithe no
                        aplica a este archivo. La generación no certifica su
                        importación en otra aplicación.
                    </p>
                )}
            </header>
            <CanvasTag
                className="workshop-canvas"
                aria-label="Herramienta interactiva del Almanaque"
            >
                <Suspense
                    fallback={<p role="status">Cargando la herramienta…</p>}
                >
                    <div className="workshop-example-frame" data-example={view} data-preset={preset?.id || ""}>
                        <Example
                            key={`${view}/${preset?.id || "default"}`}
                            preset={preset}
                            date={preset ? presetDate(preset.date) : initialDate}
                            initialDate={preset ? presetDate(preset.date) : initialDate}
                            options={initialOptions}
                            names={initialNames}
                            onOpenInCalendars={onOpenDate}
                            initialSystem={initialSystem}
                            initialSecond={initialSecond}
                            initialCompare={initialCompare}
                            initialYearView={initialYearView}
                            initialVertical={initialVertical}
                            initialSecondYearView={initialSecondYearView}
                            initialSecondVertical={initialSecondVertical}
                            onOpenDate={onOpenDate}
                            shireSyncScheme={preset?.shireSyncScheme}
                            shireSyncLabels={view === "comparador" ? shireSchemes : undefined}
                            initialShireSyncScheme={
                                view === "comparador"
                                    ? initialShireSyncScheme
                                    : undefined
                            }
                            initialShireStartDate={
                                view === "comparador"
                                    ? initialShireStartDate
                                    : undefined
                            }
                            shireRegion={preset?.shireSyncScheme === undefined ? undefined : "shire"}
                        />
                    </div>
                </Suspense>
            </CanvasTag>
        </div>
    );
}
