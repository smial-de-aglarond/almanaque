import { it, expect } from "@jest/globals";
import { defaults, getCalendar, selectedDay, setShireScheme } from "../calendar";
import { exercisePresets, presetDate, workshopRoute } from "../exercisePresets";
import { DatesOfInterest, SyncAges, adjustDateForCurrentEvent } from "../../examples/simulation/DatesOfInterest";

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

it("los ejercicios anuales muestran 2024 bisiesto y 2025 común bajo reglas modernas", () => {
    const leap = getCalendar(presetDate(exercisePresets["comarca-2024"].date)!, "shire", defaults());
    const common = getCalendar(presetDate(exercisePresets["comarca-2025"].date)!, "shire", defaults());
    expect(leap.dates).toHaveLength(366);
    expect(common.dates).toHaveLength(365);
    expect(leap.dates.some((day) => day.day === "Overlithe")).toBe(true);
    expect(common.dates.some((day) => day.day === "Overlithe")).toBe(false);
    const historicalLeap = getCalendar(presetDate(exercisePresets["comarca-2024"].date)!, "shire", { ...defaults(), traditional: true });
    const historicalCommon = getCalendar(presetDate(exercisePresets["comarca-2025"].date)!, "shire", { ...defaults(), traditional: true });
    expect(historicalLeap.dates).toHaveLength(366);
    expect(historicalCommon.dates).toHaveLength(365);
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
