/**
 * Copyright (C) 2019 Paul Sarando
 * Distributed under the Eclipse Public License (http://www.eclipse.org/legal/epl-v10.html).
 */
import React, { useState } from "react";

import { ShireCalendar } from "../../../lib";

import { CalendarCellStyle, CaptionCellStyle, DatePicker } from "../../Common";

export const ShireCalendarMonthViewHorizontalExample = (props) => {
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
                        <ShireCalendar
                            caption="Cómputo de la Comarca · vista horizontal con los nombres en inglés recogidos por Tolkien"
                            region={ShireCalendar.REGION_NAMES_TOLKIEN}
                            monthViewLayout={
                                ShireCalendar.MONTH_VIEW_HORIZONTAL
                            }
                            date={currentDate}
                            className="shire-calendar"
                        />
                    </td>
                    <td style={CalendarCellStyle}>
                        <ShireCalendar
                            caption="Cómputo de la Comarca · vista horizontal con nombres de la Comarca"
                            monthViewLayout={
                                ShireCalendar.MONTH_VIEW_HORIZONTAL
                            }
                            date={currentDate}
                            className="shire-calendar"
                        />
                    </td>
                    <td style={CalendarCellStyle}>
                        <ShireCalendar
                            caption="Cómputo de la Comarca · vista horizontal con nombres de Bree"
                            region={ShireCalendar.REGION_NAMES_BREE}
                            monthViewLayout={
                                ShireCalendar.MONTH_VIEW_HORIZONTAL
                            }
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
    title: "Shire Reckoning / Shire Calendar / Month View Horizontal",

    parameters: {
        options: { showPanel: false },
    },

    component: ShireCalendarMonthViewHorizontalExample,
    excludeStories: ["ShireCalendarMonthViewHorizontalExample"],
};

export const ComparingAllRegionNames = {
    name: "comparing all region names",
};
