/**
 * Copyright (C) Paul Sarando
 * Distributed under the Eclipse Public License (http://www.eclipse.org/legal/epl-v10.html).
 */
import React from "react";

import { fullYearDate } from "../Utils";
import "./examples.css";

const CalendarCellStyle = {
    verticalAlign: "top",
};

const CaptionCellStyle = {
    verticalAlign: "top",
    padding: "1rem",
    borderTopStyle: "solid",
    borderLeftStyle: "solid",
    borderRightStyle: "solid",
};

const DateNumberInput = (props: any) => (
    <input type="number" className="date-time-input" step={1} {...props} />
);

const DateMonthSelect = ({ monthFormat = "short", ...props }: any) => {
    const monthFormatter = new Intl.DateTimeFormat("es-MX", {
        month: monthFormat,
    });

    return (
        <select className="gregorian-month-picker" {...props}>
            {[...Array(12)].map((_, m) => (
                <option key={m} value={m}>
                    {monthFormatter.format(new Date(2000, m, 1))}
                </option>
            ))}
        </select>
    );
};

const parseDatePickerChangedDate = (
    year: number,
    month: number,
    day: number
) => {
    if (0 <= day && day <= 32) {
        const currentDate = fullYearDate(year, month, day);

        if (!isNaN(currentDate.getFullYear())) {
            return currentDate;
        }
    }

    return null;
};

interface DatePickerProps {
    date: Date;
    onDateChanged: (date: Date) => void;
    todayEnabled?: boolean;
    label?: string;
    className?: string;
}

const DatePicker = (props: DatePickerProps) => {
    const {
        date: currentDate,
        todayEnabled = true,
        label = "Fecha gregoriana:",
        className = "gregorian-date-picker",
    } = props;
    const controlLabel = (label || "Fecha gregoriana").replace(/[:：]\s*$/, "").trim();

    const [dayDraft, setDayDraft] = React.useState<string | null>(null);
    const [yearDraft, setYearDraft] = React.useState<string | null>(null);

    const resetDate = () => {
        setDayDraft(null);
        setYearDraft(null);
        props.onDateChanged(new Date());
    };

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
            props.onDateChanged(currentDate);
        }
    };

    return (
        <table className={className}>
            <tbody>
                <tr>
                    {label && <th>{label}</th>}
                    <th>
                        <DateMonthSelect
                            value={currentDate.getMonth()}
                            onChange={onMonthChanged}
                            monthFormat="long"
                            aria-label={`Mes de ${controlLabel}`}
                        />
                    </th>
                    <th>
                        <DateNumberInput
                            value={dayDraft ?? currentDate.getDate()}
                            onChange={onDayChanged}
                            onBlur={() => setDayDraft(null)}
                            aria-label={`Día de ${controlLabel}`}
                        />
                    </th>
                    <th>
                        <DateNumberInput
                            type="text"
                            inputMode="text"
                            className="date-time-input date-time-input--year"
                            value={yearDraft ?? currentDate.getFullYear()}
                            onChange={onYearChanged}
                            onBlur={() => setYearDraft(null)}
                            aria-label={`Año de ${controlLabel}`}
                        />
                    </th>
                    {todayEnabled && (
                        <th>
                            <button
                                className="today-button"
                                onClick={resetDate}
                            >
                                <span className="today-button-txt">Hoy</span>
                            </button>
                        </th>
                    )}
                </tr>
            </tbody>
        </table>
    );
};

const Badges = () => (
    <>
        <a
            href="https://www.npmjs.org/package/shire-reckoning"
            target="_blank"
            rel="noopener noreferrer"
        >
            <img
                src="https://img.shields.io/npm/v/shire-reckoning.svg?logo=npm"
                alt="[npm version]"
            />
        </a>
        &nbsp;
        <a href="https://reactjs.org" target="_blank" rel="noopener noreferrer">
            <img
                src="https://img.shields.io/npm/dependency-version/shire-reckoning/peer/react.svg?logo=react"
                alt="[react dependency version]"
            />
        </a>
    </>
);

const DisplayTableRows = ({
    rows,
    hasHeader = false,
    ariaLabel = "Tabla de datos del calendario",
    className,
    mobileHeaderLabels,
    rowHeaderFirstColumn = false,
}: {
    rows: React.ReactNode[][];
    hasHeader?: boolean;
    ariaLabel?: string;
    className?: string;
    mobileHeaderLabels?: string[];
    rowHeaderFirstColumn?: boolean;
}) => {
    const header = hasHeader ? rows[0] : undefined;
    const bodyRows = hasHeader ? rows.slice(1) : rows;
    return (
        <div className="aglarond-data-table-scroll" role="region" aria-label={ariaLabel} tabIndex={0}>
            <table className={`aglarond-data-table${className ? ` ${className}` : ""}`} aria-label={ariaLabel}>
                {header && (
                    <thead>
                        <tr>
                            {header.map((cell, index) => (
                                <th
                                    key={index}
                                    scope="col"
                                    aria-label={mobileHeaderLabels?.[index] && typeof cell === "string" ? cell : undefined}
                                >
                                    {mobileHeaderLabels?.[index] ? (
                                        <><span className="aglarond-table-desktop-label">{cell}</span><span className="aglarond-table-mobile-label" aria-hidden="true">{mobileHeaderLabels[index]}</span></>
                                    ) : cell}
                                </th>
                            ))}
                        </tr>
                    </thead>
                )}
                <tbody>
                    {bodyRows.map((row, rowIndex) => (
                        <tr key={rowIndex}>
                            {row.map((cell, cellIndex) => rowHeaderFirstColumn && cellIndex === 0 ? (
                                <th key={cellIndex} scope="row">{cell}</th>
                            ) : (
                                <td key={cellIndex}>{cell}</td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
};

interface DisplayTableMapProps {
    rowKeys: string[];
    colKeys: string[];
    table: { [row: string]: { [col: string]: React.ReactNode } };
    ariaLabel?: string;
}
const tableHeadingEs: Record<string, string> = {
    "Days Elapsed": "Días transcurridos",
    "Days per Solar Year": "Días según el año solar",
    "Deficit": "Déficit",
    "Deficit in days:hrs:min:sec": "Déficit en días:h:min:s",
    "Deficit minus 1 day": "Déficit menos un día",
    "in days:hrs:min:sec": "En días:h:min:s",
};
const DisplayTableMap = ({ rowKeys, colKeys, table, ariaLabel = "Tabla comparativa de cálculos" }: DisplayTableMapProps) => (
    <div className="aglarond-data-table-scroll" role="region" aria-label={ariaLabel} tabIndex={0}>
        <table className="aglarond-data-table" aria-label={ariaLabel}>
            <thead>
                <tr>
                    <th scope="col"><span className="sr-only">Año o categoría</span></th>
                    {colKeys.map((head) => (
                        <th key={head} scope="col">{tableHeadingEs[head] || head}</th>
                    ))}
                </tr>
            </thead>
            <tbody>
                {rowKeys.map((row) => (
                    <tr key={row}>
                        <th scope="row">{row}</th>
                        {colKeys.map((col) => (
                            <td key={col}>{table[row][col]}</td>
                        ))}
                    </tr>
                ))}
            </tbody>
        </table>
    </div>
);

export {
    Badges,
    CalendarCellStyle,
    CaptionCellStyle,
    DateMonthSelect,
    DateNumberInput,
    DatePicker,
    DisplayTableMap,
    DisplayTableRows,
    parseDatePickerChangedDate,
};
