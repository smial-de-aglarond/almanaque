/**
 * Presentation-only localization for chronology labels. The source identifiers
 * in DatesOfInterest remain unchanged so presets and calculations keep using
 * the original data.
 */
export type EventDateLanguage = "es" | "en";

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
