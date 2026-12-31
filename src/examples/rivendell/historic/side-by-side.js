/**
 * Copyright (C) 2019 Paul Sarando
 * Distributed under the Eclipse Public License (http://www.eclipse.org/legal/epl-v10.html).
 */
import React from "react";

import { RivendellCalendar } from "../../../lib";

import { CalendarCellStyle } from "../../Common";

export const RivendellCalendarHistoricExample = () => {
    const sa1697 = new Date(590 + 1697, 8, 22);
    const ta2941 = new Date(590 + 3441 + 2941, 8, 22);
    const ta3018 = new Date(590 + 3441 + 3018, 8, 22);

    return (
        <table>
            <tbody>
                <tr>
                    <td style={CalendarCellStyle}>
                        <RivendellCalendar
                            caption={
                                <>
                                    Calendario posible (con nombres quenya)
                                    <br />
                                    de S. E. 1697:
                                    <br />
                                    año de la fundación de Rivendel
                                    <br />
                                    <br />
                                    <br />
                                </>
                            }
                            yearView={true}
                            date={sa1697}
                            startDay={21}
                            className="shire-calendar"
                        />
                    </td>
                    <td style={CalendarCellStyle}>
                        <RivendellCalendar
                            caption={
                                <>
                                    Calendario posible (con nomenclatura en inglés)
                                    <br />
                                    de T. E. 2941:
                                    <br />
                                    año en que Bilbo encuentra el Anillo Único,
                                    muere Smaug y ocurre la Batalla de los Cinco
                                    Ejércitos.
                                </>
                            }
                            language={RivendellCalendar.LANGUAGE_ENGLISH}
                            yearView={true}
                            date={ta2941}
                            startDay={21}
                            className="shire-calendar"
                        />
                    </td>
                    <td style={CalendarCellStyle}>
                        <RivendellCalendar
                            caption={
                                <>
                                    Calendario posible (con nombres sindarin)
                                    <br />
                                    de T. E. 3018–3019:
                                    <br />
                                    Los años de la Guerra del Anillo y la caída
                                    de Barad-dûr.
                                    <br />
                                    <br />
                                </>
                            }
                            language={RivendellCalendar.LANGUAGE_SINDARIN}
                            yearView={true}
                            date={ta3018}
                            startDay={21}
                            className="shire-calendar"
                        />
                    </td>
                </tr>
            </tbody>
        </table>
    );
};

export default {
    title: "Shire Reckoning / Rivendell Calendar / Possible historic calendars",

    parameters: {
        options: { showPanel: false },
    },

    component: RivendellCalendarHistoricExample,
    excludeStories: ["RivendellCalendarHistoricExample"],
};

export const ForSelectYearsInMiddleEarthHistory = {
    name: "for select years in Middle-earth history",
};
