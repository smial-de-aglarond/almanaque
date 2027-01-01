export interface SolarReferenceCity {
    id: string;
    label: string;
    latitude: number;
    longitude: number;
    timeZone: string;
    aliases: readonly string[];
    timeZoneAliases?: readonly string[];
}

/** Compact worldwide gazetteer record loaded only after the reader asks for it. */
export interface WorldSolarCity {
    id: string;
    name: string;
    asciiName: string;
    admin1: string;
    countryCode: string;
    latitude: number;
    longitude: number;
    timeZone: string;
    population?: number;
}

/** Curated public points; custom coordinates are rounded and saved locally only after an explicit reader action. */
export const solarReferenceCities: readonly SolarReferenceCity[] = [
    { id: "ciudad-juarez", label: "Ciudad Juárez, Chihuahua", latitude: 31.6904, longitude: -106.4245, timeZone: "America/Ciudad_Juarez", aliases: ["Ciudad Juarez", "Juárez", "Juarez", "Cd. Juárez", "CDJ"] },
    { id: "ciudad-de-mexico", label: "Ciudad de México", latitude: 19.4326, longitude: -99.1332, timeZone: "America/Mexico_City", aliases: ["Mexico City", "CDMX", "Distrito Federal", "México DF", "Mexico DF"] },
    { id: "tijuana", label: "Tijuana, Baja California", latitude: 32.5149, longitude: -117.0382, timeZone: "America/Tijuana", aliases: ["Tij", "Tijuana"] },
    { id: "chihuahua", label: "Chihuahua, Chihuahua", latitude: 28.6353, longitude: -106.0889, timeZone: "America/Chihuahua", aliases: ["Chih", "Chihuahua City"] },
    { id: "hermosillo", label: "Hermosillo, Sonora", latitude: 29.0729, longitude: -110.9559, timeZone: "America/Hermosillo", aliases: ["Hermosillo"] },
    { id: "monterrey", label: "Monterrey, Nuevo León", latitude: 25.6866, longitude: -100.3161, timeZone: "America/Monterrey", aliases: ["Monterrey", "MTY"] },
    { id: "guadalajara", label: "Guadalajara, Jalisco", latitude: 20.6597, longitude: -103.3496, timeZone: "America/Mexico_City", aliases: ["GDL", "Guadalajara"] },
    { id: "cancun", label: "Cancún, Quintana Roo", latitude: 21.1619, longitude: -86.8515, timeZone: "America/Cancun", aliases: ["Cancun", "CUN"] },
    { id: "guatemala", label: "Ciudad de Guatemala", latitude: 14.6349, longitude: -90.5069, timeZone: "America/Guatemala", aliases: ["Guatemala City", "Guate"] },
    { id: "san-salvador", label: "San Salvador", latitude: 13.6929, longitude: -89.2182, timeZone: "America/El_Salvador", aliases: ["San Salvador", "SS"] },
    { id: "san-jose-cr", label: "San José, Costa Rica", latitude: 9.9281, longitude: -84.0907, timeZone: "America/Costa_Rica", aliases: ["San Jose Costa Rica", "SJO"] },
    { id: "panama", label: "Ciudad de Panamá", latitude: 8.9824, longitude: -79.5199, timeZone: "America/Panama", aliases: ["Panama City", "Panamá"] },
    { id: "bogota", label: "Bogotá, Colombia", latitude: 4.711, longitude: -74.0721, timeZone: "America/Bogota", aliases: ["Bogota", "BOG"] },
    { id: "quito", label: "Quito, Ecuador", latitude: -0.1807, longitude: -78.4678, timeZone: "America/Guayaquil", aliases: ["Quito"] },
    { id: "lima", label: "Lima, Perú", latitude: -12.0464, longitude: -77.0428, timeZone: "America/Lima", aliases: ["Lima", "Lima Peru"] },
    { id: "la-paz", label: "La Paz, Bolivia", latitude: -16.4897, longitude: -68.1193, timeZone: "America/La_Paz", aliases: ["La Paz Bolivia"] },
    { id: "santiago", label: "Santiago, Chile", latitude: -33.4489, longitude: -70.6693, timeZone: "America/Santiago", aliases: ["Santiago de Chile", "SCL"] },
    { id: "buenos-aires", label: "Buenos Aires, Argentina", latitude: -34.6037, longitude: -58.3816, timeZone: "America/Argentina/Buenos_Aires", timeZoneAliases: ["America/Buenos_Aires"], aliases: ["Buenos Aires", "BA", "CABA"] },
    { id: "montevideo", label: "Montevideo, Uruguay", latitude: -34.9011, longitude: -56.1645, timeZone: "America/Montevideo", aliases: ["Montevideo", "MVD"] },
    { id: "sao-paulo", label: "São Paulo, Brasil", latitude: -23.5505, longitude: -46.6333, timeZone: "America/Sao_Paulo", aliases: ["Sao Paulo", "São Paulo", "SP"] },
    { id: "caracas", label: "Caracas, Venezuela", latitude: 10.4806, longitude: -66.9036, timeZone: "America/Caracas", aliases: ["Caracas"] },
    { id: "havana", label: "La Habana, Cuba", latitude: 23.1136, longitude: -82.3666, timeZone: "America/Havana", aliases: ["Havana", "La Habana"] },
    { id: "santo-domingo", label: "Santo Domingo, República Dominicana", latitude: 18.4861, longitude: -69.9312, timeZone: "America/Santo_Domingo", aliases: ["Santo Domingo"] },
    { id: "san-juan", label: "San Juan, Puerto Rico", latitude: 18.4655, longitude: -66.1057, timeZone: "America/Puerto_Rico", aliases: ["San Juan PR"] },
    { id: "denver", label: "Denver, Colorado", latitude: 39.7392, longitude: -104.9903, timeZone: "America/Denver", aliases: ["Denver"], timeZoneAliases: ["Navajo", "America/Shiprock"] },
    { id: "phoenix", label: "Phoenix, Arizona", latitude: 33.4484, longitude: -112.074, timeZone: "America/Phoenix", aliases: ["Phoenix", "US/Arizona"] },
    { id: "chicago", label: "Chicago, Illinois", latitude: 41.8781, longitude: -87.6298, timeZone: "America/Chicago", aliases: ["Chicago", "US/Central"] },
    { id: "new-york", label: "Nueva York, Estados Unidos", latitude: 40.7128, longitude: -74.006, timeZone: "America/New_York", aliases: ["New York", "NYC", "US/Eastern"] },
    { id: "los-angeles", label: "Los Ángeles, California", latitude: 34.0522, longitude: -118.2437, timeZone: "America/Los_Angeles", aliases: ["Los Angeles", "LA", "US/Pacific"] },
    { id: "vancouver", label: "Vancouver, Canadá", latitude: 49.2827, longitude: -123.1207, timeZone: "America/Vancouver", aliases: ["Vancouver BC"] },
    { id: "toronto", label: "Toronto, Canadá", latitude: 43.6532, longitude: -79.3832, timeZone: "America/Toronto", aliases: ["Toronto"] },
    { id: "london", label: "Londres, Reino Unido", latitude: 51.5072, longitude: -0.1276, timeZone: "Europe/London", aliases: ["London"], timeZoneAliases: ["GB", "Europe/Belfast"] },
    { id: "paris", label: "París, Francia", latitude: 48.8566, longitude: 2.3522, timeZone: "Europe/Paris", aliases: ["Paris"] },
    { id: "monaco", label: "Mónaco", latitude: 43.7384, longitude: 7.4246, timeZone: "Europe/Monaco", aliases: ["Monaco"] },
    { id: "amsterdam", label: "Ámsterdam, Países Bajos", latitude: 52.3676, longitude: 4.9041, timeZone: "Europe/Amsterdam", aliases: ["Amsterdam"] },
    { id: "madrid", label: "Madrid, España", latitude: 40.4168, longitude: -3.7038, timeZone: "Europe/Madrid", aliases: ["Madrid"] },
    { id: "rome", label: "Roma, Italia", latitude: 41.9028, longitude: 12.4964, timeZone: "Europe/Rome", aliases: ["Rome", "Roma"] },
    { id: "berlin", label: "Berlín, Alemania", latitude: 52.52, longitude: 13.405, timeZone: "Europe/Berlin", aliases: ["Berlin"] },
    { id: "istanbul", label: "Estambul, Turquía", latitude: 41.0082, longitude: 28.9784, timeZone: "Europe/Istanbul", aliases: ["Istanbul"] },
    { id: "moscow", label: "Moscú, Rusia", latitude: 55.7558, longitude: 37.6173, timeZone: "Europe/Moscow", aliases: ["Moscow", "Moskva"] },
    { id: "cairo", label: "El Cairo, Egipto", latitude: 30.0444, longitude: 31.2357, timeZone: "Africa/Cairo", aliases: ["Cairo"] },
    { id: "tripoli", label: "Trípoli, Libia", latitude: 32.8872, longitude: 13.1913, timeZone: "Africa/Tripoli", aliases: ["Tripoli"] },
    { id: "johannesburg", label: "Johannesburgo, Sudáfrica", latitude: -26.2041, longitude: 28.0473, timeZone: "Africa/Johannesburg", aliases: ["Johannesburg"] },
    { id: "maputo", label: "Maputo, Mozambique", latitude: -25.9692, longitude: 32.5732, timeZone: "Africa/Maputo", aliases: ["Maputo"] },
    { id: "mumbai", label: "Mumbai, India", latitude: 19.076, longitude: 72.8777, timeZone: "Asia/Kolkata", aliases: ["Bombay", "Mumbai"], timeZoneAliases: ["Asia/Calcutta"] },
    { id: "bangkok", label: "Bangkok, Tailandia", latitude: 13.7563, longitude: 100.5018, timeZone: "Asia/Bangkok", aliases: ["Bangkok"] },
    { id: "ho-chi-minh", label: "Ciudad Ho Chi Minh, Vietnam", latitude: 10.8231, longitude: 106.6297, timeZone: "Asia/Ho_Chi_Minh", aliases: ["Saigon", "Ho Chi Minh City"] },
    { id: "phnom-penh", label: "Nom Pen, Camboya", latitude: 11.5564, longitude: 104.9282, timeZone: "Asia/Phnom_Penh", aliases: ["Phnom Penh"] },
    { id: "vientiane", label: "Vientián, Laos", latitude: 17.9757, longitude: 102.6331, timeZone: "Asia/Vientiane", aliases: ["Vientiane"] },
    { id: "singapore", label: "Singapur", latitude: 1.3521, longitude: 103.8198, timeZone: "Asia/Singapore", aliases: ["Singapore"] },
    { id: "tokyo", label: "Tokio, Japón", latitude: 35.6762, longitude: 139.6503, timeZone: "Asia/Tokyo", aliases: ["Tokyo", "Japan"] },
    { id: "sydney", label: "Sídney, Australia", latitude: -33.8688, longitude: 151.2093, timeZone: "Australia/Sydney", aliases: ["Sydney", "Australia/ACT", "Australia/NSW"] },
    { id: "auckland", label: "Auckland, Nueva Zelanda", latitude: -36.8509, longitude: 174.7645, timeZone: "Pacific/Auckland", aliases: ["Auckland", "NZ"] },
    { id: "apia", label: "Apia, Samoa", latitude: -13.833, longitude: -171.75, timeZone: "Pacific/Apia", aliases: ["Apia"] },
    { id: "kiritimati", label: "Kiritimati, Kiribati", latitude: 1.87, longitude: -157.4, timeZone: "Pacific/Kiritimati", aliases: ["Christmas Island Kiribati", "Kiritimati"] },
];

export const DAY_START_CITY_STORAGE_KEY = "aglarond.day-start.city.v1";
/** Versioned, explicit local preference. The v1 key remains readable for migration. */
export const DAY_START_REFERENCE_STORAGE_KEY = "aglarond.day-start.reference.v2";
export const MAX_GEOLOCATION_ACCURACY_METERS = 20_000;
export const MAX_NEAREST_CITY_KILOMETERS = 80;
export const CUSTOM_SOLAR_REFERENCE_ID = "coordenadas-personalizadas";
export const CUSTOM_COORDINATE_PRECISION_DEGREES = 0.1;

export interface SavedSolarReference {
    kind: "catalog" | "custom";
    place: SolarReferenceCity;
}

export interface CustomSolarReferenceInput {
    latitude: number;
    longitude: number;
    timeZone: string;
    name?: string;
}

const timeZoneMap = new Map<string, SolarReferenceCity>();
for (const city of solarReferenceCities) {
    // Keep the first city as the stable representative when several cities
    // share a zone (for example Guadalajara and Ciudad de México).
    if (!timeZoneMap.has(city.timeZone)) timeZoneMap.set(city.timeZone, city);
    for (const alias of city.timeZoneAliases || []) if (!timeZoneMap.has(alias)) timeZoneMap.set(alias, city);
}
timeZoneMap.set("America/Juarez", solarReferenceCities.find((city) => city.id === "ciudad-juarez")!);
timeZoneMap.set("America/Ensenada", solarReferenceCities.find((city) => city.id === "tijuana")!);
timeZoneMap.set("US/Mountain", solarReferenceCities.find((city) => city.id === "denver")!);
timeZoneMap.set("US/Arizona", solarReferenceCities.find((city) => city.id === "phoenix")!);
timeZoneMap.set("US/Central", solarReferenceCities.find((city) => city.id === "chicago")!);
timeZoneMap.set("US/Eastern", solarReferenceCities.find((city) => city.id === "new-york")!);
timeZoneMap.set("US/Pacific", solarReferenceCities.find((city) => city.id === "los-angeles")!);

const cityMap = new Map(solarReferenceCities.map((city) => [city.id, city]));
const curatedCitiesByTimeZone = new Map<string, SolarReferenceCity[]>();
for (const city of solarReferenceCities) {
    const group = curatedCitiesByTimeZone.get(city.timeZone) || [];
    group.push(city);
    curatedCitiesByTimeZone.set(city.timeZone, group);
}

export function cityById(id: unknown): SolarReferenceCity | undefined {
    return typeof id === "string" ? cityMap.get(id) : undefined;
}

export function cityForTimeZone(timeZone: unknown): SolarReferenceCity | undefined {
    return typeof timeZone === "string" ? timeZoneMap.get(timeZone) : undefined;
}

export function normalizeCitySearch(value: string): string {
    return value.trim().toLocaleLowerCase("es-MX").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

export function searchSolarCities(query: string): readonly SolarReferenceCity[] {
    const term = normalizeCitySearch(query);
    if (!term) return solarReferenceCities;
    return solarReferenceCities.filter((city) => normalizeCitySearch(`${city.label} ${city.aliases.join(" ")}`).includes(term));
}

function localizedAdminAlias(entry: WorldSolarCity): string {
    if (entry.countryCode === "ES" && normalizeCitySearch(entry.admin1) === "canary islands") return "Canarias";
    return "";
}

const countryNameCache = new Map<string, string>();
let spanishCountryNames: { of(code: string): string | undefined } | undefined;
try {
    const DisplayNames = (Intl as unknown as { DisplayNames?: new (locales: string[], options: { type: "region" }) => { of(code: string): string | undefined } }).DisplayNames;
    if (DisplayNames) spanishCountryNames = new DisplayNames(["es-MX"], { type: "region" });
} catch {
    // A two-letter country code remains a usable fallback in older browsers.
}

function localizedCountryName(code: string): string {
    const cached = countryNameCache.get(code);
    if (cached) return cached;
    let country = code;
    try { country = spanishCountryNames?.of(code) || code; } catch { /* keep the ISO code */ }
    countryNameCache.set(code, country);
    return country;
}

function worldMatchRank(value: string, term: string): number {
    const normalized = normalizeCitySearch(value);
    if (!normalized) return Number.POSITIVE_INFINITY;
    if (normalized === term) return 0;
    if (normalized.startsWith(term)) return 1;
    if (normalized.split(/[^\p{L}\p{N}]+/u).some((word) => word.startsWith(term))) return 2;
    return Number.POSITIVE_INFINITY;
}

function worldCompositeMatchRank(values: readonly string[], term: string): number {
    const queryWords = term.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
    if (queryWords.length < 2 || queryWords.some((word) => word.length < 2)) return Number.POSITIVE_INFINITY;
    const candidateWords = values.flatMap((value) => normalizeCitySearch(value).split(/[^\p{L}\p{N}]+/u).filter(Boolean));
    return queryWords.every((word) => candidateWords.some((candidate) => candidate.startsWith(word)))
        ? 3
        : Number.POSITIVE_INFINITY;
}

export function worldSolarCityToReference(entry: WorldSolarCity): SolarReferenceCity | undefined {
    if (!entry || typeof entry.id !== "string" || !entry.id || typeof entry.name !== "string" || !entry.name
        || !validCoordinates(entry.latitude, entry.longitude) || !validTimeZone(entry.timeZone)
        || !/^[A-Z]{2}$/.test(entry.countryCode)) return undefined;
    const country = localizedCountryName(entry.countryCode);
    const region = localizedAdminAlias(entry) || entry.admin1;
    const details = [region, country].filter((value) => !!value && normalizeCitySearch(value) !== normalizeCitySearch(entry.name));
    const label = [entry.name, ...details].join(", ");
    return {
        id: entry.id.startsWith("geonames:") ? entry.id : `geonames:${entry.id}`,
        label,
        latitude: entry.latitude,
        longitude: entry.longitude,
        timeZone: entry.timeZone,
        aliases: entry.asciiName && entry.asciiName !== entry.name ? [entry.asciiName] : [],
    };
}

function distanceKm(latitudeA: number, longitudeA: number, latitudeB: number, longitudeB: number): number {
    const radians = (value: number) => value * Math.PI / 180;
    const dLatitude = radians(latitudeB - latitudeA);
    const dLongitude = radians(longitudeB - longitudeA);
    const a = Math.sin(dLatitude / 2) ** 2
        + Math.cos(radians(latitudeA)) * Math.cos(radians(latitudeB)) * Math.sin(dLongitude / 2) ** 2;
    const bounded = Math.min(1, Math.max(0, a));
    return 6_371 * 2 * Math.atan2(Math.sqrt(bounded), Math.sqrt(Math.max(0, 1 - bounded)));
}

function worldOverlapsCuratedReference(entry: WorldSolarCity): boolean {
    return (curatedCitiesByTimeZone.get(entry.timeZone) || [])
        .some((known) => {
            const entryNames = [entry.name, entry.asciiName].map(normalizeCitySearch).filter(Boolean);
            const curatedNames = [known.label.split(",")[0] || "", ...known.aliases].map(normalizeCitySearch).filter(Boolean);
            const sameName = entryNames.some((name) => curatedNames.includes(name));
            return sameName && distanceKm(known.latitude, known.longitude, entry.latitude, entry.longitude) < 15;
        });
}

export function searchSolarCityChoices(
    query: string,
    worldwide: readonly WorldSolarCity[] | undefined,
    limit = 12
): readonly SolarReferenceCity[] {
    const term = normalizeCitySearch(query);
    const curated = solarReferenceCities.filter((city) => !term || normalizeCitySearch(`${city.label} ${city.aliases.join(" ")}`).includes(term));
    const curatedResults = curated.slice(0, limit);
    const exactCurated = term ? curated.filter((city) => normalizeCitySearch(city.label.split(",")[0]) === term
        || city.aliases.some((alias) => normalizeCitySearch(alias) === term)) : [];
    const preferredCurated = exactCurated.length ? exactCurated.slice(0, limit) : curatedResults;
    if (!worldwide || !term || preferredCurated.length >= limit) return preferredCurated.slice(0, limit);

    const curatedIds = new Set(curated.map((city) => city.id));
    const worldLimit = Math.max(0, limit - preferredCurated.length);
    const candidates: Array<{ entry: WorldSolarCity; rank: number }> = [];
    for (const entry of worldwide) addWorldCandidate(entry, term, curatedIds, candidates, worldLimit);
    return finishWorldSearch(preferredCurated, candidates);
}

function addWorldCandidate(
    entry: WorldSolarCity,
    term: string,
    curatedIds: ReadonlySet<string>,
    candidates: Array<{ entry: WorldSolarCity; rank: number }>,
    worldLimit: number
): void {
    if (worldLimit <= 0) return;
    const nameRank = Math.min(worldMatchRank(entry.name, term), worldMatchRank(entry.asciiName, term));
    const countryRank = worldMatchRank(localizedCountryName(entry.countryCode), term);
    const compositeRank = worldCompositeMatchRank([
        entry.name,
        entry.asciiName,
        entry.admin1,
        localizedAdminAlias(entry),
        localizedCountryName(entry.countryCode),
    ], term);
    let rank = Math.min(nameRank, countryRank, compositeRank);
    if (!Number.isFinite(rank)) {
        const regionRank = worldMatchRank(entry.admin1, term);
        if (Number.isFinite(regionRank)) rank = regionRank + 2;
        else {
            const aliasRank = worldMatchRank(localizedAdminAlias(entry), term);
            if (Number.isFinite(aliasRank)) rank = aliasRank + 2;
        }
    }
    if (!Number.isFinite(rank)) return;
    const stableId = entry.id.startsWith("geonames:") ? entry.id : `geonames:${entry.id}`;
    if (curatedIds.has(stableId) || worldOverlapsCuratedReference(entry)) return;
    const population = Number.isFinite(entry.population) ? entry.population! : 0;
    const insertion = candidates.findIndex((item) => item.rank > rank
        || (item.rank === rank && (Number.isFinite(item.entry.population) ? item.entry.population! : 0) < population)
        || (item.rank === rank && (Number.isFinite(item.entry.population) ? item.entry.population! : 0) === population
            && item.entry.name.localeCompare(entry.name, "es-MX") > 0));
    if (insertion < 0) {
        if (candidates.length < worldLimit) candidates.push({ entry, rank });
    } else {
        candidates.splice(insertion, 0, { entry, rank });
        if (candidates.length > worldLimit) candidates.pop();
    }
}

function finishWorldSearch(
    curatedResults: readonly SolarReferenceCity[],
    candidates: readonly { entry: WorldSolarCity; rank: number }[]
): readonly SolarReferenceCity[] {
    const worldResults = candidates.map(({ entry }) => worldSolarCityToReference(entry))
        .filter((place): place is SolarReferenceCity => !!place);
    return [...curatedResults, ...worldResults];
}

/** Search in short event-loop slices so typing across the world catalogue never freezes the interface. */
export async function searchSolarCityChoicesAsync(
    query: string,
    worldwide: readonly WorldSolarCity[] | undefined,
    limit = 12,
    isCancelled: () => boolean = () => false
): Promise<readonly SolarReferenceCity[] | undefined> {
    const term = normalizeCitySearch(query);
    const curated = solarReferenceCities.filter((city) => !term || normalizeCitySearch(`${city.label} ${city.aliases.join(" ")}`).includes(term));
    const curatedResults = curated.slice(0, limit);
    const exactCurated = term ? curated.filter((city) => normalizeCitySearch(city.label.split(",")[0]) === term
        || city.aliases.some((alias) => normalizeCitySearch(alias) === term)) : [];
    const preferredCurated = exactCurated.length ? exactCurated.slice(0, limit) : curatedResults;
    if (!worldwide || !term || preferredCurated.length >= limit) return preferredCurated.slice(0, limit);

    const curatedIds = new Set(curated.map((city) => city.id));
    const worldLimit = Math.max(0, limit - preferredCurated.length);
    const candidates: Array<{ entry: WorldSolarCity; rank: number }> = [];
    const chunkSize = 3_000;
    for (let start = 0; start < worldwide.length; start += chunkSize) {
        if (isCancelled()) return undefined;
        const end = Math.min(worldwide.length, start + chunkSize);
        for (let index = start; index < end; index += 1) {
            const entry = worldwide[index];
            if (entry) addWorldCandidate(entry, term, curatedIds, candidates, worldLimit);
        }
        if (end < worldwide.length) await new Promise<void>((resolve) => setTimeout(resolve, 0));
    }
    return isCancelled() ? undefined : finishWorldSearch(preferredCurated, candidates);
}

export function loadSavedSolarCity(storage?: Pick<Storage, "getItem">): SolarReferenceCity | undefined {
    const saved = loadSavedSolarReference(storage);
    return saved?.kind === "catalog" && cityById(saved.place.id) ? saved.place : undefined;
}

function localStorageOr(storage: Partial<Pick<Storage, "getItem" | "setItem">> | undefined): Partial<Pick<Storage, "getItem" | "setItem">> | undefined {
    return storage || (typeof window !== "undefined" ? window.localStorage : undefined);
}

const timeZoneValidation = new Map<string, boolean>();
function validTimeZone(value: unknown): value is string {
    if (typeof value !== "string" || !value.trim()) return false;
    const cached = timeZoneValidation.get(value);
    if (cached !== undefined) return cached;
    try {
        new Intl.DateTimeFormat("en", { timeZone: value });
        timeZoneValidation.set(value, true);
        return true;
    } catch {
        timeZoneValidation.set(value, false);
        return false;
    }
}

export function isValidSolarTimeZone(value: string): boolean {
    return validTimeZone(value);
}

function validCoordinates(latitude: unknown, longitude: unknown): latitude is number {
    return typeof latitude === "number" && Number.isFinite(latitude) && Math.abs(latitude) <= 90
        && typeof longitude === "number" && Number.isFinite(longitude) && Math.abs(longitude) <= 180;
}

export function roundSolarCoordinate(value: number): number {
    if (!Number.isFinite(value)) return value;
    const rounded = Math.round(value / CUSTOM_COORDINATE_PRECISION_DEGREES) * CUSTOM_COORDINATE_PRECISION_DEGREES;
    const normalized = Object.is(rounded, -0) ? 0 : rounded;
    return Number(normalized.toFixed(1));
}

export function normalizeCustomReferenceName(value: unknown): string {
    if (typeof value !== "string") return "";
    return value.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
}

function catalogSnapshot(place: SolarReferenceCity): Record<string, unknown> | undefined {
    if (typeof place.id !== "string" || !place.id || typeof place.label !== "string" || !place.label
        || !validCoordinates(place.latitude, place.longitude) || !validTimeZone(place.timeZone)) return undefined;
    return {
        id: place.id,
        label: place.label,
        latitude: place.latitude,
        longitude: place.longitude,
        timeZone: place.timeZone,
        aliases: Array.isArray(place.aliases) ? place.aliases.filter((alias) => typeof alias === "string").slice(0, 20) : [],
    };
}

export function loadSavedSolarReference(storage?: Partial<Pick<Storage, "getItem" | "setItem">>): SavedSolarReference | undefined {
    try {
        const source = localStorageOr(storage);
        if (!source || typeof source.getItem !== "function") return undefined;
        const versioned = source.getItem?.(DAY_START_REFERENCE_STORAGE_KEY);
        if (versioned) {
            try {
                const value = JSON.parse(versioned) as Record<string, unknown>;
                if (value.version === 2 && value.kind === "catalog" && value.place && typeof value.place === "object") {
                    const placeValue = value.place as Record<string, unknown>;
                    const snapshot = catalogSnapshot({
                        id: placeValue.id as string,
                        label: placeValue.label as string,
                        latitude: placeValue.latitude as number,
                        longitude: placeValue.longitude as number,
                        timeZone: placeValue.timeZone as string,
                        aliases: Array.isArray(placeValue.aliases) ? placeValue.aliases as string[] : [],
                    });
                    if (snapshot) return { kind: "catalog", place: snapshot as unknown as SolarReferenceCity };
                }
                if (value.version === 2 && value.kind === "custom"
                    && validCoordinates(value.latitude, value.longitude) && validTimeZone(value.timeZone)) {
                    const latitude = roundSolarCoordinate(value.latitude);
                    const longitude = roundSolarCoordinate(value.longitude as number);
                    if (validCoordinates(latitude, longitude)) {
                        const name = normalizeCustomReferenceName(value.name);
                        const timeZone = value.timeZone;
                        return {
                            kind: "custom",
                            place: {
                                id: CUSTOM_SOLAR_REFERENCE_ID,
                                label: name || "Referencia personalizada",
                                latitude,
                                longitude,
                                timeZone,
                                aliases: [],
                            },
                        };
                    }
                }
            } catch {
                // Ignore corrupt/unknown v2 data and try the validated v1 fallback.
            }
        }

        const legacy = cityById(source.getItem?.(DAY_START_CITY_STORAGE_KEY));
        if (!legacy) return undefined;
        // Best-effort migration preserves stable curated IDs. If storage is read-only,
        // the valid legacy value still works for this session.
        if (storage && typeof storage.setItem === "function") {
            try { saveSolarReference(legacy, storage as Pick<Storage, "setItem">); } catch { /* retain v1 as fallback */ }
        } else if (typeof window !== "undefined") {
            try { saveSolarReference(legacy); } catch { /* retain v1 as fallback */ }
        }
        return { kind: "catalog", place: legacy };
    } catch {
        return undefined;
    }
}

export function saveSolarCity(cityId: string, storage?: Pick<Storage, "setItem">): boolean {
    const city = cityById(cityId);
    if (!city) return false;
    return saveSolarReference(city, storage);
}

export function saveSolarReference(place: SolarReferenceCity, storage?: Partial<Pick<Storage, "setItem" | "removeItem">>): boolean {
    const snapshot = catalogSnapshot(place);
    if (!snapshot) return false;
    try {
        const target = storage || (typeof window !== "undefined" ? window.localStorage : undefined);
        if (!target || typeof target.setItem !== "function") return false;
        target.setItem(DAY_START_REFERENCE_STORAGE_KEY, JSON.stringify({ version: 2, kind: "catalog", place: snapshot }));
        // Keep a valid curated choice available to older versions. Worldwide IDs
        // are represented by the self-contained v2 snapshot instead.
        if (cityById(place.id)) {
            try { target.setItem(DAY_START_CITY_STORAGE_KEY, place.id); } catch { /* v2 already committed */ }
        } else try { target.removeItem?.(DAY_START_CITY_STORAGE_KEY); } catch { /* v2 has priority */ }
        return true;
    } catch {
        return false;
    }
}

export function saveCustomSolarReference(input: CustomSolarReferenceInput, storage?: Partial<Pick<Storage, "setItem" | "removeItem">>): boolean {
    if (!validCoordinates(input.latitude, input.longitude) || !validTimeZone(input.timeZone)) return false;
    const latitude = roundSolarCoordinate(input.latitude);
    const longitude = roundSolarCoordinate(input.longitude);
    if (!validCoordinates(latitude, longitude)) return false;
    const name = normalizeCustomReferenceName(input.name);
    const value = JSON.stringify({
        version: 2,
        kind: "custom",
        name,
        latitude,
        longitude,
        timeZone: input.timeZone,
    });
    try {
        const target = storage || (typeof window !== "undefined" ? window.localStorage : undefined);
        if (!target || typeof target.setItem !== "function") return false;
        target.setItem(DAY_START_REFERENCE_STORAGE_KEY, value);
        try { target.removeItem?.(DAY_START_CITY_STORAGE_KEY); } catch { /* v2 has priority */ }
        return true;
    } catch {
        return false;
    }
}

export function clearSavedSolarCity(storage?: Pick<Storage, "removeItem">): boolean {
    try {
        const target = storage || (typeof window !== "undefined" ? window.localStorage : undefined);
        if (!target) return false;
        target.removeItem(DAY_START_REFERENCE_STORAGE_KEY);
        target.removeItem(DAY_START_CITY_STORAGE_KEY);
        return true;
    } catch {
        return false;
    }
}

export type NearbyCityResult =
    | { ok: true; city: SolarReferenceCity; distanceKm: number }
    | { ok: false; reason: "invalid" | "imprecise" | "no-nearby-city" };

export function nearestReferenceCity(latitude: number, longitude: number, accuracyMeters: number): NearbyCityResult {
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || !Number.isFinite(accuracyMeters)
        || Math.abs(latitude) > 90 || Math.abs(longitude) > 180 || accuracyMeters < 0) {
        return { ok: false, reason: "invalid" };
    }
    if (accuracyMeters > MAX_GEOLOCATION_ACCURACY_METERS) return { ok: false, reason: "imprecise" };
    let nearest: { city: SolarReferenceCity; distanceKm: number } | undefined;
    for (const city of solarReferenceCities) {
        const distance = distanceKm(latitude, longitude, city.latitude, city.longitude);
        if (!nearest || distance < nearest.distanceKm) nearest = { city, distanceKm: distance };
    }
    return nearest && nearest.distanceKm <= MAX_NEAREST_CITY_KILOMETERS
        ? { ok: true, ...nearest }
        : { ok: false, reason: "no-nearby-city" };
}

export function nearestWorldReferenceCity(
    latitude: number,
    longitude: number,
    accuracyMeters: number,
    worldwide: readonly WorldSolarCity[]
): NearbyCityResult {
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || !Number.isFinite(accuracyMeters)
        || Math.abs(latitude) > 90 || Math.abs(longitude) > 180 || accuracyMeters < 0) {
        return { ok: false, reason: "invalid" };
    }
    if (accuracyMeters > MAX_GEOLOCATION_ACCURACY_METERS) return { ok: false, reason: "imprecise" };
    const curated = nearestReferenceCity(latitude, longitude, accuracyMeters);
    let nearest: { city: SolarReferenceCity; distanceKm: number } | undefined = curated.ok
        ? { city: curated.city, distanceKm: curated.distanceKm }
        : undefined;
    for (const entry of worldwide) {
        if (!validCoordinates(entry.latitude, entry.longitude)) continue;
        const distance = distanceKm(latitude, longitude, entry.latitude, entry.longitude);
        if (!nearest || distance < nearest.distanceKm) {
            const city = worldSolarCityToReference(entry);
            if (!city) continue;
            nearest = {
                city,
                distanceKm: distance,
            };
        }
    }
    return nearest && nearest.distanceKm <= MAX_NEAREST_CITY_KILOMETERS
        ? { ok: true, ...nearest }
        : { ok: false, reason: "no-nearby-city" };
}
