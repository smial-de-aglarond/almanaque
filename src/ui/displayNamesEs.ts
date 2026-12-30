/** Traducciones de presentación. Las claves y cálculos originales permanecen intactos. */
const names: Record<string, string> = {
    January: "enero", February: "febrero", March: "marzo", April: "abril",
    May: "mayo", June: "junio", July: "julio", August: "agosto",
    September: "septiembre", October: "octubre", November: "noviembre", December: "diciembre",
    Saturday: "sábado", Sunday: "domingo", Monday: "lunes", Tuesday: "martes",
    Wednesday: "miércoles", Thursday: "jueves", Friday: "viernes",
    "Stars Day": "Día de las Estrellas", "Sun Day": "Día del Sol",
    "Moon Day": "Día de la Luna", "Two Trees Day": "Día de los Dos Árboles",
    "White Tree's Day": "Día del Árbol Blanco", "Heavens Day": "Día de los Cielos",
    "Sea Day": "Día del Mar", "Valar or Powers Day": "Día de los Valar",
    Spring: "primavera", Summer: "verano", Autumn: "otoño",
    Fading: "declinación", Winter: "invierno", Stirring: "despertar",
    "New Sun": "Sol Nuevo", "Wet Month": "Mes lluvioso",
    "Windy Month": "Mes Ventoso", "Budding Month": "Mes de los Brotes",
    "Flower Month": "Mes de las Flores", "Sunny Month": "Mes Soleado",
    "Reaping Month": "Mes de la Cosecha", "Hot Month": "Mes Caluroso",
    "Fruit Giving": "Mes de los Frutos", "Sun Waning": "Sol Menguante",
    "Misty Month": "Mes de la Niebla", "Cold Month": "Mes Frío",
    "First Day": "Primer Día", Middleday: "Día Medio", "Last Day": "Último Día",
    "Leap Middleday": "Día Medio Bisiesto", "Midyear's Day": "Día de Año Medio",
    "Spring-day": "Día de Primavera", "Autumn-day": "Día de Otoño",
    Ringday: "Día del Anillo", "Reformed Enderë": "Enderë reformado",
};

export function displayNameEs(name: string | number): string | number {
    return typeof name === "string" ? names[name] || name : name;
}
