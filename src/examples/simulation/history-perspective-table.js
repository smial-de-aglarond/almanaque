/**
 * Copyright (C) Paul Sarando
 * Distributed under the Eclipse Public License (http://www.eclipse.org/legal/epl-v10.html).
 */
import React from "react";

import { DatesOfInterest } from "./DatesOfInterest";
import { DisplayTableRows } from "../Common";
import { displayHistoricalDate } from "./eventDatePresentation";
import { spanishEventLabel } from "./eventLabels";

const DatesOfInterestHistoryPerspectiveTable = () => {
    const table = [["Año gregoriano del modelo", "Fecha interna de la cronología", "Acontecimiento"]];

    DatesOfInterest.forEach((event) => {
        if (event.label === "") return;

        let year = event.year - 4441;
        let bce = "";
        if (year < 1) {
            year *= -1;
            year++;
            bce = " a. C.";
        }

        table.push([
            `${year}${bce}`,
            displayHistoricalDate(event.displayDate),
            spanishEventLabel(event.label, DatesOfInterest.indexOf(event)),
        ]);
    });

    return (
        <>
            <p>
                Esta tabla sitúa acontecimientos de la cronología interna bajo
                una alineación moderna de ejemplo: T. E.&nbsp;3019 coincide con
                2019. Ese año gregoriano es una hipótesis de lectura, no una
                fecha establecida por Tolkien.
            </p>
            <p>
                C. C. significa Cómputo de la Comarca; S. E., Segunda Edad;
                T. E., Tercera Edad; y C. E., Cuarta Edad. Iys es la abreviatura
                que conserva el simulador para los Años del Sol de la Primera
                Edad. Los nombres propios élficos se mantienen en la forma de
                la fuente; los meses hobbits se muestran con la nomenclatura de
                la edición en español del Apéndice D.
            </p>
            <DisplayTableRows
                rows={table}
                hasHeader
                ariaLabel="Perspectiva histórica: año del modelo, fecha interna y acontecimiento"
                className="history-perspective-table"
                mobileHeaderLabels={["Año", "Fecha interna", "Acontecimiento"]}
            />
        </>
    );
};

export default {
    title: "Shire Reckoning / Middle-earth Simulation",

    parameters: {
        options: { showPanel: false },
    },
};

export const HistoryPerspective = {
    name: "Let's put the history of Middle-earth into perspective",
    render: DatesOfInterestHistoryPerspectiveTable,
};
