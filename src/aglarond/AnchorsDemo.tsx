import React, { useState } from "react";
import { anchorData } from "./anchorArithmetic";
import "./anchors-demo.css";

const fullMonths: Record<string, string> = {
    ene: "enero", feb: "febrero", mar: "marzo", abr: "abril", may: "mayo", jun: "junio",
    jul: "julio", ago: "agosto", sep: "septiembre", oct: "octubre", nov: "noviembre", dic: "diciembre",
};
const longCivilDate = (value: string) => {
    const [day, month] = value.split(" ");
    return `${day} de ${fullMonths[month]}`;
};

function AnchorStrip({ title, anchor, first, selected, day }: {
    title: string; anchor: string; first: string; selected: string; day: number;
}) {
    return <section className="anchors-demo-model" aria-label={title}>
        <h3>{title} · 2 Yule = {anchor}</h3>
        <div className="anchors-demo-strip">
            <div><span>2 Yule</span><strong>{anchor}</strong></div>
            <div><span>Afteryule 1</span><strong>{first}</strong></div>
            <div className="is-active"><span>Afteryule {day}</span><strong>{selected}</strong></div>
        </div>
    </section>;
}

/** Demostración acotada de dos anclajes civiles; el Taller conserva el motor real. */
export default function AnchorsDemo() {
    const [day, setDay] = useState(9);
    const [anchorB, setAnchorB] = useState(25);
    const modelA = anchorData(23, day);
    const modelB = anchorData(anchorB, day);
    const difference = modelB.difference;
    const change = difference === 0 ? "Las fechas gregorianas coinciden." :
        `La fecha gregoriana de B está ${Math.abs(difference)} ${Math.abs(difference) === 1 ? "día" : "días"} ${difference > 0 ? "después" : "antes"}.`;

    return <section className="anchors-demo" aria-label="Ejercicio interactivo: dos cintas del tiempo">
        <div className="anchors-demo-controls">
            <div>
                <label htmlFor="anchors-demo-day">Día de Afteryule: <output htmlFor="anchors-demo-day">{day}</output></label>
                <input id="anchors-demo-day" type="range" min="1" max="30" step="1" value={day}
                    onChange={(event) => setDay(Number(event.currentTarget.value))} />
                <p>El mismo día hobbit en ambos modelos.</p>
            </div>
            <div>
                <label htmlFor="anchors-demo-origin">Inicio del modelo B: <output htmlFor="anchors-demo-origin">{anchorB} dic</output></label>
                <input id="anchors-demo-origin" type="range" min="20" max="27" step="1" value={anchorB}
                    onChange={(event) => setAnchorB(Number(event.currentTarget.value))} />
                <p>2 Yule del modelo A permanece en 23 de diciembre.</p>
            </div>
            <button type="button" onClick={() => { setDay(9); setAnchorB(25); }}>Restablecer ejemplo</button>
        </div>
        <div className="anchors-demo-models">
            <AnchorStrip title="Modelo A" {...modelA} day={day} />
            <AnchorStrip title="Modelo B" {...modelB} day={day} />
        </div>
        <p className="anchors-demo-result" role="status" aria-live="polite" aria-atomic="true">
            El {day} de Afteryule cae el {longCivilDate(modelA.selected)} en A y el {longCivilDate(modelB.selected)} en B. {change}
        </p>
        <p className="anchors-demo-note">Ejercicio de conteo de días gregorianos entre diciembre de 2025 y enero de 2026. Las casillas muestran hitos, no una escala continua.</p>
    </section>;
}
