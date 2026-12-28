const knownPages = ["inicio", "calendarios", "efemerides", "guia", "glosario", "taller", "cuaderno", "proyecto"] as const;

export function resolvePageFromHash(hash: string): string {
    const path = hash.replace(/^#/, "");
    if (!path) return "inicio";
    const page = path.split("/")[0];
    return knownPages.includes(page as (typeof knownPages)[number]) ? page : "calendarios";
}
