/** Etiquetas inglesas del proyecto de Paul Sarando → redacción en español de Aglarond.
 * Son equivalentes de interfaz, no nombres propios ni traducciones institucionales.
 * Criterio y procedencia: docs/es/06-revision-visual-y-nombres.md.
 */
export const englishNames: Record<string, string> = {
    January: "enero",
    February: "febrero",
    March: "marzo",
    April: "abril",
    May: "mayo",
    June: "junio",
    July: "julio",
    August: "agosto",
    September: "septiembre",
    October: "octubre",
    November: "noviembre",
    December: "diciembre",
    Saturday: "sábado",
    Sunday: "domingo",
    Monday: "lunes",
    Tuesday: "martes",
    Wednesday: "miércoles",
    Thursday: "jueves",
    Friday: "viernes",
    Spring: "primavera",
    Summer: "verano",
    Autumn: "otoño",
    Fading: "marchitamiento",
    Winter: "invierno",
    Stirring: "movimiento",
    "New Sun": "Sol nuevo",
    "Wet Month": "Mes lluvioso",
    "Windy Month": "Mes ventoso",
    "Budding Month": "Mes de los brotes",
    "Flower Month": "Mes de las flores",
    "Sunny Month": "Mes soleado",
    "Reaping Month": "Mes de la siega",
    "Hot Month": "Mes caluroso",
    "Fruit Giving": "Fructificación",
    "Sun Waning": "Sol menguante",
    "Misty Month": "Mes brumoso",
    "Cold Month": "Mes frío",
    "Stars Day": "Día de las Estrellas",
    "Sun Day": "Día del Sol",
    "Moon Day": "Día de la Luna",
    "Two Trees Day": "Día de los Dos Árboles",
    "White Tree's Day": "Día del Árbol Blanco",
    "Heavens Day": "Día de los Cielos",
    "Sea Day": "Día del Mar",
    "Valar or Powers Day": "Día de los Valar o Poderes",
    "First Day": "Primer día",
    "Last Day": "Último día",
    Middleday: "Día medio",
    "Leap Middleday": "Día medio bisiesto",
    "Midyear's Day": "Día de Año Medio",
    "Spring-day": "Día de primavera",
    "Autumn-day": "Día de otoño",
    Ringday: "Día del Anillo",
};

export const translateEnglishName = (name: string): string =>
    englishNames[name] ?? name;

/**
 * Nombres hobbits documentados en la tabla de meses y días de la edición en
 * español del Apéndice D. Las claves mantienen las formas del proyecto
 * original; estos rótulos solo afectan la presentación.
 */
export const appendixDShireNames: Record<string, string> = {
    Afteryule: "Postyule",
    Solmath: "Solmath",
    Rethe: "Rethe",
    Astron: "Astron",
    Thrimidge: "Thrimidge",
    Forelithe: "Antelithe",
    Afterlithe: "Postlithe",
    Wedmath: "Wedmath",
    Halimath: "Halimath",
    Winterfilth: "Crudo Invierno",
    Blotmath: "Blotmath",
    Foreyule: "Anteyule",
    Sterday: "Dister",
    Sunday: "Disol",
    Monday: "Dilún",
    Trewsday: "Dimar",
    Hevensday: "Dimer",
    Mersday: "Dijov",
    Highday: "Dialt",
};

export const appendixDName = (name: string): string =>
    appendixDShireNames[name] ?? name;
