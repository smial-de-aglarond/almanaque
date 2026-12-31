/**
 * Copyright (C) 2019 Paul Sarando
 * Distributed under the Eclipse Public License (http://www.eclipse.org/legal/epl-v10.html).
 */
import React, { useState } from "react";

import { ShireCalendar } from "../../../lib";

import { CalendarCellStyle, CaptionCellStyle, DatePicker } from "../../Common";

export const ShireCalendarYearViewExample = (props) => {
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
                        <div className="annual-calendar-scroll" role="region" tabIndex={0} aria-label="Calendario anual de la Comarca con nombres en inglés recogidos por Tolkien; usa desplazamiento horizontal para recorrerlo">
                            <ShireCalendar
                                caption="Cómputo de la Comarca · vista anual con los nombres en inglés recogidos por Tolkien"
                                region={ShireCalendar.REGION_NAMES_TOLKIEN}
                                yearView={true}
                                date={currentDate}
                                startDate={props.startDate}
                                calendarRules={props.calendarRules}
                                className="shire-calendar"
                            />
                        </div>
                    </td>
                    <td style={CalendarCellStyle}>
                        <div className="annual-calendar-scroll" role="region" tabIndex={0} aria-label="Calendario anual de la Comarca con sus nombres propios; usa desplazamiento horizontal para recorrerlo">
                            <ShireCalendar
                                caption="Cómputo de la Comarca · vista anual con nombres de la Comarca"
                                yearView={true}
                                date={currentDate}
                                startDate={props.startDate}
                                calendarRules={props.calendarRules}
                                className="shire-calendar"
                            />
                        </div>
                    </td>
                    <td style={CalendarCellStyle}>
                        <div className="annual-calendar-scroll" role="region" tabIndex={0} aria-label="Calendario anual de la Comarca con nombres de Bree; usa desplazamiento horizontal para recorrerlo">
                            <ShireCalendar
                                caption="Cómputo de la Comarca · vista anual con nombres de Bree"
                                region={ShireCalendar.REGION_NAMES_BREE}
                                yearView={true}
                                date={currentDate}
                                startDate={props.startDate}
                                calendarRules={props.calendarRules}
                                className="shire-calendar"
                            />
                        </div>
                    </td>
                </tr>
            </tbody>
        </table>
    );
};

export default {
    title: "Shire Reckoning / Shire Calendar / Year View",

    parameters: {
        options: { showPanel: false },
    },

    component: ShireCalendarYearViewExample,
    excludeStories: ["ShireCalendarYearViewExample"],
};

export const ComparingAllRegionNames = {
    name: "comparing all region names",
};
