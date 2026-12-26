/**
 * Copyright (C) 2019 Paul Sarando
 * Distributed under the Eclipse Public License (http://www.eclipse.org/legal/epl-v10.html).
 */
import React from "react";

import { GondorCalendar } from "../../../lib";
import { fullYearDate } from "../../../Utils";

import { CalendarCellStyle, CaptionCellStyle } from "../../Common";

export const GondorCalendarTraditionalRulesExample = () => {
    const secondAgeStartDate = fullYearDate(0, 11, 23);

    const sa32 = fullYearDate(32, 5, 22);
    const ta2060 = fullYearDate(3441 + 2060, 5, 22);
    const ta3019 = fullYearDate(3441 + 3019, 2, 14);

    return (
        <table>
            <tbody>
                <tr>
                    <th colSpan="3" style={CaptionCellStyle}>
                        Tolkien describe en el Apéndice D reglas bisiestas de
                        Gondor que difieren de las gregorianas. Este ejemplo
                        activa las reglas tradicionales de los Reyes, los
                        Senescales y el Nuevo Cómputo. La fecha inicial
                        seleccionada representa el comienzo de la Segunda Edad
                        dentro de la simulación; su equivalencia gregoriana es
                        una elección del modelo.
                    </th>
                </tr>
                <tr>
                    <td style={CalendarCellStyle}>
                        <GondorCalendar
                            caption={
                                <>
                                    Kings' Reckoning for S.A. 32
                                    <br />
                                    (first King of Númenor crowned)
                                    <br />
                                    Year view in Sindarin
                                </>
                            }
                            calendarRules={
                                GondorCalendar.RECKONING_RULES_TRADITIONAL
                            }
                            reckoning={GondorCalendar.RECKONING_KINGS}
                            language={GondorCalendar.LANGUAGE_SINDARIN}
                            yearView={true}
                            date={sa32}
                            startDate={secondAgeStartDate}
                            className="shire-calendar"
                        />
                    </td>
                    <td style={CalendarCellStyle}>
                        <GondorCalendar
                            caption={
                                <>
                                    Stewards' Reckoning for T.A. 2060
                                    <br />
                                    (first year of Stewards' Reckoning)
                                    <br />
                                    Year view in English
                                </>
                            }
                            calendarRules={
                                GondorCalendar.RECKONING_RULES_TRADITIONAL
                            }
                            reckoning={GondorCalendar.RECKONING_STEWARDS}
                            language={GondorCalendar.LANGUAGE_ENGLISH}
                            yearView={true}
                            date={ta2060}
                            startDate={secondAgeStartDate}
                            className="shire-calendar"
                        />
                    </td>
                    <td style={CalendarCellStyle}>
                        <GondorCalendar
                            caption={
                                <>
                                    New Reckoning for T.A. 3019
                                    <br />
                                    (date of the destruction of the One Ring)
                                    <br />
                                    Year view in Quenya
                                </>
                            }
                            calendarRules={
                                GondorCalendar.RECKONING_RULES_TRADITIONAL
                            }
                            reckoning={GondorCalendar.RECKONING_NEW}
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
    title: "Shire Reckoning / Gondor Calendar / Traditional Rules",

    parameters: {
        options: { showPanel: false },
    },

    component: GondorCalendarTraditionalRulesExample,
    excludeStories: ["GondorCalendarTraditionalRulesExample"],
};

export const ForSelectYearsInMiddleEarthHistory = {
    name: "for select years in Middle-earth history",
};
