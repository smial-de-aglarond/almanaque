import { it, expect } from "@jest/globals";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { defaults, getCalendar, selectedDay, setShireScheme, shireSchemes } from "../calendar";
import { exercisePresets, presetDate, workshopRoute } from "../exercisePresets";
import { resolveInitialShireSyncScheme, resolveShireSyncLabel } from "../../examples/TolkienCalendars";
import { ShireCalendarYearViewExample } from "../../examples/shire/year-view/side-by-side";
import { GondorLeapYearRuleEnum } from "../../GondorReckoning";
import { DatesOfInterest, SyncAges, adjustDateForCurrentEvent } from "../../examples/simulation/DatesOfInterest";

it("inicializa el Taller con la preferencia vigente y da prioridad a un preset explícito", () => {
    expect(resolveInitialShireSyncScheme(undefined, 3)).toBe(3);
    expect(resolveInitialShireSyncScheme(2, 3)).toBe(2);
    expect(resolveInitialShireSyncScheme(-1, 3)).toBe(3);
    expect(resolveInitialShireSyncScheme(undefined, 99)).toBe(0);
});

it("usa en el comparador las etiquetas aprobadas por el selector principal", () => {
    expect(shireSchemes.map((_, index) => resolveShireSyncLabel(index, shireSchemes))).toEqual(
        shireSchemes
    );
    expect(resolveShireSyncLabel(4, shireSchemes)).toBe("Sincronización personalizada");
});

it("los enlaces de ejercicios se abren directamente y conservan el regreso", () => {
    for (const preset of Object.values(exercisePresets)) {
        const route = workshopRoute(`#taller/${preset.view}/${preset.returnSegment}/${preset.id}`);
        expect(route.preset).toBe(preset);
        expect(route.returnSegment).toBe(preset.returnSegment);
    }
    expect(workshopRoute("#taller/comparador/guia-8/no-existe").preset).toBeUndefined();
    expect(workshopRoute("#taller/simulacion/guia-8/yule-23").preset).toBeUndefined();
});

it("los dos anclajes de Yule mantienen el 1 de enero de 2026", () => {
    for (const id of ["yule-23", "yule-25"]) {
        const preset = exercisePresets[id];
        const selected = presetDate(preset.date)!;
        expect([selected.getFullYear(), selected.getMonth(), selected.getDate()]).toEqual([2026, 0, 1]);
        const anchored = setShireScheme(defaults(), preset.shireSyncScheme!);
        const start = new Date(2025, 11, id === "yule-23" ? 23 : 25);
        expect(selectedDay(getCalendar(start, "shire", anchored), start).day).toBe("2 Yule");
    }
});

it("alinea las tres nomenclaturas originales con el origen y las reglas de Aglarond en 2024 y 2025", () => {
    const displayGregorian = new Intl.DateTimeFormat("es-MX", {
        weekday: "short",
        day: "2-digit",
        month: "short",
        year: "numeric",
    });

    for (const [year, expectedLength, expectsOverlithe] of [
        [2024, 366, true],
        [2025, 365, false],
    ] as const) {
        const date = presetDate(exercisePresets[`comarca-${year}`].date)!;
        const options = defaults();
        const aglarond = getCalendar(date, "shire", options);
        expect(aglarond.dates).toHaveLength(expectedLength);
        expect(aglarond.dates.some((day) => day.day === "Overlithe")).toBe(expectsOverlithe);

        const markup = renderToStaticMarkup(
            React.createElement(ShireCalendarYearViewExample, {
                date,
                startDate: options.shireEpoch,
                calendarRules: GondorLeapYearRuleEnum.GREGORIAN,
            })
        );
        const calendars = markup.match(/<table class="shire-calendar">[\s\S]*?<\/table>/g) || [];
        expect(calendars).toHaveLength(3);
        expect((markup.match(/class="annual-calendar-scroll"/g) || [])).toHaveLength(3);
        expect(markup).toContain('role="region" tabindex="0"');
        expect(markup).toContain("Calendario anual de la Comarca con nombres de Bree; usa desplazamiento horizontal para recorrerlo");

        const expectedDates = aglarond.dates.map((day) => displayGregorian.format(day.gregorian));
        for (const calendar of calendars) {
            const visibleDates = (calendar.match(/<div class="gregorian-display">[^<]*<\/div>/g) || [])
                .map((value) => value.replace(/^.*?>/, "").replace(/<\/div>$/, ""));
            expect(visibleDates).toEqual(expectedDates);
        }
    }
});

it("el 24 de Rethe se obtiene de una fecha interna existente sin añadir un acontecimiento", () => {
    const eventIndex = DatesOfInterest.findIndex((event) => event.displayDate === "III 3019 Rethe 25");
    const start = SyncAges[2].startDates;
    const rethe25 = adjustDateForCurrentEvent(new Date(2021, 0, 1), eventIndex, start.shire, start.rivendell);
    const rethe24 = new Date(rethe25);
    rethe24.setDate(rethe24.getDate() - 1);
    expect(DatesOfInterest.some((event) => event.displayDate === "III 3019 Rethe 24")).toBe(false);
    const internalDate = selectedDay(getCalendar(rethe24, "shire", { ...defaults(), shireEpoch: start.shire, traditional: true }), rethe24);
    expect([internalDate.month, internalDate.day]).toEqual([2, 24]);
});

it("el Año Nuevo élfico conserva 6 de Astron al cambiar entre el modelo lunar y Beda", () => {
    const eventIndex = DatesOfInterest.findIndex((event) => event.displayDate === "III 3019 Astron 6");
    const civilDates = [2, 6].map((model) => {
        const start = SyncAges[model].startDates;
        const civil = adjustDateForCurrentEvent(new Date(2021, 0, 1), eventIndex, start.shire, start.rivendell);
        const internal = selectedDay(getCalendar(civil, "shire", { ...defaults(), shireEpoch: start.shire, traditional: true }), civil);
        expect([internal.month, internal.day]).toEqual([3, 6]);
        return civil.toDateString();
    });
    expect(civilDates[0]).not.toBe(civilDates[1]);
});
