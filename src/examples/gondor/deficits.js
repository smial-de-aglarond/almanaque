/**
 * Copyright (C) Paul Sarando
 * Distributed under the Eclipse Public License (http://www.eclipse.org/legal/epl-v10.html).
 */
import React from "react";

import * as GondorReckoning from "../../GondorReckoning";
import {
    fullYearDate,
    getLastDay,
    getNextDate,
    toDaysElapsed,
} from "../../Utils";
import { DisplayTableMap } from "../Common";

export const Deficits = {
    render: () => {
        // prettier-ignore
        // Assuming a year length as given in Appendix D.
        // 365:05:48:46 = 365.2421990740741
        const yearLengthDays =
            365.0
            + 5 / 24
            + 48 / (24 * 60)
            + 46 / (24 * 60 * 60);

        // Need to round off deficit/surplus decimal digits,
        // since the `realElapsed` days per solar year should only be
        // 16 significant figures,
        // due to the year length precision calculated above.
        const roundDeficit = (daysElapsed, realElapsed) => {
            let factor = 1000;
            let fixedDigits = 13;
            while (realElapsed >= factor && fixedDigits) {
                fixedDigits--;
                factor *= 10;
            }

            return (daysElapsed - realElapsed).toFixed(fixedDigits);
        };

        const formatDurationDigits = (digits) =>
            Math.floor(digits).toString().padStart(2, "0");

        const formatDeficit = (deficit) => {
            let sign = deficit < 0 ? "-" : "+";

            let days = Math.abs(deficit);
            let remainder = days - Math.floor(days);
            days = Math.floor(days);

            let hours = remainder * 24;
            remainder = hours - Math.floor(hours);
            hours = formatDurationDigits(hours);

            let mins = remainder * 60;
            remainder = mins - Math.floor(mins);
            mins = formatDurationDigits(mins);

            let secs = Math.round(remainder * 60);
            if (secs === 60) {
                // Now have to round up the minutes,
                // so just add 1/2 second to the deficit
                // and reformat the whole thing.
                const halfSec = 0.5 / (24 * 60 * 60);
                deficit = Number.parseFloat(deficit);

                return formatDeficit(
                    deficit < 0 ? deficit - halfSec : deficit + halfSec
                );
            }

            secs = formatDurationDigits(secs);

            return `${sign}${days}d:${hours}h:${mins}m:${secs}s`;
        };

        const padDeficitValue = (deficit) => {
            if (deficit >= 0) {
                deficit = "+" + deficit.toString();
            }

            return deficit.toString().padEnd(16, " ");
        };

        const deficitDisplayYear = (year) => {
            let yearLabel = "S. E.";
            if (year > 3441) {
                yearLabel = "T. E.";
                year -= 3441;
            }
            return `${yearLabel} ${year.toString().padStart(4, " ")}`;
        };

        // Finds the number of days elapsed
        // since the start of the Second Age through the end of the given year,
        // always assuming a Second Age year and leap-year rules,
        // even beyond S.A. 3441.
        // This is only for the hypothetical Second Age deficits table.
        const saYearToDaysElapsed = (year) =>
            365 * year
            + Math.floor(year / 4)
            - Math.floor(year / 100)
            + Math.floor(year / 1000) * 2;

        const startDate = fullYearDate(0, 11, 21);

        const table = {};
        const rowKeys = [];
        const saTable = {};
        const saRowKeys = [];
        const deficitMinus1Table = {};
        const deficitMinus1RowKeys = [];

        // Calculate deficits for Second and Third Age years of interest.
        [
            1,
            100,
            500,
            1000,
            2000,
            3000,
            3441,
            3441 + 1,
            3441 + 3,
            3441 + 4,
            3441 + 1000,
            3441 + 2000,
            3441 + 2058,
            3441 + 2059,
            3441 + 2060,
            3441 + 2359,
            3441 + 2360,
            3441 + 2999,
            3441 + 3000,
            3441 + 3019,
            3441 + 3020,
        ].forEach((saYear) => {
            const calendarStewards = GondorReckoning.makeGondorCalendarDates(
                // Make the calendar around a date near the middle of the year.
                fullYearDate(saYear, 5, 21),
                startDate,
                GondorReckoning.RECKONING_STEWARDS,
                GondorReckoning.RECKONING_RULES_TRADITIONAL
            );

            const nextFirstDay = getNextDate(getLastDay(calendarStewards));

            // Get the Deficit for this year.
            const year = calendarStewards.year;
            const daysElapsed = toDaysElapsed(startDate, nextFirstDay);
            const realElapsed = year * yearLengthDays;
            const deficit = roundDeficit(daysElapsed, realElapsed);

            const displayYear = deficitDisplayYear(year);

            table[displayYear] = {
                "Days Elapsed": daysElapsed.toString().padStart(7, " "),
                "Days per Solar Year": realElapsed.toPrecision(16),
                Deficit: padDeficitValue(deficit),
                "Deficit in days:hrs:min:sec": formatDeficit(deficit),
            };
            rowKeys.push(displayYear);

            // Get deficits -1day for these Third Age years.
            if (year === 3441 + 2060 || year === 3441 + 2360) {
                const deficitMinus1 = roundDeficit(
                    daysElapsed - 1,
                    realElapsed
                );
                deficitMinus1Table[displayYear] = {
                    "Deficit minus 1 day": deficitMinus1,
                    "in days:hrs:min:sec": formatDeficit(deficitMinus1),
                };
                deficitMinus1RowKeys.push(displayYear);
            }

            // Get the hypothetical deficits for these Second Age years.
            if (
                year === 3445
                || year === 5500
                || year === 5501
                || year === 5801
                || year === 6461
            ) {
                const saDisplayYear = `S. E. ${year}`;
                const saDaysElapsed = saYearToDaysElapsed(year);
                const saDeficit = roundDeficit(saDaysElapsed, realElapsed);

                saTable[saDisplayYear] = {
                    "Days Elapsed": saDaysElapsed,
                    "Days per Solar Year": realElapsed.toPrecision(16),
                    Deficit: saDeficit,
                    "in days:hrs:min:sec": formatDeficit(saDeficit),
                };
                saRowKeys.push(saDisplayYear);
            }
        });

        return (
            <>
                <p>
                    Esta tabla calcula el <em>déficit</em> para algunos años de
                    la Segunda y la Tercera Edad mediante las simulaciones de
                    los cómputos de los Reyes y los Senescales. <a href="https://github.com/psarando" target="_blank" rel="noopener noreferrer">Paul Sarando<span aria-hidden="true"> ↗</span><span className="sr-only"> (abre en una pestaña nueva)</span></a>
                    desarrolla el método y sus hipótesis en{" "}
                    <a href="https://psarando.github.io/shire-reckoning/Kings_Reckoning_Rules_and_Deficit.html" target="_blank" rel="noopener noreferrer">
                        su estudio sobre las reglas de los Reyes y el déficit
                    </a>
                    .
                </p>
                <DisplayTableMap
                    rowKeys={rowKeys}
                    colKeys={[
                        "Days Elapsed",
                        "Days per Solar Year",
                        "Deficit",
                        "Deficit in days:hrs:min:sec",
                    ]}
                    table={table}
                    ariaLabel="Déficit calculado en los Cómputos de los Reyes y los Senescales por año de la cronología."
                />
                <ul>
                    <li>
                        <b>Días transcurridos</b> cuenta desde el comienzo de
                        la Segunda Edad hasta el final del año indicado.
                    </li>
                    <li>
                        <b>Días según el año solar</b> calcula el mismo período
                        con un año de 365 días, 5 horas, 48 minutos y 46
                        segundos, duración indicada en el Apéndice D.
                    </li>
                    <li>
                        <b>Déficit</b> es la diferencia entre ambos totales:
                        negativa si faltan días y positiva si sobran.
                    </li>
                </ul>
                <p>
                    Esta tabla observa los años próximos a las adiciones
                    especiales de los Senescales: dos días en T. E. 2059 y
                    uno en T. E. 2360. La columna resta además un día al
                    déficit simulado. Es una hipótesis planteada para estudiar
                    las cifras del Apéndice D, no una regla adicional de Tolkien.
                </p>
                <DisplayTableMap
                    rowKeys={deficitMinus1RowKeys}
                    colKeys={["Deficit minus 1 day", "in days:hrs:min:sec"]}
                    table={deficitMinus1Table}
                    ariaLabel="Déficit hipotético menos un día en años de ajustes especiales del Cómputo de los Senescales."
                />
                <p>
                    La tercera tabla prolonga hipotéticamente la Segunda Edad
                    hasta S. E. 6461, equivalente a T. E. 3020, sin las
                    adiciones de los Senescales. Incluye el ajuste milenario de
                    dos días que habría correspondido a S. E. 6000.
                </p>
                <DisplayTableMap
                    rowKeys={saRowKeys}
                    colKeys={[
                        "Days Elapsed",
                        "Days per Solar Year",
                        "Deficit",
                        "in days:hrs:min:sec",
                    ]}
                    table={saTable}
                    ariaLabel="Proyección hipotética del déficit para años de la Segunda Edad."
                />
                <ul>
                    <li>
                        Si se añadieran los dos días de Mardil en T. E. 2059,
                        el déficit de S. E. 5501 coincidiría con el de T. E.
                        2060 al omitir su día bisiesto, según la columna de
                        «déficit menos un día».
                    </li>
                    <li>
                        Al incluir también el día añadido por Hador en T. E.
                        2360, el déficit de S. E. 5801 coincidiría con el de
                        T. E. 2360 si se omitiera el día bisiesto de ese año.
                    </li>
                    <li>
                        El déficit hipotético de S. E. 6461 coincidiría con el
                        de T. E. 3020 al considerar el día de Hador. Los dos
                        días de Mardil quedarían representados por el ajuste
                        milenario de S. E. 6000.
                    </li>
                </ul>
                <p>
                    Paul Sarando propone que Tolkien pudo calcular algunas
                    cifras del déficit mediante un atajo basado en la Segunda
                    Edad y ajustarlas con las adiciones especiales de los
                    Senescales. Es una interpretación de Sarando, no una
                    afirmación textual de Tolkien. Puede leerse en{" "}
                    <a href="https://psarando.github.io/shire-reckoning/Kings_Reckoning_Rules_and_Deficit.html#the-stewards-reckoning-tolkien-reckoned-mostly-correct" target="_blank" rel="noopener noreferrer">
                        su artículo sobre el Cómputo de los Senescales
                    </a>
                    .
                </p>
            </>
        );
    },
};

export default {
    title: "Shire Reckoning / Gondor Calendar",
};
