/**
 * Copyright (C) 2019 Paul Sarando
 * Distributed under the Eclipse Public License (http://www.eclipse.org/legal/epl-v10.html).
 */
import React, { useState } from "react";

import { GondorCalendar } from "../../../lib";

import { CalendarCellStyle, CaptionCellStyle, DatePicker } from "../../Common";
import { fullYearDate } from "../../../Utils";

export const GondorCalendarNewYearsDaySyncExample = (props) => {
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
                        comenzaran en el mismo punto estacional». Aquí se
                        muestra una alineación hipotética similar con los
                        cómputos de Gondor.
                    </th>
                </tr>
                <tr>
                    <td style={CalendarCellStyle}>
                        <GondorCalendar
                            caption="Alineación de Año Nuevo · vista anual del Cómputo de los Reyes con nombres sindarin"
                            reckoning={GondorCalendar.RECKONING_KINGS}
                            language={GondorCalendar.LANGUAGE_SINDARIN}
                            yearView={true}
                            date={currentDate}
                            startDate={newYearSyncDate}
                            className="shire-calendar"
                        />
                    </td>
                    <td style={CalendarCellStyle}>
                        <GondorCalendar
                            caption="Alineación de Año Nuevo · vista anual del Cómputo de los Senescales con nomenclatura en inglés"
                            reckoning={GondorCalendar.RECKONING_STEWARDS}
                            language={GondorCalendar.LANGUAGE_ENGLISH}
                            yearView={true}
                            date={currentDate}
                            startDate={newYearSyncDate}
                            className="shire-calendar"
                        />
                    </td>
                    <td style={CalendarCellStyle}>
                        <GondorCalendar
                            caption="Alineación de Año Nuevo · vista anual del Nuevo Cómputo con nombres quenya"
                            reckoning={GondorCalendar.RECKONING_NEW}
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
    title: "Shire Reckoning / Gondor Calendar / What if our years began at the same seasonal point?",

    parameters: {
        options: { showPanel: false },
    },

    component: GondorCalendarNewYearsDaySyncExample,
    excludeStories: ["GondorCalendarNewYearsDaySyncExample"],
};

export const ComparingAllReckonings = {
    name: "comparing all reckonings",
};
