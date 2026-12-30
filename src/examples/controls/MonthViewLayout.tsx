/**
 * Copyright (C) Paul Sarando
 * Distributed under the Eclipse Public License (http://www.eclipse.org/legal/epl-v10.html).
 */
import React from "react";

import { MonthLayoutEnum } from "../../ui/controls/MonthViewLayout";

import "../../ui/tolkien-calendars.css";

interface MonthViewLayoutProps {
    layout: MonthLayoutEnum;
    onMonthViewLayoutChange: React.ChangeEventHandler<HTMLSelectElement>;
    calendarLabel?: string;
}

const MonthViewLayout = ({
    layout,
    onMonthViewLayoutChange,
    calendarLabel = "calendario",
}: MonthViewLayoutProps) => {
    return (
        <div>
            Orientación:
            <br />
            <select
                className="month-layout-select"
                value={layout}
                onChange={onMonthViewLayoutChange}
                aria-label={`Orientación del ${calendarLabel}`}
            >
                <option value={MonthLayoutEnum.VERTICAL}>Vertical</option>
                <option value={MonthLayoutEnum.HORIZONTAL}>Horizontal</option>
            </select>
        </div>
    );
};

export default MonthViewLayout;
