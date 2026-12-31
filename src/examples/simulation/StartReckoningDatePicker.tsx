/**
 * Copyright (C) Paul Sarando
 * Distributed under the Eclipse Public License (http://www.eclipse.org/legal/epl-v10.html).
 */
import React from "react";

import {
    DateNumberInput,
    DateMonthSelect,
    parseDatePickerChangedDate,
} from "../Common";

interface StartDatePickerProps {
    startDate: Date;
    onCalendarStartChange: (startDate: Date) => void;
}

const StartReckoningDatePicker = (props: StartDatePickerProps) => {
    const { startDate: currentDate } = props;
    const [dayDraft, setDayDraft] = React.useState<string | null>(null);
    const [yearDraft, setYearDraft] = React.useState<string | null>(null);

    const onMonthChanged = (event: React.ChangeEvent<HTMLSelectElement>) => {
        setDayDraft(null);
        setYearDraft(null);
        const year = currentDate.getFullYear();
        const month = parseInt(event.target.value, 10);
        const day = currentDate.getDate();

        onDateChanged(year, month, day);
    };

    const onDayChanged = (event: React.ChangeEvent<HTMLInputElement>) => {
        const value = event.target.value;
        setDayDraft(value);
        const year = currentDate.getFullYear();
        const month = currentDate.getMonth();
        const day = Number.parseInt(value, 10);

        if (Number.isSafeInteger(day)) onDateChanged(year, month, day);
    };

    const onYearChanged = (event: React.ChangeEvent<HTMLInputElement>) => {
        const value = event.target.value;
        setYearDraft(value);
        if (!/^-?\d+$/.test(value)) return;
        const year = Number(value);
        const month = currentDate.getMonth();
        const day = currentDate.getDate();

        if (Number.isSafeInteger(year)) onDateChanged(year, month, day);
    };

    const onDateChanged = (year: number, month: number, day: number) => {
        const currentDate = parseDatePickerChangedDate(year, month, day);

        if (currentDate) {
            props.onCalendarStartChange(currentDate);
        }
    };

    return (
        <table style={{ margin: "auto" }}>
            <tbody>
                <tr>
                    <th colSpan={2}>Inicio del cómputo</th>
                </tr>
                <tr>
                    <th>Año:</th>
                    <th>
                        <DateNumberInput
                            type="text"
                            inputMode="text"
                            className="date-time-input date-time-input--year"
                            value={yearDraft ?? currentDate.getFullYear()}
                            onChange={onYearChanged}
                            onBlur={() => setYearDraft(null)}
                            aria-label="Año gregoriano de inicio del cómputo"
                        />
                    </th>
                </tr>
                <tr>
                    <th>
                        <DateMonthSelect
                            value={currentDate.getMonth()}
                            onChange={onMonthChanged}
                            aria-label="Mes gregoriano de inicio del cómputo"
                        />
                    </th>
                    <th>
                        <DateNumberInput
                            value={dayDraft ?? currentDate.getDate()}
                            onChange={onDayChanged}
                            onBlur={() => setDayDraft(null)}
                            aria-label="Día gregoriano de inicio del cómputo"
                        />
                    </th>
                </tr>
            </tbody>
        </table>
    );
};

export default StartReckoningDatePicker;
