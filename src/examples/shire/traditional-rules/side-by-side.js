/**
 * Copyright (C) 2019 Paul Sarando
 * Distributed under the Eclipse Public License (http://www.eclipse.org/legal/epl-v10.html).
 */
import React from "react";

import { ShireCalendar, GondorCalendar } from "../../../lib";
import { fullYearDate } from "../../../Utils";

import { CalendarCellStyle, CaptionCellStyle } from "../../Common";

export const ShireCalendarTraditionalRulesExample = () => {
    const secondAgeStartDate = fullYearDate(0, 11, 23);

    const ta1300 = fullYearDate(3441 + 1300, 5, 20);
    const ta1601 = fullYearDate(3441 + 1601, 5, 19);
    const ta3019 = fullYearDate(3441 + 3019, 2, 14);

    return (
        <table>
            <tbody>
                <tr>
                    <th colSpan="3" style={CaptionCellStyle}>
                        El Apéndice D describe reglas bisiestas de Gondor
                        distintas de las gregorianas. Este ejemplo aplica esas
                        reglas tradicionales a los calendarios de la Comarca y
                        Bree, relacionados con los de Gondor al final de la
                        Tercera Edad. La fecha inicial elegida representa el
                        comienzo de la Segunda Edad dentro de la simulación.
                        La reforma de la Comarca se muestra a partir de T. E. 2703 (
                        <a href="https://psarando.github.io/shire-reckoning/Middle-earth-simulation.html#shire-reform" target="_blank" rel="noopener noreferrer">
                            año aproximado propuesto para la reforma
                        </a>
                        ). La presentación original marca por defecto el 6 de
                        Astron y el 2 de Blotmath como fiestas, aunque ese uso
                        corresponde a después de T. E. 3019. Los detalles de
                        personalización de esas marcas están en el{" "}
                        <a href="https://github.com/psarando/shire-reckoning/blob/master/CHANGELOG.md#320-2018-03-25" target="_blank" rel="noopener noreferrer">
                            registro de cambios 3.2.0
                        </a>{" "}
                        del proyecto original.
                    </th>
                </tr>
                <tr>
                    <td style={CalendarCellStyle}>
                        <ShireCalendar
                            caption={
                                <>
                                    Bree Reckoning for T.A. 1300
                                    <br />
                                    (the year Hobbits first settled in Bree)
                                    <br />
                                    Year view with Bree month and weekday names.
                                </>
                            }
                            calendarRules={
                                GondorCalendar.RECKONING_RULES_TRADITIONAL
                            }
                            region={ShireCalendar.REGION_NAMES_BREE}
                            yearView={true}
                            date={ta1300}
                            startDate={secondAgeStartDate}
                            className="shire-calendar"
                        />
                    </td>
                    <td style={CalendarCellStyle}>
                        <ShireCalendar
                            caption={
                                <>
                                    Shire Reckoning for T.A. 1601
                                    <br />
                                    (the year Hobbits first colonized the Shire)
                                    <br />
                                    Year view with Shire month and weekday
                                    names.
                                </>
                            }
                            calendarRules={
                                GondorCalendar.RECKONING_RULES_TRADITIONAL
                            }
                            yearView={true}
                            date={ta1601}
                            startDate={secondAgeStartDate}
                            className="shire-calendar"
                        />
                    </td>
                    <td style={CalendarCellStyle}>
                        <ShireCalendar
                            caption={
                                <>
                                    Shire Reckoning for T.A. 3019
                                    <br />
                                    (date of the destruction of the One Ring)
                                    <br />
                                    Year view with Tolkien month and weekday
                                    names.
                                </>
                            }
                            calendarRules={
                                GondorCalendar.RECKONING_RULES_TRADITIONAL
                            }
                            region={ShireCalendar.REGION_NAMES_TOLKIEN}
                            yearView={true}
                            date={ta3019}
                            startDate={secondAgeStartDate}
                            className="shire-calendar"
                        />
                    </td>
                </tr>
            </tbody>
        </table>
    );
};

export default {
    title: "Shire Reckoning / Shire Calendar / Traditional Rules",

    parameters: {
        options: { showPanel: false },
    },

    component: ShireCalendarTraditionalRulesExample,
    excludeStories: ["ShireCalendarTraditionalRulesExample"],
};

export const ForSelectYearsInHobbitHistory = {
    name: "for select years in Hobbit history",
};
