/**
 * Copyright (C) Paul Sarando
 * Distributed under the Eclipse Public License (http://www.eclipse.org/legal/epl-v10.html).
 */
import React from "react";

import { ShireRegionEnum } from "../../ShireReckoning";

interface ShireRegionPickerProps {
    region: string;
    onRegionChange: React.ChangeEventHandler<HTMLSelectElement>;
    calendarLabel?: string;
}

const ShireRegionPicker = (props: ShireRegionPickerProps) => (
    <select
        className="shire-region-select"
        value={props.region}
        onChange={props.onRegionChange}
        aria-label={`Nomenclatura de ${props.calendarLabel || "la Comarca"}`}
    >
        <option value={ShireRegionEnum.TOLKIEN}>Nombres narrativos</option>
        <option value={ShireRegionEnum.SHIRE}>Nombres de la Comarca</option>
        <option value={ShireRegionEnum.BREE}>Nombres de Bree</option>
    </select>
);

export default ShireRegionPicker;
