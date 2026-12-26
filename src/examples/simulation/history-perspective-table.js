/**
 * Copyright (C) Paul Sarando
 * Distributed under the Eclipse Public License (http://www.eclipse.org/legal/epl-v10.html).
 */
import React from "react";

import { DatesOfInterest } from "./DatesOfInterest";
import { DisplayTableRows } from "../Common";

const DatesOfInterestHistoryPerspectiveTable = () => {
    const table = [["Año de la simulación", "Año de la Tierra Media", "Acontecimiento"]];

    DatesOfInterest.forEach((event) => {
        if (event.label === "") return;

        let year = event.year - 4441;
        let bce = "";
        if (year < 1) {
            year *= -1;
            year++;
            bce = " a. e. c.";
        }

        table.push([`${year}${bce}`, event.displayDate, event.label]);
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
                IV indica la Cuarta Edad; III, la Tercera; II, la Segunda; y
                Iys, los Años del Sol de la Primera Edad en la notación del
                simulador original.
            </p>
            <DisplayTableRows rows={table} />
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
