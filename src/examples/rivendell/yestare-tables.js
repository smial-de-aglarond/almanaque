/**
 * Copyright (C) Paul Sarando
 * Distributed under the Eclipse Public License (http://www.eclipse.org/legal/epl-v10.html).
 */
import React from "react";

import {
    getRivendellNewYearDate,
    makeRivendellCalendarDates,
} from "../../RivendellReckoning";
import { makeShireCalendarDates } from "../../ShireReckoning";
import { RECKONING_RULES_TRADITIONAL } from "../../GondorReckoning";
import {
    datesMatch,
    fullYearDate,
    getFirstDay,
    getLastDay,
    getNextDate,
} from "../../Utils";
import { DisplayTableMap, DisplayTableRows } from "../Common";

const startDateSA = fullYearDate(0, 11, 23);
const makeShireCalendar = (nextFirstDay) =>
    makeShireCalendarDates(
        nextFirstDay,
        startDateSA,
        RECKONING_RULES_TRADITIONAL
    );

const findElvesNewYear = (elvesStartDate, shireCalendar) => {
    let myd = shireCalendar.dates[183].gregorian;
    let elvesNewYear = getRivendellNewYearDate(myd, elvesStartDate);
    return shireCalendar.dates.find((date) =>
        datesMatch(date.gregorian, elvesNewYear)
    );
};

const displayYear = (year) =>
    year > 3441 + 3020
        ? `IV ${year - 3441 - 3020}`
        : year > 3441
        ? `III ${year - 3441}`
        : year > 0
        ? `II ${year}`
        : `Iys ${590 + year}`;

const RivendellReckoningNewYearsDayTables = () => {
    const gregorianTables = [];
    let table = [];
    let row = [`Años 1–12`];

    let elvesStartDate = fullYearDate(1, 2, 22);
    let calendar = makeRivendellCalendarDates(elvesStartDate, elvesStartDate);
    let nextFirstDay = getFirstDay(calendar);

    for (let year = 1; year <= 3024; year++) {
        const elvesNewYear = getFirstDay(calendar);
        row.push(`${elvesNewYear.getMonth() + 1}/${elvesNewYear.getDate()}`);

        nextFirstDay = getNextDate(getLastDay(calendar));
        calendar = makeRivendellCalendarDates(nextFirstDay, elvesStartDate);

        if (year % 12 === 0) {
            table.push(row);
            row = [`Años ${year + 1}–${year + 12}`];
        }
        if (year % 432 === 0) {
            gregorianTables.push(table);
            table = [];
        }
    }

    return (
        <>
            <p>
                Estas tablas muestran el mes y día gregorianos correspondientes
                a Yestarë durante varios años, suponiendo que el primer año de
                ambos calendarios coincide y que sus ciclos bisiestos están
                alineados. En este modelo, el primer Yestarë cae el 22 de marzo.
            </p>
            {gregorianTables.map((table, index) => (
                <DisplayTableRows
                    key={index}
                    rows={table}
                    rowHeaderFirstColumn
                    ariaLabel={`Yestarë por fechas gregorianas: años élficos ${index * 432 + 1} a ${(index + 1) * 432}.`}
                />
            ))}
        </>
    );
};

const RivendellShireNewYearsDayTables = () => {
    const shireTables = [];
    let table = [];
    let row = [`Años 1–12`];

    let elvesStartDate = fullYearDate(1, 2, 29);
    let calendar = makeShireCalendar(startDateSA);
    let nextFirstDay = getFirstDay(calendar);

    for (let year = 1; year <= 3024; year++) {
        const elvesNewYearShire = findElvesNewYear(elvesStartDate, calendar);
        row.push(`${elvesNewYearShire.month + 1}/${elvesNewYearShire.day}`);

        nextFirstDay = getNextDate(getLastDay(calendar));
        calendar = makeShireCalendar(nextFirstDay);

        if (year % 12 === 0) {
            table.push(row);
            row = [`Años ${year + 1}–${year + 12}`];
        }
        if (year % 432 === 0) {
            shireTables.push(table);
            table = [];
        }
    }

    return (
        <>
            <p>
                Estas tablas relacionan Yestarë con los meses y días de la
                Comarca, suponiendo que ambos ciclos bisiestos comienzan juntos.
                En el modelo, el primer Yestarë corresponde al 6 de Astron y
                se incluyen los días bisiestos milenarios del Cómputo de los Reyes.
            </p>
            {shireTables.map((table, index) => (
                <DisplayTableRows
                    key={index}
                    rows={table}
                    rowHeaderFirstColumn
                    ariaLabel={`Yestarë por fechas de la Comarca: años élficos ${index * 432 + 1} a ${(index + 1) * 432}.`}
                />
            ))}
        </>
    );
};

const RivendellReckoningNewYearsDayShireAlignments = () => {
    const yearRange = 12;

    const table = {};
    const yearsOfInterest = [];
    const reckoningFirstYears = [];
    let firstLoop = true;

    [
        fullYearDate(-589, 2, 23),
        fullYearDate(1, 2, 20),
        fullYearDate(1697, 2, 25),
        fullYearDate(3442, 2, 23),
        fullYearDate(5042, 2, 25),
    ].forEach((elvesStartDate) => {
        let calendar = makeShireCalendar(elvesStartDate);
        let elvesNewYearShire = findElvesNewYear(elvesStartDate, calendar);
        const elvesFirstNewYear = `${displayYear(
            elvesStartDate.getFullYear()
        )}, ${elvesNewYearShire.month + 1}/${elvesNewYearShire.day}`;
        reckoningFirstYears.push(elvesFirstNewYear);

        const lastTAYear = 3441 + 3020;
        let nextFirstDay = fullYearDate(lastTAYear - yearRange - 1, 11, 21);
        calendar = makeShireCalendar(nextFirstDay);

        for (let i = lastTAYear - yearRange; i < lastTAYear + yearRange; i++) {
            nextFirstDay = getNextDate(getLastDay(calendar));
            calendar = makeShireCalendar(nextFirstDay);
            elvesNewYearShire = findElvesNewYear(elvesStartDate, calendar);

            const shireYear = displayYear(calendar.year);
            const shireDisplayDate = `${elvesNewYearShire.month + 1}/${
                elvesNewYearShire.day
            }`;

            if (firstLoop) {
                yearsOfInterest.push(shireYear);
                table[shireYear] = {
                    [elvesFirstNewYear]: shireDisplayDate,
                };
            } else {
                table[shireYear][elvesFirstNewYear] = shireDisplayDate;
            }
        }

        firstLoop = false;
    });

    return (
        <>
            <p>
                La tabla compara posibles alineaciones de Yestarë con fechas de
                la Comarca cerca del final de la Tercera Edad. IV, III y II
                indican las edades Cuarta, Tercera y Segunda; Iys indica los
                Años del Sol de la Primera Edad en la notación original. Los
                encabezados representan posibles comienzos del Cómputo de
                Rivendel expresados como fechas prolépticas de la Comarca o del
                Cómputo de los Reyes. Cada fila muestra un año y las columnas
                muestran dónde caería Yestarë según cada supuesto.
            </p>
            <DisplayTableMap
                rowKeys={yearsOfInterest}
                colKeys={reckoningFirstYears}
                table={table}
                ariaLabel="Posibles alineaciones de Yestarë: año de la Comarca por fecha de inicio de Rivendel."
            />
        </>
    );
};

export default {
    title: "Shire Reckoning / Rivendell Calendar / New Year's Day Alignments",

    parameters: {
        options: { showPanel: false },
    },
};

export const ForGregorianDates = {
    name: "for Gregorian Dates",
    render: RivendellReckoningNewYearsDayTables,
};

export const ForShireDates = {
    name: "for Shire Dates",
    render: RivendellShireNewYearsDayTables,
};

export const PossibleShireAlignments = {
    name: "Possible Shire Alignments",
    render: RivendellReckoningNewYearsDayShireAlignments,
};
