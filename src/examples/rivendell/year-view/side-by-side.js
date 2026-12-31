/**
 * Copyright (C) 2019 Paul Sarando
 * Distributed under the Eclipse Public License (http://www.eclipse.org/legal/epl-v10.html).
 */
import React, { useState } from "react";

import { RivendellCalendar } from "../../../lib";

import { CalendarCellStyle, CaptionCellStyle, DatePicker } from "../../Common";

export const RivendellCalendarYearViewExample = (props) => {
    const [currentDate, onDateChanged] = useState(props.date || new Date());

    return (
        <table>
            <tbody>
                <tr>
                    <td colSpan="3" style={CaptionCellStyle}>
                        <DatePicker
                            date={currentDate}
                            onDateChanged={onDateChanged}
                        />
                    </td>
                </tr>
                <tr>
                    <td style={CalendarCellStyle}>
                        <RivendellCalendar
                            caption={
                                <>
                                    Calendario de Imladris
                                    <br />
                                    Vista anual con configuración predeterminada
                                    (reglas tradicionales desde el 22 de marzo,
                                    con nombres quenya)
                                </>
                            }
                            yearView={true}
                            date={currentDate}
                            className="shire-calendar"
                        />
                    </td>
                    <td style={CalendarCellStyle}>
                        <RivendellCalendar
                            caption={
                                <>
                                    Calendario de Imladris
                                    <br />
                                    Vista anual con reglas reformadas desde el
                                    25 de marzo y nomenclatura en inglés
                                </>
                            }
                            calendarRules={RivendellCalendar.REFORMED_RULES}
                            startDay={25}
                            language={RivendellCalendar.LANGUAGE_ENGLISH}
                            yearView={true}
                            date={currentDate}
                            className="shire-calendar"
                        />
                    </td>
                    <td style={CalendarCellStyle}>
                        <RivendellCalendar
                            caption={
                                <>
                                    Calendario de Imladris
                                    <br />
                                    Vista anual con reglas reformadas desde el
                                    29 de marzo y nombres sindarin
                                </>
                            }
                            calendarRules={RivendellCalendar.REFORMED_RULES}
                            startDay={29}
                            language={RivendellCalendar.LANGUAGE_SINDARIN}
                            yearView={true}
                            date={currentDate}
                            className="shire-calendar"
                        />
                    </td>
                </tr>
            </tbody>
        </table>
    );
};

export default {
    title: "Shire Reckoning / Rivendell Calendar / Year View",

    parameters: {
        options: { showPanel: false },
    },

    component: RivendellCalendarYearViewExample,
    excludeStories: ["RivendellCalendarYearViewExample"],
};

export const ComparingVariousRulesAndLanguages = {
    name: "comparing various rules and languages",
};
