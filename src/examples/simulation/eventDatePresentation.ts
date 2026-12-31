/**
 * Presentation-only localization for chronology labels. The source identifiers
 * in DatesOfInterest remain unchanged so presets and calculations keep using
 * the original data.
 */
export type EventDateLanguage = "es" | "en";

import { appendixDName, appendixDShireNames } from "../../aglarond/editorial/names";

const eraLabels: Record<EventDateLanguage, Record<string, string>> = {
    es: {
        "S.R.": "C. C.",
        III: "T. E.",
        II: "S. E.",
        IV: "C. E.",
    },
    en: {
        "S.R.": "S.R.",
        III: "T.A.",
        II: "S.A.",
        IV: "F.A.",
    },
};

const sourceEra = /^(S\.R\.|III|II|IV)\s+(.*)$/;

export function localizeEventDate(
    date: string,
    language: EventDateLanguage = "es"
): string {
    const match = sourceEra.exec(date.trim());
    if (!match) return date;
    return `${eraLabels[language][match[1]]} ${match[2]}`;
}

export function shortEventDate(
    date: string,
    language: EventDateLanguage = "es"
): string {
    const match = /^(S\.R\.|III|II|IV)\s+(c\.)?\s*(\d+)(?:\s|$)/.exec(date.trim());
    if (match) {
        const approximate = match[2] ? "c. " : "";
        return `${eraLabels[language][match[1]]} ${approximate}${match[3]}`;
    }
    return date.trim().split(/\s+/).slice(0, 2).join(" ");
}

/**
 * Spanish display form for an internal chronology date. The source date and
 * calendar data stay untouched; named Hobbit months use the Spanish Appendix D
 * nomenclature and season markers use plain Spanish terms.
 */
export function displayHistoricalDate(
    date: string,
    language: EventDateLanguage = "es"
): string {
    const source = date.trim();
    if (language === "en") return localizeEventDate(source, language);

    const shireDate = /^(S\.R\.|III|II|IV)\s+(\d+)\s+([A-Za-z]+)\s+(\d+)$/.exec(source);
    if (shireDate && appendixDShireNames[shireDate[3]]) {
        return `${eraLabels.es[shireDate[1]]} ${shireDate[2]} · ${shireDate[4]} de ${appendixDName(shireDate[3])}`;
    }

    let localized = localizeEventDate(source, language);
    const displayTerms: Array<[string, string]> = [
        ["Mid-year's Day", "Día de Año Medio"],
        ["Gates of Summer", "Puertas del verano"],
        ["Midsummer", "pleno verano"],
        ["Midwinter", "pleno invierno"],
        ["Autumn", "otoño"],
        ["Spring", "primavera"],
        ["Summer", "verano"],
        ["Winter", "invierno"],
    ];
    for (const [english, spanish] of displayTerms) {
        localized = localized.replace(new RegExp(`\\b${english.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "g"), spanish);
    }
    localized = localized.replace(/\s+or\s+/g, " o ");

    const appendixNames = Object.keys(appendixDShireNames).sort((a, b) => b.length - a.length);
    for (const name of appendixNames) {
        localized = localized.replace(new RegExp(`\\b${name}\\b`, "g"), appendixDName(name));
    }

    return localized;
}
