/**
 * Copyright (C) 2019 Paul Sarando
 * Distributed under the Eclipse Public License (http://www.eclipse.org/legal/epl-v10.html).
 */
import React, { useState } from "react";

import { ShireCalendar } from "../../../lib";
import { fullYearDate } from "../../../Utils";

import { CalendarCellStyle, CaptionCellStyle, DatePicker } from "../../Common";

export const ShireCalendarNewYearsDaySyncExample = (props) => {
    const [currentDate, onDateChanged] = useState(props.date || new Date());
    const newYearSyncDate = fullYearDate(1, 0, 1);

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
                    <th colSpan="3" style={CaptionCellStyle}>
                        En el Apéndice D, Tolkien comparó brevemente nuestro
                        calendario con el de la Comarca «si nuestros años
                        comenzaran en el mismo punto estacional». A continuación
                        se muestra un ejemplo de esa alineación hipotética.
                    </th>
                </tr>
                <tr>
                    <td style={CalendarCellStyle}>
                        <ShireCalendar
                            caption="Alineación de Año Nuevo · vista anual del Cómputo de la Comarca con los nombres en inglés recogidos por Tolkien"
                            region={ShireCalendar.REGION_NAMES_TOLKIEN}
                            yearView={true}
                            date={currentDate}
                            startDate={newYearSyncDate}
                            className="shire-calendar"
                        />
                    </td>
                    <td style={CalendarCellStyle}>
                        <ShireCalendar
                            caption="Alineación de Año Nuevo · vista anual del Cómputo de la Comarca con nombres de la Comarca"
                            yearView={true}
                            date={currentDate}
                            startDate={newYearSyncDate}
                            className="shire-calendar"
                        />
                    </td>
                    <td style={CalendarCellStyle}>
                        <ShireCalendar
                            caption="Alineación de Año Nuevo · vista anual del Cómputo de la Comarca con nombres de Bree"
                            region={ShireCalendar.REGION_NAMES_BREE}
                            yearView={true}
                            date={currentDate}
                            startDate={newYearSyncDate}
                            className="shire-calendar"
                        />
                    </td>
                </tr>
            </tbody>
        </table>
    );
};

export default {
    title: "Shire Reckoning / Shire Calendar / What if our years began at the same seasonal point?",

    parameters: {
        options: { showPanel: false },
    },

    component: ShireCalendarNewYearsDaySyncExample,
    excludeStories: ["ShireCalendarNewYearsDaySyncExample"],
};

export const ComparingAllRegionNames = {
    name: "comparing all region names",
};
