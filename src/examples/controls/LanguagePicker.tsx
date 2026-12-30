/**
 * Copyright (C) Paul Sarando
 * Distributed under the Eclipse Public License (http://www.eclipse.org/legal/epl-v10.html).
 */
import React from "react";

import { LanguageEnum } from "../../ui/controls/LanguagePicker";

interface LanguagePickerProps {
    language: LanguageEnum;
    onLanguageChange: React.ChangeEventHandler<HTMLSelectElement>;
    calendarLabel?: string;
}

const LanguagePicker = ({
    language,
    onLanguageChange,
    calendarLabel = "este calendario",
}: LanguagePickerProps) => {
    return (
        <div>
            Lengua de los nombres:
            <br />
            <select
                className="language-select"
                value={language}
                onChange={onLanguageChange}
                aria-label={`Lengua de los nombres del ${calendarLabel}`}
            >
                <option value={LanguageEnum.ENGLISH}>Inglés de la interfaz</option>
                <option value={LanguageEnum.QUENYA}>Quenya</option>
                <option value={LanguageEnum.SINDARIN}>Sindarin</option>
            </select>
        </div>
    );
};

export default LanguagePicker;
