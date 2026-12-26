/* Aglarond: ejercicio de aritmética civil para diciembre y enero.
 * No sustituye el motor de cálculo de Paul Sarando. */

const months = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

export function afteryuleDate(anchor: number, day: number, year = 2025): Date {
    if (!Number.isInteger(anchor) || anchor < 20 || anchor > 27) throw new RangeError("Anclaje fuera de rango");
    if (!Number.isInteger(day) || day < 1 || day > 30) throw new RangeError("Día de Afteryule fuera de rango");
    if (!Number.isInteger(year) || year < 1900 || year > 9998) throw new RangeError("Año fuera de rango");
    // 2 Yule es el primer día del año; Afteryule 1 llega al día siguiente.
    return new Date(Date.UTC(year, 11, anchor + day));
}

export function shortCivilDate(date: Date): string {
    return `${date.getUTCDate()} ${months[date.getUTCMonth()]}`;
}

export function anchorData(anchor: number, day: number, year = 2025) {
    return {
        anchor: `${anchor} dic`,
        first: shortCivilDate(afteryuleDate(anchor, 1, year)),
        selected: shortCivilDate(afteryuleDate(anchor, day, year)),
        difference: anchor - 23,
    };
}
