/**
 * Copyright (C) Paul Sarando
 * Distributed under the Eclipse Public License (http://www.eclipse.org/legal/epl-v10.html).
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react";

import { datesMatch, fullYearDate } from "../Utils";

import { ShireRegionEnum } from "../ShireReckoning";
import { RivendellRulesEnum } from "../RivendellReckoning";

import ShireCalendar from "../ui/ShireCalendar";
import GondorCalendar from "../ui/GondorCalendar";
import RivendellCalendar from "../ui/RivendellCalendar";
import "../ui/tolkien-calendars.css";

import ShireCalendarWithControls from "./ShireCalendarWithControls";
import RivendellCalendarWithControls from "./RivendellCalendarWithControls";
import GondorCalendarWithControls from "./GondorCalendarWithControls";

import { Badges, CalendarCellStyle, DatePicker } from "./Common";
import "./examples.css";

/**
 * @property {string} label - Display label for this synchronization scheme.
 * @property {Date} startDate - The Gregorian Date of the first Shire New Year Date.
 */
interface ShireCalendarSyncScheme {
    label: string;
    startDate: Date;
}

interface ShireCalendarCustomSyncScheme extends ShireCalendarSyncScheme {
    gondorLeftStartDate: Date;
    gondorRightStartDate: Date;
}

/**
 * Shire Calendar synchronization schemes.
 * @constant
 */
const SyncShireCalendar: ShireCalendarSyncScheme[] = [
    {
        label: "Mid-year's Day with the modern summer solstice.",
        startDate: fullYearDate(0, 11, 21),
    },
    {
        label: "Shire 'January' 9 with modern New Year's Day.",
        startDate: fullYearDate(0, 11, 23),
    },
    {
        label: "Shire New Year's Day with modern Christmas Day.",
        startDate: fullYearDate(0, 11, 25),
    },
    {
        label: "Mid-year's Day with Southern Hemisphere summer solstice.",
        startDate: fullYearDate(0, 5, 22),
    },
];

/**
 * @property {string} label - Display label for this synchronization scheme.
 * @property {string} subtitle - Extra display info for this synchronization scheme.
 * @property {Date} startDate - The Gregorian Date of the first Rivendell New Year Date.
 * @property {RivendellRulesEnum} calendarRules
 */
interface RivendellCalendarSyncScheme {
    label: string;
    subtitle?: string;
    startDate: Date;
    calendarRules: RivendellRulesEnum;
}

/**
 * Rivendell Calendar synchronization schemes.
 * @constant
 */
const SyncRivendellCalendar: RivendellCalendarSyncScheme[] = [
    {
        label: `Enderi with "Hobbit Day"`,
        subtitle: "modern September 22, as Tolkien could have intended",
        startDate: fullYearDate(1, 2, 22),
        calendarRules: RivendellCalendar.TRADITIONAL_RULES,
    },
    {
        label: "Yestarë with modern March 25",
        subtitle: `as Tolkien probably intended, but using my "Reformed" rules`,
        startDate: fullYearDate(1, 2, 25),
        calendarRules: RivendellCalendar.REFORMED_RULES,
    },
    {
        label: `Yestarë with Shire 'April' 6, "more or less"`,
        subtitle: "the way it may have been by the end of the Third Age",
        startDate: fullYearDate(1, 2, 25),
        calendarRules: RivendellCalendar.TRADITIONAL_RULES,
    },
    {
        label: `with Boris Shapiro's "7th Age" Reckoning`,
        subtitle: "as detailed in http://www.elvish.org/gwaith/calendars.htm",
        startDate: fullYearDate(1, 2, 27),
        calendarRules: RivendellCalendar.TRADITIONAL_RULES,
    },
    {
        label: "Enderi with March 25",
        subtitle: "for our friends in the Southern Hemisphere",
        startDate: fullYearDate(0, 8, 22),
        calendarRules: RivendellCalendar.TRADITIONAL_RULES,
    },
];

const findRivendellSyncIndex = (
    rivendellStartDate: Date,
    rivendellCalendarRules: RivendellRulesEnum
) => {
    let rivendellSyncScheme = SyncRivendellCalendar.findIndex(
        (syncScheme) =>
            syncScheme.calendarRules === rivendellCalendarRules
            && datesMatch(syncScheme.startDate, rivendellStartDate)
    );

    if (rivendellSyncScheme < 0) {
        rivendellSyncScheme = SyncRivendellCalendar.length;
    }

    return rivendellSyncScheme;
};

const adjustRivendellAprilSyncScheme = (
    shireStartDate: Date,
    rivendellStartDate: Date,
    rivendellSyncScheme: number
) => {
    const rivendellAprilSyncScheme = SyncRivendellCalendar[2];
    rivendellAprilSyncScheme.startDate = new Date(shireStartDate);
    rivendellAprilSyncScheme.startDate.setDate(shireStartDate.getDate() + 94);

    if (
        SyncRivendellCalendar[rivendellSyncScheme] === rivendellAprilSyncScheme
    ) {
        rivendellStartDate = rivendellAprilSyncScheme.startDate;
    }

    return rivendellStartDate;
};

interface TolkienCalendarsExampleProps {
    date?: Date;
    shireSyncScheme?: number;
    /** Labels supplied by the Aglarond shell for its integrated comparator. */
    shireSyncLabels?: readonly string[];
    /** Initial preference supplied by the Aglarond shell; local changes stay within this example. */
    initialShireSyncScheme?: number;
    /** Custom general preference, supplied only after the reader applied it explicitly. */
    initialShireStartDate?: Date;
    shireRegion?: ShireRegionEnum;
}

const defaultShireSyncLabels = [
    "Día de Año Medio con el solsticio de verano del norte",
    "Día 9 del primer mes hobbit con el 1 de enero gregoriano",
    "Año Nuevo de la Comarca con Navidad",
    "Día de Año Medio con el solsticio de verano del sur",
];

export function resolveShireSyncLabel(
    index: number,
    labels?: readonly string[]
): string {
    return labels?.[index]
        || defaultShireSyncLabels[index]
        || "Sincronización personalizada";
}

export function resolveInitialShireSyncScheme(
    exercisePreset: number | undefined,
    userPreference: number | undefined
): number {
    return [exercisePreset, userPreference].find((scheme) =>
        Number.isInteger(scheme)
        && scheme !== undefined
        && scheme >= 0
        && scheme < SyncShireCalendar.length
    ) ?? 0;
}

const TolkienCalendarsExample = (props: TolkienCalendarsExampleProps) => {
    const [currentDate, setDate] = React.useState(props.date || new Date());

    const hasPresetScheme = Number.isInteger(props.shireSyncScheme)
        && (props.shireSyncScheme as number) >= 0
        && (props.shireSyncScheme as number) < SyncShireCalendar.length;
    const generalCustomStart = props.initialShireSyncScheme === -1
        && props.initialShireStartDate
        ? new Date(props.initialShireStartDate)
        : undefined;
    const initialCustomScheme: ShireCalendarCustomSyncScheme | undefined =
        !hasPresetScheme && generalCustomStart
            ? {
                label: "Sincronización personalizada",
                startDate: generalCustomStart,
                gondorLeftStartDate: new Date(generalCustomStart),
                gondorRightStartDate: new Date(generalCustomStart),
            }
            : undefined;
    const generalScheme = Number.isInteger(props.initialShireSyncScheme)
        && (props.initialShireSyncScheme as number) >= 0
        && (props.initialShireSyncScheme as number) < SyncShireCalendar.length
        ? props.initialShireSyncScheme as number
        : 0;
    const initialExampleScheme = hasPresetScheme
        ? props.shireSyncScheme as number
        : generalCustomStart
        ? SyncShireCalendar.length
        : resolveInitialShireSyncScheme(undefined, props.initialShireSyncScheme);

    const [shireAlign, setShireAlign] = React.useState(false);
    const [rivendellAlign, setRivendellAlign] = React.useState(false);

    const [shireCustomSyncScheme, setShireCustomSyncScheme] =
        React.useState<ShireCalendarCustomSyncScheme | undefined>(initialCustomScheme);
    const [shireSyncScheme, setShireSyncScheme] = React.useState(initialExampleScheme);
    const [shireStartDate, setShireStartDate] = React.useState(
        () => new Date(initialCustomScheme?.startDate || SyncShireCalendar[initialExampleScheme].startDate)
    );

    const [shireRegion, setShireRegion] = React.useState(
        props.shireRegion || ShireCalendar.REGION_NAMES_TOLKIEN
    );

    const [gondorLeftStartDate, setGondorLeftStartDate] = React.useState(
        new Date(shireStartDate)
    );
    const [gondorRightStartDate, setGondorRightStartDate] = React.useState(
        new Date(shireStartDate)
    );

    const [rivendellSyncScheme, setRivendellSyncScheme] = React.useState(0);
    const [rivendellStartDate, setRivendellStartDate] = React.useState(
        () => SyncRivendellCalendar[rivendellSyncScheme].startDate
    );
    const [rivendellCustomSyncScheme, setRivendellCustomSyncScheme] =
        React.useState<RivendellCalendarSyncScheme>();
    const [rivendellCalendarRules, setRivendellCalendarRules] = React.useState(
        () => SyncRivendellCalendar[rivendellSyncScheme].calendarRules
    );

    const onDateChanged = (currentDate: Date) => {
        setDate(currentDate);
    };

    const applyShireConfiguration = (scheme: number, customStartDate?: Date) => {
        const normalizedScheme = customStartDate
            ? SyncShireCalendar.length
            : Number.isInteger(scheme)
                && scheme >= 0
                && scheme < SyncShireCalendar.length
                ? scheme
                : 0;
        const startDate = new Date(
            customStartDate || SyncShireCalendar[normalizedScheme].startDate
        );
        const custom = customStartDate
            ? {
                label: "Sincronización personalizada",
                startDate,
                gondorLeftStartDate: new Date(startDate),
                gondorRightStartDate: new Date(startDate),
            }
            : undefined;

        setShireCustomSyncScheme(custom);
        setShireSyncScheme(normalizedScheme);
        setShireStartDate(startDate);
        setGondorLeftStartDate(new Date(startDate));
        setGondorRightStartDate(new Date(startDate));
        setRivendellStartDate(
            adjustRivendellAprilSyncScheme(
                startDate,
                rivendellStartDate,
                rivendellSyncScheme
            )
        );
    };

    const useGeneralConfiguration = () => {
        applyShireConfiguration(generalScheme, generalCustomStart);
    };

    const resetExampleConfiguration = () => {
        if (hasPresetScheme) {
            applyShireConfiguration(props.shireSyncScheme as number);
        } else {
            applyShireConfiguration(generalScheme, generalCustomStart);
        }
    };

    const generalConfigurationIsActive = generalCustomStart
        ? shireSyncScheme === SyncShireCalendar.length
            && datesMatch(shireStartDate, generalCustomStart)
        : shireSyncScheme === generalScheme;
    const exampleResetIsUseful = hasPresetScheme || !generalConfigurationIsActive;
    const activeSchemeLabel = shireSyncScheme === SyncShireCalendar.length
        ? shireCustomSyncScheme?.label || "Sincronización personalizada"
        : resolveShireSyncLabel(shireSyncScheme, props.shireSyncLabels);

    const alignChanged = (event: React.ChangeEvent<HTMLInputElement>) => {
        const checked = event.target.checked;

        setShireAlign(event.target.value === "shire" && checked);
        setRivendellAlign(event.target.value === "rivendell" && checked);
    };

    const onShireSyncChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
        let shireSyncScheme = parseInt(event.target.value, 10);
        let shireStartDate, gondorLeftStartDate, gondorRightStartDate;

        if (
            shireCustomSyncScheme
            && shireSyncScheme === SyncShireCalendar.length
        ) {
            shireStartDate = shireCustomSyncScheme.startDate;
            gondorLeftStartDate = shireCustomSyncScheme.gondorLeftStartDate;
            gondorRightStartDate = shireCustomSyncScheme.gondorRightStartDate;
        } else {
            if (shireSyncScheme === SyncShireCalendar.length) {
                shireSyncScheme = 0;
            } else if (
                shireSyncScheme === 3
                && shireRegion === ShireRegionEnum.TOLKIEN
            ) {
                setShireRegion(ShireRegionEnum.SHIRE);
            }

            shireStartDate = SyncShireCalendar[shireSyncScheme].startDate;

            gondorLeftStartDate = shireStartDate;
            gondorRightStartDate = shireStartDate;
        }

        setRivendellStartDate(
            adjustRivendellAprilSyncScheme(
                shireStartDate,
                rivendellStartDate,
                rivendellSyncScheme
            )
        );

        setShireStartDate(shireStartDate);
        setGondorLeftStartDate(gondorLeftStartDate);
        setGondorRightStartDate(gondorRightStartDate);

        setShireSyncScheme(shireSyncScheme);
    };

    const onShireStartDateChange = (shireStartDate: Date) => {
        adjustShireSyncScheme(
            shireStartDate,
            gondorLeftStartDate,
            gondorRightStartDate
        );
    };

    const onGondorLeftStartDateChange = (gondorLeftStartDate: Date) => {
        adjustShireSyncScheme(
            shireStartDate,
            gondorLeftStartDate,
            gondorRightStartDate
        );
    };

    const onGondorRightStartDateChange = (gondorRightStartDate: Date) => {
        adjustShireSyncScheme(
            shireStartDate,
            gondorLeftStartDate,
            gondorRightStartDate
        );
    };

    const adjustShireSyncScheme = (
        shireStartDate: Date,
        gondorLeftStartDate: Date,
        gondorRightStartDate: Date
    ) => {
        let shireSyncScheme = SyncShireCalendar.findIndex(
            (syncScheme) =>
                syncScheme.startDate
                && datesMatch(syncScheme.startDate, shireStartDate)
        );

        if (
            shireSyncScheme < 0
            || !datesMatch(shireStartDate, gondorLeftStartDate)
            || !datesMatch(shireStartDate, gondorRightStartDate)
        ) {
            shireSyncScheme = SyncShireCalendar.length;

            if (
                !shireCustomSyncScheme
                || !datesMatch(shireCustomSyncScheme.startDate, shireStartDate)
                || !datesMatch(
                    shireCustomSyncScheme.gondorLeftStartDate,
                    gondorLeftStartDate
                )
                || !datesMatch(
                    shireCustomSyncScheme.gondorRightStartDate,
                    gondorRightStartDate
                )
            ) {
                setShireCustomSyncScheme({
                    label: "Custom Reckoning",
                    startDate: shireStartDate,
                    gondorLeftStartDate,
                    gondorRightStartDate,
                });
            }
        }

        setRivendellStartDate(
            adjustRivendellAprilSyncScheme(
                shireStartDate,
                rivendellStartDate,
                rivendellSyncScheme
            )
        );

        setShireStartDate(shireStartDate);
        setGondorLeftStartDate(gondorLeftStartDate);
        setGondorRightStartDate(gondorRightStartDate);
        setShireSyncScheme(shireSyncScheme);
    };

    const onShireRegionChange = (
        event: React.ChangeEvent<HTMLSelectElement>
    ) => {
        setShireRegion(event.target.value as ShireRegionEnum);
    };

    const onRivendellSyncChange = (
        event: React.ChangeEvent<HTMLSelectElement>
    ) => {
        let rivendellSyncScheme = parseInt(event.target.value, 10);

        const syncScheme =
            rivendellSyncScheme < SyncRivendellCalendar.length
                ? SyncRivendellCalendar[rivendellSyncScheme]
                : rivendellCustomSyncScheme || SyncRivendellCalendar[0];

        setRivendellStartDate(syncScheme.startDate);
        setRivendellCalendarRules(syncScheme.calendarRules);

        setRivendellSyncScheme(rivendellSyncScheme);
    };

    const onRivendellStartDateChange = (rivendellStartDate: Date) => {
        const rivendellSyncScheme = findRivendellSyncIndex(
            rivendellStartDate,
            rivendellCalendarRules
        );

        if (rivendellSyncScheme === SyncRivendellCalendar.length) {
            if (
                !(
                    rivendellCustomSyncScheme
                    && datesMatch(
                        rivendellCustomSyncScheme.startDate,
                        rivendellStartDate
                    )
                )
            ) {
                setRivendellCustomSyncScheme({
                    label: "Custom Reckoning",
                    startDate: rivendellStartDate,
                    calendarRules: rivendellCalendarRules,
                });
            }
        }

        setRivendellStartDate(rivendellStartDate);
        setRivendellSyncScheme(rivendellSyncScheme);
    };

    const onRivendellRulesChange = (
        event: React.ChangeEvent<HTMLSelectElement>
    ) => {
        const rivendellCalendarRules = event.target.value as RivendellRulesEnum;
        const rivendellSyncScheme = findRivendellSyncIndex(
            rivendellStartDate,
            rivendellCalendarRules
        );

        if (rivendellSyncScheme === SyncRivendellCalendar.length) {
            if (
                !(
                    rivendellCustomSyncScheme
                    && rivendellCustomSyncScheme.calendarRules
                        === rivendellCalendarRules
                )
            ) {
                setRivendellCustomSyncScheme({
                    label: "Custom Reckoning",
                    startDate: rivendellStartDate,
                    calendarRules: rivendellCalendarRules,
                });
            }
        }

        setRivendellCalendarRules(rivendellCalendarRules);
        setRivendellSyncScheme(rivendellSyncScheme);
    };

    let shireCellClassName = "";
    if (shireAlign) {
        shireCellClassName = " align-shire-calendar";
    }
    let rivendellCellClassName = "";
    if (rivendellAlign) {
        rivendellCellClassName = " align-rivendell-calendar";
    }

    const shireSyncSchemes = [...SyncShireCalendar];
    if (shireCustomSyncScheme) {
        shireSyncSchemes.push(shireCustomSyncScheme);
    }

    const shireSyncOptions = shireSyncSchemes.map((sync, i) => {
        return (
            <option key={i} value={i}>
                {resolveShireSyncLabel(i, props.shireSyncLabels)}
            </option>
        );
    });

    const rivendellSyncSchemes = [...SyncRivendellCalendar];
    if (rivendellCustomSyncScheme) {
        rivendellSyncSchemes.push(rivendellCustomSyncScheme);
    }

    const rivendellSyncOptions = rivendellSyncSchemes.map((sync, i) => {
        return (
            <option key={i} value={i}>
                {[
                    "Enderi con el 22 de septiembre (Día del Hobbit; hipótesis)",
                    "Yestarë con el 25 de marzo (reglas reformadas)",
                    "Yestarë con el 6 de Astron de la Comarca (aproximado)",
                    "Propuesta de la Séptima Edad de Boris Shapiro",
                    "Enderi con el 25 de marzo (hemisferio sur)",
                ][i] || "Sincronización personalizada"}
            </option>
        );
    });

    return (
        <>
        {(props.initialShireSyncScheme !== undefined || hasPresetScheme) && (
            <section className="aglarond-example-context" aria-label="Modelo del comparador">
                <div>
                    <strong>Modelo activo:</strong> {activeSchemeLabel}
                    <p>Este ejercicio mantiene su configuración local. Sus equivalencias gregorianas dependen del modelo y no cambian las fechas internas del relato.</p>
                </div>
                <div className="aglarond-example-actions">
                    {!generalConfigurationIsActive && (
                        <button type="button" onClick={useGeneralConfiguration}>
                            Usar mi sincronización de Comarca y Gondor
                        </button>
                    )}
                    {exampleResetIsUseful && (
                        <button type="button" onClick={resetExampleConfiguration}>
                            Restablecer la sincronización del ejemplo
                        </button>
                    )}
                </div>
            </section>
        )}
        <table>
            <tbody>
                <tr>
                    <td colSpan={2} className="gregorian-comparison-date-cell">
                        <DatePicker
                            date={currentDate}
                            onDateChanged={onDateChanged}
                            label="Fecha gregoriana del comparador:"
                        />
                    </td>
                </tr>
                <tr>
                    <th className="sync-calendar-controls">
                        Sincronizar la Comarca
                        <br />
                        <select
                            value={shireSyncScheme}
                            onChange={onShireSyncChange}
                            aria-label="Sincronización de la Comarca y los cómputos de Gondor"
                        >
                            {shireSyncOptions}
                        </select>
                    </th>
                    <th className="sync-calendar-controls">
                        Sincronizar Rivendel
                        <br />
                        <select
                            value={rivendellSyncScheme}
                            onChange={onRivendellSyncChange}
                            aria-label="Sincronización del Cómputo de Rivendel"
                        >
                            {rivendellSyncOptions}
                        </select>
                    </th>
                </tr>
                <tr>
                    <th>
                        <input
                            type="checkbox"
                            value="shire"
                            checked={shireAlign}
                            onChange={alignChanged}
                            aria-label="Intentar alinear el año de la Comarca con el de Rivendel"
                        />
                        Intentar alinear el año de la Comarca con el de Rivendel
                    </th>
                    <th>
                        <input
                            type="checkbox"
                            value="rivendell"
                            checked={rivendellAlign}
                            onChange={alignChanged}
                            aria-label="Intentar alinear el año de Rivendel con el de la Comarca"
                        />
                        Intentar alinear el año de Rivendel con el de la Comarca
                    </th>
                </tr>
                <tr>
                    <td
                        style={CalendarCellStyle}
                        className={shireCellClassName}
                    >
                        <ShireCalendarWithControls
                            region={shireRegion}
                            date={currentDate}
                            startDate={shireStartDate}
                            onCalendarStartChange={onShireStartDateChange}
                            onRegionChange={onShireRegionChange}
                            yearView={shireAlign || rivendellAlign}
                        />
                    </td>
                    <td
                        style={CalendarCellStyle}
                        className={rivendellCellClassName}
                    >
                        <RivendellCalendarWithControls
                            date={currentDate}
                            startDate={rivendellStartDate}
                            calendarRules={rivendellCalendarRules}
                            onCalendarStartChange={onRivendellStartDateChange}
                            onCalendarRulesChange={onRivendellRulesChange}
                            yearView={shireAlign || rivendellAlign}
                        />
                    </td>
                </tr>
                <tr>
                    <td style={CalendarCellStyle}>
                        <GondorCalendarWithControls
                            language={GondorCalendar.LANGUAGE_ENGLISH}
                            monthViewLayout={
                                GondorCalendar.MONTH_VIEW_HORIZONTAL
                            }
                            date={currentDate}
                            startDate={gondorLeftStartDate}
                            onCalendarStartChange={onGondorLeftStartDateChange}
                            className="shire-calendar gondor-calendar stewards-calendar"
                        />
                    </td>
                    <td style={CalendarCellStyle}>
                        <GondorCalendarWithControls
                            reckoning={GondorCalendar.RECKONING_NEW}
                            date={currentDate}
                            startDate={gondorRightStartDate}
                            onCalendarStartChange={onGondorRightStartDateChange}
                            className="shire-calendar gondor-calendar new-reckoning-calendar"
                        />
                    </td>
                </tr>
            </tbody>
        </table>
        </>
    );
};

const srcStyle = {
    border: "1px solid",
    margin: "auto",
    padding: 8,
};

const TolkienCalendarsWithInstructions = (
    props: TolkienCalendarsExampleProps
) => (
    <>
        <TolkienCalendarsExample {...props} />
        <br />
        <br />
        The following example shows how a default Shire Calendar, with the
        default styles, may be added to an HTML page. Note that React, ReactDOM,
        and this library's modules are linked from{" "}
        <a href="https://www.jsdelivr.com/" target="_blank" rel="noopener noreferrer">jsDelivr</a>.
        <pre style={srcStyle}>
            <code>
                {`
<!DOCTYPE html>
<html lang="en">
    <head>
        <meta charset="UTF-8" />

        <title>Shire Reckoning</title>

        <script type="text/javascript" src="https://cdn.jsdelivr.net/npm/react@18/umd/react.production.min.js"></script>
        <script type="text/javascript" src="https://cdn.jsdelivr.net/npm/react-dom@18/umd/react-dom.production.min.js"></script>

        <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/shire-reckoning/lib/TolkienCalendars.css"/>
        <script type="text/javascript" src="https://cdn.jsdelivr.net/npm/shire-reckoning/lib/TolkienCalendars.js"></script>
    </head>
    <body>
        <div id="shire-calendar"></div>
        <script type="text/javascript">
            const root ReactDOM.createRoot(
                document.getElementById("shire-calendar")
            );
            root.render(
                React.createElement(TolkienCalendars.ShireCalendar, {
                    className: "shire-calendar",
                    caption: true,
                })
            );
        </script>
    </body>
</html>
                `}
            </code>
        </pre>
        Most of the remaining examples also include a <code>source</code>{" "}
        subfolder. So if there is a view in one of these examples you prefer,
        look under its <code>source/javascript</code> subfolder for the view you
        would like to use in your HTML page. Then click that view and a{" "}
        <code>React.createElement</code> code block will display below the
        preview, which can be used on your page in place of the{" "}
        <code>React.createElement</code> block above.
        <br />
        <br />
        <Badges />
        <br />
        To use this library as an ES6 module, for example in an app created by{" "}
        <a href="https://facebook.github.io/react/docs/installation.html#creating-a-single-page-application" target="_blank" rel="noopener noreferrer">
            create-react-app
        </a>
        , first install this library as a dependency by adding{" "}
        <code>shire-reckoning</code> to your app's{" "}
        <a href="https://docs.npmjs.com/files/package.json#dependencies" target="_blank" rel="noopener noreferrer">
            package.json
        </a>
        , then run <code>npm install</code>. Then update the default{" "}
        <code>App.js</code> file with the following code, which will render the
        default Shire, Rivendell, and Gondor Calendars with the included styles.
        <pre style={srcStyle}>
            <code>
                {`
import React from "react";

import { ShireCalendar, RivendellCalendar, GondorCalendar } from "shire-reckoning";
import "shire-reckoning/lib/TolkienCalendars.css";

import "./App.css";

function App() {
    return (
        <div className="App">
            <ShireCalendar className="shire-calendar" caption={true} />
            <RivendellCalendar className="shire-calendar" caption={true} />
            <GondorCalendar className="shire-calendar" caption={true} />
        </div>
    );
}

export default App;
                `}
            </code>
        </pre>
    </>
);

const meta = {
    title: "Shire Reckoning / All Tolkien Calendars",

    parameters: {
        options: { showPanel: false },
    },

    component: TolkienCalendarsWithInstructions,
    excludeStories: ["TolkienCalendarsExample"],
} satisfies Meta<typeof TolkienCalendarsWithInstructions>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithSynchronizationSettings: Story = {
    name: "with Synchronization settings",
};

export { TolkienCalendarsExample };
