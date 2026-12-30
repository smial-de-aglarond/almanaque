import React from "react";
import manuscript from "../../Bases_teoricas_Almanaque_de_Aglarond.md";
import AnchorsDemo from "./AnchorsDemo";
import solstices from "./assets/01_solsticios.svg";
import lunarPhases from "./assets/02_fases_lunares.svg";
import shireYear from "./assets/03_anio_comarca.svg";
import anchorsDiagram from "./assets/04_anclajes.svg";
import twoYestare from "./assets/05_dos_yestare.svg";
import "./editorial-navigation.css";

type Part = "guia" | "cuaderno";
const sections = manuscript
    .split(/(?=^## \d+\.|^## Fuentes y alcance|^## Verificaciones de integración)/m)
    .filter((s) => /^## (?:\d+\.|Fuentes y alcance)/.test(s));
const guideSections = sections.filter((s) => /^## [1-9]\./m.test(s));
const notebookSections = sections.filter((s) => /^## 1[0-2]\./m.test(s));
const exercises: Record<number, { label: string; id: string; route?: string }[]> = {
    1: [{ label: "Comprender por qué cambia la fecha", id: "guia-8", route: "guia/8" }],
    2: [{ label: "Comparar calendarios", id: "comparador" }],
    3: [{ label: "Ver los cinco cómputos", id: "comparador" }],
    4: [{ label: "Ver un año ordinario · 2025", id: "comarca-2025", route: "taller/comarca-anual/guia-4/comarca-2025" }, { label: "Ver un año bisiesto · 2024", id: "comarca-2024", route: "taller/comarca-anual/guia-4/comarca-2024" }],
    5: [{ label: "Ver las seis estaciones", id: "rivendel-estacion" }, { label: "Comparar Yestarë con el gregoriano", id: "rivendel-gregoriano" }],
    6: [{ label: "Comparar los cómputos de Gondor", id: "gondor-anual" }, { label: "Ver la distribución estacional", id: "gondor-estacional" }],
    7: [{ label: "Probar el comienzo del día", id: "comienzo-dia", route: "taller/simulacion/guia-7/comienzo-dia" }],
    8: [{ label: "Comprobarlo en los cinco almanaques · 23 dic", id: "yule-23", route: "taller/comparador/guia-8/yule-23" }, { label: "Comparar el origen del 25 dic", id: "yule-25", route: "taller/comparador/guia-8/yule-25" }],
    9: [{ label: "Reconstrucción de Yestarë 3019 · Luna 2020–21", id: "elfico-2020", route: "taller/nuevo-elfico/guia-9/elfico-2020" }, { label: "Mismo hito · Beda", id: "elfico-beda", route: "taller/nuevo-elfico/guia-9/elfico-beda" }],
    10: [{ label: "Abrir 8 Rethe · Luna 2020–21", id: "luna-rethe-8", route: "taller/simulacion/cuaderno-10/luna-rethe-8" }, { label: "Abrir 24 Rethe · Luna 2020–21", id: "luna-rethe-24", route: "taller/simulacion/cuaderno-10/luna-rethe-24" }, { label: "Explorar el modelo lunar de 1941–42", id: "luna-1941" }, { label: "Explorar el modelo lunar de 2017–18", id: "luna-2017" }],
    11: [{ label: "Examinar la deriva de Rivendel", id: "rivendel-gregoriano" }],
    12: [{ label: "Examinar el déficit de Gondor", id: "deficits" }],
};

const figures: Record<string, { src: string; alt: string }> = {
    "01_solsticios": { src: solstices, alt: "En junio el norte se inclina hacia el Sol; en diciembre lo hace el sur." },
    "02_fases_lunares": { src: lunarPhases, alt: "Las ocho fases lunares, desde la Luna nueva hasta la menguante; la orientación es ilustrativa." },
    "03_anio_comarca": { src: shireYear, alt: "Doce meses de treinta días, cinco fiestas fuera de los meses y Sobrelithe en los años bisiestos." },
    "04_anclajes": { src: anchorsDiagram, alt: "El 9 de Afteryule corresponde al 1 de enero o al 3 si cambiamos el anclaje de 2 Yule." },
    "05_dos_yestare": { src: twoYestare, alt: "En la reconstrucción de 3019, Yestarë de Rivendel se calcula cerca del encuentro histórico de Celeborn y Thranduil, fechado el 6 de Astron; Cormallen sucede dos días después." },
};

function figure(id: string, caption: string, key: string): React.ReactNode {
    const item = figures[id];
    if (!item) return null;
    return <figure className="theory-figure" key={key}><img src={item.src} alt={item.alt} loading="lazy" /><a className="theory-figure-expand" href={item.src} target="_blank" rel="noopener noreferrer" aria-label={`Abrir diagrama ampliado: ${item.alt}`}>Ampliar diagrama ↗</a><figcaption>{caption}</figcaption></figure>;
}

function inline(text: string, navigate: (route: string) => void): React.ReactNode[] {
    const pattern = /(\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*|\*[^*]+\*)/g;
    return text.split(pattern).filter(Boolean).map((part, i) => {
        const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
        if (link && /^https?:\/\//i.test(link[2])) return <a key={i} href={link[2]} target="_blank" rel="noopener noreferrer">{inline(link[1], navigate)}</a>;
        if (link && link[2].startsWith("#")) return <a key={i} href={link[2]} onClick={(event) => { event.preventDefault(); navigate(link[2].slice(1)); }}>{inline(link[1], navigate)}</a>;
        if (part.startsWith("**") && part.endsWith("**")) return <strong key={i}>{inline(part.slice(2, -2), navigate)}</strong>;
        if (part.startsWith("*") && part.endsWith("*")) return <em key={i}>{inline(part.slice(1, -1), navigate)}</em>;
        return <React.Fragment key={i}>{part}</React.Fragment>;
    });
}

function renderBlocks(markdown: string, navigate: (route: string) => void): React.ReactNode[] {
    const lines = markdown.trim().split(/\r?\n/);
    const out: React.ReactNode[] = [];
    let i = 0, para: string[] = [];
    const flush = () => { if (para.length) { out.push(<p key={`p-${i}`}>{inline(para.join(" "), navigate)}</p>); para = []; } };
    while (i < lines.length) {
        const line = lines[i].trim();
        if (!line) { flush(); i++; continue; }
        if (line.startsWith(":::figure:")) {
            flush(); const [id, caption] = line.slice(":::figure:".length).split("|", 2);
            out.push(figure(id, caption || "", `figure-${i}`)); i++; continue;
        }
        if (line.startsWith(":::figure-details:")) {
            flush(); const [id, label, caption] = line.slice(":::figure-details:".length).split("|", 3);
            out.push(<details className="theory-figure-details" key={`figure-details-${i}`}><summary>{label || "Ver esquema"}</summary>{figure(id, caption || "", `figure-${i}`)}</details>); i++; continue;
        }
        if (line === ":::anchors-demo") { flush(); out.push(<AnchorsDemo key={`anchors-demo-${i}`} />); i++; continue; }
        if (/^\|/.test(line) && i + 1 < lines.length && /^\|[\s|:-]+\|?$/.test(lines[i + 1].trim())) {
            flush();
            const rows: string[][] = [];
            while (i < lines.length && /^\|/.test(lines[i].trim())) {
                const cells = lines[i].trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
                if (!cells.every((c) => /^:?-{3,}:?$/.test(c))) rows.push(cells);
                i++;
            }
            const [head, ...body] = rows;
            out.push(<div className="theory-table-wrap" key={`table-${i}`}><table className="theory-table"><thead><tr>{head?.map((c, j) => <th key={j} scope="col">{inline(c, navigate)}</th>)}</tr></thead><tbody>{body.map((row, r) => <tr key={r}>{row.map((c, j) => <td key={j}>{inline(c, navigate)}</td>)}</tr>)}</tbody></table></div>);
            continue;
        }
        if (/^(?:- |\d+\. )/.test(line)) {
            flush(); const ordered = /^\d+\. /.test(line); const items: string[] = [];
            while (i < lines.length && /^(?:- |\d+\. )/.test(lines[i].trim())) items.push(lines[i++].trim().replace(/^(?:- |\d+\. )/, ""));
            const List = ordered ? "ol" : "ul";
            out.push(<List key={`list-${i}`}>{items.map((item, j) => <li key={j}>{inline(item, navigate)}</li>)}</List>);
            continue;
        }
        if (/^### /.test(line)) { flush(); out.push(<h2 key={`h2-${i}`}>{inline(line.slice(4), navigate)}</h2>); i++; continue; }
        if (/^#{1,2} /.test(line)) { flush(); i++; continue; }
        if (/^---+$/.test(line)) { flush(); i++; continue; }
        para.push(line); i++;
    }
    flush(); return out;
}

const groups = [
    { title: "Comprender el tiempo", range: [1, 2, 3], description: "El Libro Rojo, los apéndices B y D, el cielo y los cinco cómputos." },
    { title: "Los calendarios", range: [4, 5, 6, 7], description: "La Comarca y Bree, Rivendel, Gondor y el comienzo de cada día." },
    { title: "Sincronizaciones", range: [8, 9], description: "Anclajes modernos, modelos históricos y ejercicios para comparar." },
];
const glossaryByChapter: Record<number, string[]> = {
    1: ["Cómputo de la Comarca"], 2: ["Duración media del año solar"],
    3: ["Cómputo de los Reyes", "Cómputo de los Senescales"], 4: ["Yule", "Lithe", "Sobrelithe"],
    5: ["loa", "yén", "Enderi"], 6: ["Loëndë", "Nuevo Cómputo"],
    7: ["Yestarë"], 8: ["Alineación del día 9 del primer mes hobbit"], 9: ["Astron"],
    10: ["Rethe"], 11: ["Yestarë"], 12: ["Cómputo de los Reyes"],
};
const kindleNotes: Partial<Record<number, React.ReactNode>> = {
    1: <aside className="chapter-reference"><h2>Cómo localizar las fuentes en esta edición</h2><p>Ejemplar Kindle de <em>El retorno del Rey</em>, traducción de Luis Domènech y Matilde Horne, edición revisada de Minotauro (Editorial Planeta), ISBN digital 978-84-450-7793-1. Los créditos del ejemplar (p. Kindle 755) indican © 1980, 2024 Editorial Planeta y primera edición electrónica EPUB de julio de 2010. Las páginas 604–613 del Apéndice D y 726–734 de sus notas se observaron con Bookerly en tamaño mínimo, nivel 1. Estos números cambian con la tipografía y el dispositivo; el apartado y el tema de cada nota permiten localizar los pasajes en otras ediciones.</p><p>También cotejamos la tabla de meses de <em>El Señor de los Anillos. Edición ilustrada por el autor (cantos tintados)</em>, edición en español de 2025, Minotauro (Editorial Planeta), ISBN 978-84-450-1958-0. Ambas ediciones acreditan la traducción de Luis Domènech y Matilde Horne, con revisión coordinada por Martin Simonson y realizada por Mónica Sanz Rodríguez. <a href="https://www.planetadelibros.com/libro-el-senor-de-los-anillos-3-el-retorno-del-rey/356025?soporte=47931" target="_blank" rel="noopener noreferrer">Ficha editorial de la edición digital 2024 (abre una pestaña nueva)</a> · <a href="https://www.planetadelibros.com/libro-el-senor-de-los-anillos-edicion-ilustrada-por-el-autor-cantos-tintados/409003" target="_blank" rel="noopener noreferrer">Ficha editorial de la edición ilustrada 2025 (abre una pestaña nueva)</a>.</p></aside>,
    4: <aside className="chapter-reference"><h2>Notas y tabla del Apéndice D</h2><p>La tabla visual de meses y días de la edición en español revisada de 2024 (Kindle, ISBN 978-84-450-7793-1) y la edición ilustrada de 2025 (ISBN 978-84-450-1958-0) documenta las formas que usamos como nomenclatura recomendada: por ejemplo, Postyule para Afteryule y Antelithe para Forelithe. La tabla aparece como imagen, así que una búsqueda textual incompleta no permite descartarlas. No reproducimos sus páginas ni ilustraciones.</p><ol><li>Nota 1, p. Kindle 726: posición de Lithe, Día de Año Medio y Sobrelithe respecto de meses y semanas.</li><li>Nota 2, p. 726: los dos días de Yule, Sobrelithe y la cosecha de S. R. 1420.</li><li>Otra nota marcada 2, p. 727: duración media del año solar. La numeración está duplicada en este ejemplar digital.</li><li>Nota 3, p. 728: inicios de la numeración hobbit y la de Bree.</li><li>Nota 4, p. 729: el «viernes primero» y la organización semanal.</li><li>Notas 5–6, pp. 730–731: costumbres invernales y registros familiares y documentales de la Comarca.</li><li>Nota 7, p. 732: una decisión de traducción en la canción de Bilbo.</li></ol><p className="source-label">Apéndice D y notas de la edición Kindle consultada por Aglarond, letra mínima. Las páginas Kindle son localizadores secundarios: cambian con tipografía y dispositivo. Las notas no llevan autoría individual identificada en el ejemplar.</p></aside>,
    6: <aside className="chapter-reference"><h2>Notas de Gondor e Imladris</h2><p>La nota 8 del Apéndice D, p. Kindle 733, compara Yestarë en el Nuevo Cómputo e Imladris; la nota 9, p. 734, menciona la conmemoración del primer sonido del cuerno en la Comarca. Las páginas Kindle son localizadores secundarios del ejemplar consultado.</p></aside>,
};
const numberOf = (section: string) => Number(section.match(/^## (\d+)\./)?.[1]);
const titleOf = (section: string) => section.match(/^## (.+)$/m)?.[1] || "Capítulo";

export default function TheoreticalContent({ part, chapter, navigate }: { part: Part; chapter?: number; navigate: (route: string) => void }) {
    const selected = part === "guia" ? guideSections : notebookSections;
    const current = selected.find((s) => numberOf(s) === chapter);
    const base = part === "guia" ? "guia" : "cuaderno";
    const destination = (n: number) => `${n <= 9 ? "guia" : "cuaderno"}/${n}`;
    if (!current) return <section className="editorial-index" aria-labelledby="editorial-index-title">
        <span className="eyebrow">{part === "guia" ? "GUÍA DE LOS CALENDARIOS" : "CUADERNO DE AGLAROND"}</span>
        <h1 id="editorial-index-title">{part === "guia" ? "Comprender el tiempo de la Tierra Media" : "Leer el cielo y los siglos"}</h1>
        <p className="lead">{part === "guia" ? "Nueve capítulos para descubrir por qué cada pueblo cuenta el tiempo de manera distinta. Comienza por lo esencial y abre solo el tema que quieras explorar." : "Tres lecturas para acompañar la novela, observar el cielo y comprender las correcciones de los calendarios."}</p>
        {(part === "guia" ? groups : [{ title: "Lecturas del Cuaderno", range: [10, 11, 12], description: "La Luna, la deriva de Imladris y el déficit de Gondor." }]).map((group) => <section className="editorial-index-group" key={group.title}><h2>{group.title}</h2><p>{group.description}</p><div className="editorial-index-grid">{group.range.map((n) => { const section = selected.find((s) => numberOf(s) === n)!; return <button type="button" className="editorial-index-card" key={n} onClick={() => navigate(destination(n))}><span>{String(n).padStart(2, "0")}</span><strong>{titleOf(section).replace(/^\d+\.\s*/, "")}</strong><span aria-hidden="true">→</span></button>; })}</div></section>)}
        {part === "guia" && <div className="theoretical-sources"><h2>Fuentes y alcance de esta edición</h2>{renderBlocks(sections.find((s) => s.startsWith("## Fuentes y alcance"))?.replace(/^## .+\r?\n/, "") || "", navigate)}</div>}
    </section>;

    const n = numberOf(current), index = selected.indexOf(current);
    return <article className="editorial-chapter" id={`capitulo-${n}`} aria-labelledby={`capitulo-${n}-titulo`}>
        <nav className="editorial-breadcrumb" aria-label="Ruta de lectura"><button type="button" onClick={() => navigate(base)}>← Índice de {part === "guia" ? "la Guía" : "Cuaderno"}</button><span>Capítulo {index + 1} de {selected.length}</span></nav>
        <header><span className="eyebrow">{part === "guia" ? groups.find((g) => g.range.includes(n))?.title : "CUADERNO DE AGLAROND"}</span><h1 id={`capitulo-${n}-titulo`}>{titleOf(current).replace(/^\d+\.\s*/, "")}</h1></header>
        <div className="editorial-chapter-body">
            {renderBlocks(current.replace(/^## .+\r?\n/, ""), navigate)}
            {n === 10 && (
                <aside className="chapter-reference lunar-date-reference">
                    <h2>El 8 de Rethe: tres relatos bajo una misma Luna</h2>
                    <p>
                        El 8 de Rethe de 1419 pertenece a la cronología interna de la
                        Guerra del Anillo y corresponde al 8 de marzo de 3019 en el
                        Apéndice B. Su nota 32 aclara que las fechas de la narración
                        se expresan según el Cómputo de la Comarca. En esa jornada
                        narrativa se entrelazan tres recorridos —no necesariamente en
                        el mismo instante—; la cronología registra la llegada de
                        Gandalf y Pippin a Minas Tirith el 9 de Rethe:
                    </p>
                    <ul>
                        <li>
                            <strong>Frodo y Sam:</strong> en el Libro IV, capítulo 6,
                            dejan Henneth Annûn antes del amanecer y contemplan la Luna
                            llena.{" "}<a href="https://cite.digitaltolkien.com/LR/4.06.001/" target="_blank" rel="noopener noreferrer">LR 4.06.001 ↗</a>
                        </li>
                        <li>
                            <strong>Gandalf y Pippin:</strong> en el Libro V, capítulo
                            1, avanzan hacia Minas Tirith y ven la misma Luna al
                            ponerse; su llegada a la ciudad corresponde al 9 de Rethe.
                            {" "}<a href="https://cite.digitaltolkien.com/LR/5.01.009/" target="_blank" rel="noopener noreferrer">LR 5.01.009 ↗</a>
                        </li>
                        <li>
                            <strong>Aragorn y la Compañía Gris:</strong> el Libro V,
                            capítulo 2, los sitúa en los Senderos de los Muertos desde
                            el alba hasta su llegada a Erech a medianoche.
                            {" "}<a href="https://cite.digitaltolkien.com/LR/5.02.123/" target="_blank" rel="noopener noreferrer">LR 5.02.123 ↗</a>
                        </li>
                    </ul>
                    <p>
                        Los identificadores LR del texto principal siguen el formato libro.capítulo.párrafo,
                        independiente de la paginación de cada edición. Por ejemplo, LR 4.06.001 señala
                        Libro 4, capítulo 6, párrafo 1. El esquema está documentado por el{" "}
                        <a href="https://digitaltolkien.com/citation-systems/" target="_blank" rel="noopener noreferrer">Digital Tolkien Project ↗</a>.
                        Estos enlaces ayudan a localizar los pasajes; no sustituyen el cotejo del texto completo.
                    </p>
                    <p>
                        La <a href="https://psarando.github.io/shire-reckoning/Lunar_Readalong.html" target="_blank" rel="noopener noreferrer">tabla lunar 2020–21 de Paul Sarando</a>
                        asigna el 8 de Rethe al 27 de febrero de 2021 y lo aproxima a
                        una Luna llena. Esa fecha gregoriana pertenece a una alineación
                        moderna para acompañar la relectura: no sustituye el 8 de Rethe
                        de la cronología ni significa que Tolkien situara la historia
                        en 2021. El orden de las escenas y la fecha interna proceden de
                        Tolkien; la correspondencia con 2021 es el modelo de
                        sincronización.
                    </p>
                </aside>
            )}
            {kindleNotes[n]}
        </div>
        <nav className="chapter-related" aria-label="Explorar este capítulo"><h2>Explora el tema</h2>{exercises[n]?.map(({ label, id, route }) => <button type="button" className="primary-button" key={id} onClick={() => navigate(route || `taller/${id}/${base}-${n}`)}>{label} →</button>)}<button type="button" className="text-button" onClick={() => navigate("calendarios")}>Consultar una fecha →</button><div className="chapter-glossary"><strong>En el glosario:</strong>{glossaryByChapter[n]?.map((term) => <button type="button" key={term} onClick={() => navigate(`glosario/${encodeURIComponent(term)}`)}>{term}</button>)}</div></nav>
        <nav className="chapter-pagination" aria-label="Capítulos anterior y siguiente">{index > 0 ? <button type="button" onClick={() => navigate(destination(numberOf(selected[index - 1])))}>← {titleOf(selected[index - 1]).replace(/^\d+\.\s*/, "")}</button> : <span/>}{index < selected.length - 1 ? <button type="button" onClick={() => navigate(destination(numberOf(selected[index + 1])))}>{titleOf(selected[index + 1]).replace(/^\d+\.\s*/, "")} →</button> : part === "guia" ? <button type="button" onClick={() => navigate("cuaderno/10")}>Bajo la misma Luna →</button> : <span/>}</nav>
    </article>;
}
