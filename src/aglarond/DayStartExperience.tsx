import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { civilDate, dayLabel, getCalendar, selectedDay, systems, Names, Options, System, shireSchemes, rivendellSchemes } from "./calendar";
import { civilDateFromParts, CivilDateParts } from "./today";
import {
    civilDateAt,
    formatClockAt,
    formatDateAt,
    solarEventsForCivilDate,
    SolarDateParts,
    SolarEvents,
} from "./solarTime";
import {
    cityById,
    cityForTimeZone,
    clearSavedSolarCity,
    CUSTOM_SOLAR_REFERENCE_ID,
    isValidSolarTimeZone,
    loadSavedSolarReference,
    nearestReferenceCity,
    nearestWorldReferenceCity,
    normalizeCitySearch,
    searchSolarCityChoices,
    searchSolarCityChoicesAsync,
    saveCustomSolarReference,
    saveSolarReference,
    roundSolarCoordinate,
    solarReferenceCities,
    SolarReferenceCity,
    WorldSolarCity,
} from "./solarLocations";
import { SolarCycleTimeline } from "./SolarCycleTimeline";
import chroniclerIcon from "./assets/icono-cronista-lineal.svg";
import chroniclerDayAnimation from "./assets/cronista/cronista-dia.webp";
import chroniclerDayStatic from "./assets/cronista/cronista-dia-estatico.webp";
import chroniclerNightAnimation from "./assets/cronista/cronista-noche.webp";
import chroniclerNightStatic from "./assets/cronista/cronista-noche-estatico.webp";
import chroniclerDawnAnimation from "./assets/cronista/cronista-madrugada.webp";
import chroniclerDawnStatic from "./assets/cronista/cronista-madrugada-estatico.webp";
import "./DayStartExperience.css";

type ReferencePlace = SolarReferenceCity;
type ReferenceMode = "automatic" | "saved" | "temporary";
type CityCandidateSource = "detected" | "manual" | "custom";
type SkyScene = "dawn" | "day" | "dusk" | "night" | "no-sun";
export type ChroniclerAvatarState = "day" | "night" | "madrugada";

const chroniclerAnimatedAssets: Record<ChroniclerAvatarState, string> = {
    day: chroniclerDayAnimation,
    night: chroniclerNightAnimation,
    madrugada: chroniclerDawnAnimation,
};
const chroniclerStaticAssets: Record<ChroniclerAvatarState, string> = {
    day: chroniclerDayStatic,
    night: chroniclerNightStatic,
    madrugada: chroniclerDawnStatic,
};
const chroniclerAvatarAlt: Record<ChroniclerAvatarState, string> = {
    day: "El Cronista de las Cavernas saluda con un tarro de cerveza.",
    night: "El Cronista de las Cavernas lleva un farol durante la noche.",
    madrugada: "El Cronista de las Cavernas duerme en una banca durante la madrugada.",
};

// The approved day/night WebP assets contain 29 frames totaling 3.6 seconds.
const CHRONICLER_GREETING_ANIMATION_MS = 3_600;
const CHRONICLER_GREETING_INTERVAL_MS = 30_000;
const chroniclerAnimatedAssetBlobs = new Map<string, Promise<Blob>>();

function cachedChroniclerAnimationBlob(src: string): Promise<Blob> {
    const cached = chroniclerAnimatedAssetBlobs.get(src);
    if (cached) return cached;

    const pending = fetch(src).then((response) => {
        if (!response.ok) throw new Error(`No se pudo cargar la animación del Cronista (${response.status}).`);
        return response.blob();
    });
    chroniclerAnimatedAssetBlobs.set(src, pending);
    void pending.catch(() => {
        if (chroniclerAnimatedAssetBlobs.get(src) === pending) chroniclerAnimatedAssetBlobs.delete(src);
    });
    return pending;
}

export function chroniclerAvatarState(events: SolarEvents | undefined, now: Date): ChroniclerAvatarState | undefined {
    if (!events || events.condition !== "normal" || !events.sunrise || !events.sunset) return undefined;
    if (now.getTime() < events.sunrise.getTime()) return "madrugada";
    if (now.getTime() < events.sunset.getTime()) return "day";
    return "night";
}

function initialSolarReference(timeZoneProvider?: () => string): { timeZone: string; place: ReferencePlace | null; mode: ReferenceMode } {
    let timeZone = "";
    try {
        timeZone = timeZoneProvider ? timeZoneProvider() : Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    } catch {
        timeZone = "";
    }
    const saved = loadSavedSolarReference();
    return {
        timeZone,
        place: saved?.place || cityForTimeZone(timeZone) || null,
        mode: saved ? "saved" : "automatic",
    };
}

export interface DayStartExperienceProps {
    today: CivilDateParts;
    manual: boolean;
    options: Options;
    names: Names;
    onReturnToToday?: () => void;
    /** Test hook. The default clock reads the actual device time. */
    nowProvider?: () => Date;
    /** Test hook; production always reads Intl's resolved IANA timezone. */
    timeZoneProvider?: () => string;
}

export const dayStartPlaces = solarReferenceCities;

export function addSolarCivilDays(parts: SolarDateParts, amount: number): SolarDateParts {
    const date = new Date(0);
    date.setUTCHours(12, 0, 0, 0);
    date.setUTCFullYear(parts.year, parts.month, parts.day + amount);
    return { year: date.getUTCFullYear(), month: date.getUTCMonth(), day: date.getUTCDate() };
}

export function narrativeDateForSystem(
    system: System,
    civilDate: SolarDateParts,
    now: Date,
    events: SolarEvents
): SolarDateParts | undefined {
    if (system === "shire") return civilDate;
    if (system === "rivendell") {
        if (!events.sunset) return undefined;
        return now.getTime() >= events.sunset.getTime() ? addSolarCivilDays(civilDate, 1) : civilDate;
    }
    if (!events.sunrise) return undefined;
    return now.getTime() < events.sunrise.getTime() ? addSolarCivilDays(civilDate, -1) : civilDate;
}

function datePartsLabel(parts: SolarDateParts): string {
    const date = new Date(0);
    date.setUTCHours(12, 0, 0, 0);
    date.setUTCFullYear(parts.year, parts.month, parts.day);
    return new Intl.DateTimeFormat("es-MX", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" }).format(date);
}

function partsKey(parts: SolarDateParts): string {
    return `${parts.year}-${parts.month}-${parts.day}`;
}

function compareParts(left: SolarDateParts, right: SolarDateParts): number {
    const leftDate = Date.UTC(left.year, left.month, left.day);
    const rightDate = Date.UTC(right.year, right.month, right.day);
    return Math.sign(leftDate - rightDate);
}

function sameCivilParts(left: SolarDateParts, right: SolarDateParts): boolean {
    return left.year === right.year && left.month === right.month && left.day === right.day;
}

interface SunIllustrationPosition { x: number; y: number; opacity: number; }

export function sunIllustrationPosition(now: Date, events: SolarEvents | undefined, scene: SkyScene): SunIllustrationPosition | undefined {
    if (scene === "night" || scene === "no-sun" || !events?.sunrise || !events.sunset) return undefined;
    const sunrise = events.sunrise.getTime();
    const sunset = events.sunset.getTime();
    if (sunset <= sunrise) return undefined;
    const instant = now.getTime();
    const hour = 60 * 60 * 1000;
    let progress: number;
    let opacity = 1;
    if (scene === "dawn") {
        progress = .015;
        opacity = instant < sunrise ? Math.max(.28, 1 - (sunrise - instant) / hour * .45) : .92;
    } else if (scene === "dusk") {
        progress = .985;
        opacity = instant > sunset ? Math.max(.2, 1 - (instant - sunset) / hour * .72) : .92;
    } else if (instant < sunrise || instant > sunset) {
        // A centered Sun here is illustrative only; no astronomical position is claimed.
        progress = .5;
    } else {
        progress = Math.max(0, Math.min(1, (instant - sunrise) / (sunset - sunrise)));
    }
    const x = 62 + 1076 * progress;
    const y = 246 - Math.sin(Math.PI * progress) * 154;
    return { x, y, opacity };
}

function nextMidnightAt(now: Date, timeZone: string): Date {
    const current = civilDateAt(now, timeZone);
    const target = addSolarCivilDays(current, 1);
    let low = now.getTime();
    let high = low + 36 * 60 * 60 * 1000;
    while (compareParts(civilDateAt(new Date(high), timeZone), target) < 0) high += 24 * 60 * 60 * 1000;
    for (let iteration = 0; iteration < 48 && high - low > 500; iteration += 1) {
        const middle = Math.floor((low + high) / 2);
        if (compareParts(civilDateAt(new Date(middle), timeZone), target) >= 0) high = middle;
        else low = middle;
    }
    return new Date(high);
}

function placeEvents(parts: SolarDateParts, place: ReferencePlace): SolarEvents {
    return solarEventsForCivilDate(parts, place.latitude, place.longitude, place.timeZone);
}

function localDayMinute(instant: Date | null, timeZone: string): number | undefined {
    if (!instant) return undefined;
    try {
        const parts = new Intl.DateTimeFormat("en-US", {
            timeZone,
            hour: "2-digit",
            minute: "2-digit",
            hourCycle: "h23",
        }).formatToParts(instant);
        const hour = Number(parts.find((part) => part.type === "hour")?.value);
        const minute = Number(parts.find((part) => part.type === "minute")?.value);
        if (!Number.isFinite(hour) || !Number.isFinite(minute)) return undefined;
        return hour * 60 + minute;
    } catch {
        return undefined;
    }
}

function boundaryLabel(instant: Date | null, timeZone: string): string {
    return instant ? `${formatDateAt(instant, timeZone)} · ${formatClockAt(instant, timeZone)} (${timeZone})` : "No se puede determinar para esta fecha";
}

interface StartCardData {
    currentCivil: SolarDateParts;
    status: string;
    startLabel: string;
    nextLabel: string;
}

function makeCardData(
    system: System,
    now: Date,
    date: SolarDateParts,
    place: ReferencePlace,
    yesterday: SolarEvents,
    current: SolarEvents,
    tomorrow: SolarEvents
): StartCardData | undefined {
    const currentCivil = narrativeDateForSystem(system, date, now, current);
    if (!currentCivil) return undefined;
    if (system === "shire") {
        const nextCivil = addSolarCivilDays(date, 1);
        return {
            currentCivil,
            status: "Aún no llega la próxima medianoche: la Comarca aún cuenta este mismo día. Paul Sarando infiere de la cronología del relato que la jornada hobbit cambia entonces; el Apéndice D no lo formula con igual claridad.",
            startLabel: `${datePartsLabel(date)} · 00:00 (${place.timeZone})`,
            nextLabel: `${datePartsLabel(nextCivil)} · 00:00 (${place.timeZone})`,
        };
    }
    if (system === "rivendell") {
        if (!current.sunset) return undefined;
        const afterSunset = now.getTime() >= current.sunset.getTime();
        const start = afterSunset ? current.sunset : yesterday.sunset;
        const next = afterSunset ? tomorrow.sunset : current.sunset;
        return {
            currentCivil,
            status: afterSunset
                ? "La puesta del Sol ya abrió el día narrativo siguiente en Rivendel."
                : "Rivendel ya contó la puesta del Sol anterior; el siguiente cambio será al ponerse el Sol.",
            startLabel: boundaryLabel(start || null, place.timeZone),
            nextLabel: boundaryLabel(next || null, place.timeZone),
        };
    }
    if (!current.sunrise) return undefined;
    const beforeSunrise = now.getTime() < current.sunrise.getTime();
    const start = beforeSunrise ? yesterday.sunrise : current.sunrise;
    const next = beforeSunrise ? current.sunrise : tomorrow.sunrise;
    return {
        currentCivil,
        status: beforeSunrise
            ? "Gondor conserva el día anterior hasta la salida del Sol."
            : "La salida del Sol ya abrió el día narrativo de Gondor.",
        startLabel: boundaryLabel(start || null, place.timeZone),
        nextLabel: boundaryLabel(next || null, place.timeZone),
    };
}

export function chronicleGreetingForDevice(now: Date, referenceTimeZone: string, events?: SolarEvents): string {
    const minute = localDayMinute(now, referenceTimeZone);
    if (minute === undefined) return "¡Hola, viajero!";
    const hour = 60 * 60 * 1000;
    if (events?.condition === "normal" && events.sunrise && events.sunset) {
        const instant = now.getTime();
        const sunrise = events.sunrise.getTime();
        const sunset = events.sunset.getTime();
        if (instant < sunrise) return sunrise - instant < hour ? "¡Buenos días, viajero!" : "¡Buenas noches, viajero!";
        if (instant < sunset) {
            if (instant - sunrise < hour) return "¡Buenos días, viajero!";
            if (sunset - instant < hour) return "¡Buenas tardes, viajero!";
            return minute < 12 * 60 ? "¡Buenos días, viajero!" : "¡Buenas tardes, viajero!";
        }
        if (instant - sunset < hour) return "¡Buenas tardes, viajero!";
        return "¡Buenas noches, viajero!";
    }
    // Without usable solar events, use the reference clock without suggesting an astronomical transition.
    if (minute >= 5 * 60 && minute < 12 * 60) return "¡Buenos días, viajero!";
    if (minute >= 12 * 60 && minute < 19 * 60) return "¡Buenas tardes, viajero!";
    return "¡Buenas noches, viajero!";
}

export function chronicleNarrativeForReference(
    now: Date,
    place: SolarReferenceCity | null,
    events: SolarEvents | undefined
): string {
    const neutral = "Hoy el cielo guarda silencio; esta jornada no ofrece un cambio solar que podamos contar.";
    if (!place || !events || events.condition !== "normal" || !events.sunrise || !events.sunset) return neutral;

    const instant = now.getTime();
    const sunrise = events.sunrise.getTime();
    const sunset = events.sunset.getTime();
    const minute = localDayMinute(now, place.timeZone);
    if (minute === undefined) return neutral;

    // The prose changes at boundaries, not on the clock's per-second refresh.
    const justAfterMidnight = minute <= 30;
    const afterSunriseTransition = instant >= sunrise && instant - sunrise <= 60 * 60 * 1000;
    const beforeSunsetTransition = instant < sunset && sunset - instant <= 60 * 60 * 1000;
    const afterSunsetTransition = instant >= sunset && instant - sunset <= 60 * 60 * 1000;

    if (instant < sunrise) {
        return justAfterMidnight
            ? "La medianoche ha llegado en la Comarca. Los hobbits cuentan un nuevo día, aunque Gondor todavía aguarda los primeros rayos del Sol."
            : "Mientras la Comarca duerme, ya ha comenzado un nuevo día para los hobbits. Gondor aún espera los primeros rayos del Sol.";
    }
    if (afterSunriseTransition) {
        return "Los primeros rayos del Sol iluminan las montañas y, en Gondor, comienza una nueva jornada.";
    }
    if (beforeSunsetTransition) {
        return "El Sol comienza a despedirse tras las montañas. Los elfos de Rivendel se preparan para recibir un nuevo día.";
    }
    if (afterSunsetTransition) {
        return "El Sol se despide tras las montañas. Los elfos de Rivendel reciben un nuevo día, mientras los hobbits se preparan para descansar.";
    }
    if (instant < sunset) {
        return "El Sol ilumina los caminos de la Tierra Media. Hobbits, elfos y hombres llevan la cuenta de sus días de distintas maneras.";
    }
    if (justAfterMidnight) {
        return "La medianoche ha llegado en la Comarca. Los hobbits cuentan un nuevo día, aunque Gondor todavía aguarda los primeros rayos del Sol.";
    }
    return "En Rivendel ya ha comenzado un nuevo día, mientras los hobbits descansan y Gondor aguarda el amanecer.";
}

function activeModelDescription(options: Options): string {
    const shire = options.shireSync >= 0 ? shireSchemes[options.shireSync] : "Origen personalizado";
    const rivendell = options.rivendellSync >= 0 ? rivendellSchemes[options.rivendellSync] : "Origen personalizado";
    return `Comarca y Gondor: ${shire}, reglas ${options.traditional ? "tradicionales" : "gregorianas"}. Rivendel: ${rivendell}, reglas ${options.rivendellRules === "traditional" ? "tradicionales" : "reformadas"}.`;
}

function DecodedChroniclerAnimation({
    src,
    animationKey,
    replayFromStart = false,
    onReady,
}: {
    src: string;
    animationKey: string;
    replayFromStart?: boolean;
    onReady?: () => void;
}) {
    const [replaySrc, setReplaySrc] = useState<string | null>(null);
    const [decoded, setDecoded] = useState(false);
    useEffect(() => {
        if (!replayFromStart) return;
        let cancelled = false;
        let replayObjectUrl: string | null = null;
        setReplaySrc(null);
        setDecoded(false);

        if (typeof fetch !== "function" || typeof URL.createObjectURL !== "function") {
            setReplaySrc(src);
            return () => { cancelled = true; };
        }

        void cachedChroniclerAnimationBlob(src).then((blob) => {
            if (cancelled) return;
            replayObjectUrl = URL.createObjectURL(blob);
            setReplaySrc(replayObjectUrl);
        }).catch(() => {
            if (!cancelled) {
                setReplaySrc(src);
            }
        });

        return () => {
            cancelled = true;
            if (replayObjectUrl) URL.revokeObjectURL(replayObjectUrl);
        };
    }, [src, animationKey, replayFromStart, onReady]);

    const handleLoad = (event: React.SyntheticEvent<HTMLImageElement>) => {
        const image = event.currentTarget;
        const markDecoded = () => {
            if (image.isConnected) {
                setDecoded(true);
                onReady?.();
            }
        };
        if (typeof image.decode !== "function") {
            markDecoded();
            return;
        }
        void image.decode().then(markDecoded).catch(() => {
            // Keep the sleeping avatar's previous decode-failure behavior intact.
            if (onReady) markDecoded();
        });
    };

    const activeSrc = replayFromStart ? replaySrc : src;
    return activeSrc ? <img
        className={`day-start-chronicle-avatar-animation${decoded ? " is-decoded" : ""}`}
        data-avatar-layer="animated"
        src={activeSrc}
        width="576"
        height="384"
        alt=""
        aria-hidden="true"
        data-animation-key={animationKey}
        decoding="async"
        loading="eager"
        onLoad={handleLoad}
    /> : null;
}

const deviceNow = () => new Date();

export function DayStartExperience({ today, manual, options, names, onReturnToToday, nowProvider = deviceNow, timeZoneProvider }: DayStartExperienceProps) {
    const [initialReference] = useState(() => initialSolarReference(timeZoneProvider));
    const [active, setActive] = useState(true);
    const [now, setNow] = useState(() => new Date(nowProvider().getTime()));
    const [prefersReducedMotion, setPrefersReducedMotion] = useState(() =>
        typeof window !== "undefined" && typeof window.matchMedia === "function"
            ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
            : false
    );
    const [greetingAnimationActive, setGreetingAnimationActive] = useState(false);
    const [greetingAnimationCycle, setGreetingAnimationCycle] = useState(0);
    const greetingAnimationActiveRef = useRef(false);
    const greetingStopTimeoutRef = useRef<number | null>(null);
    const resetAutomaticGreetingTimeoutRef = useRef<(() => void) | null>(null);
    const mousePointerInsideAvatarRef = useRef(false);
    const touchGreetingGestureRef = useRef<{ pointerId: number; x: number; y: number; cancelled: boolean } | null>(null);
    const touchClickSuppressionUntilRef = useRef(0);
    const [skyIsVisible, setSkyIsVisible] = useState(false);
    const [documentIsVisible, setDocumentIsVisible] = useState(() =>
        typeof document === "undefined" || document.visibilityState !== "hidden"
    );
    const [place, setPlace] = useState<ReferencePlace | null>(initialReference.place);
    const [referenceMode, setReferenceMode] = useState<ReferenceMode>(initialReference.mode);
    const [cityPickerOpen, setCityPickerOpen] = useState(false);
    const [cityPickerId, setCityPickerId] = useState("");
    const [citySearch, setCitySearch] = useState("");
    const [cityChoices, setCityChoices] = useState<readonly SolarReferenceCity[]>(() => searchSolarCityChoices("", undefined, 12));
    const [citySearchPending, setCitySearchPending] = useState(false);
    const citySearchEpoch = useRef(0);
    const [worldCities, setWorldCities] = useState<readonly WorldSolarCity[] | undefined>();
    const [worldCatalogLoading, setWorldCatalogLoading] = useState(false);
    const [worldCatalogFailed, setWorldCatalogFailed] = useState(false);
    const worldCatalogPromiseRef = useRef<Promise<readonly WorldSolarCity[]> | null>(null);
    const mountedRef = useRef(true);
    const [coordinatesOpen, setCoordinatesOpen] = useState(false);
    const [latitudeText, setLatitudeText] = useState("");
    const [longitudeText, setLongitudeText] = useState("");
    const [customNameText, setCustomNameText] = useState("");
    const [coordinateTimeZoneText, setCoordinateTimeZoneText] = useState(initialReference.timeZone || "UTC");
    const [coordinateError, setCoordinateError] = useState("");
    const [candidateCity, setCandidateCity] = useState<ReferencePlace | null>(null);
    const [candidateSource, setCandidateSource] = useState<CityCandidateSource | null>(null);
    const [geolocationPending, setGeolocationPending] = useState(false);
    const [automaticResetFailed, setAutomaticResetFailed] = useState(false);
    const [geoMessage, setGeoMessage] = useState("");
    const requestEpoch = useRef(0);
    const skyFigureRef = useRef<HTMLElement | null>(null);
    const skyVisibilityRef = useRef(false);
    const [skyVisibilityCycle, setSkyVisibilityCycle] = useState(0);
    const updateSkyVisibility = (visible: boolean) => {
        if (visible && !skyVisibilityRef.current) setSkyVisibilityCycle((cycle) => cycle + 1);
        skyVisibilityRef.current = visible;
        setSkyIsVisible(visible);
    };
    const detectDeviceTimeZone = timeZoneProvider || (() => {
        try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ""; }
        catch { return ""; }
    });
    const [deviceTimeZone, setDeviceTimeZone] = useState(initialReference.timeZone);

    const ensureWorldCatalog = useCallback((): Promise<readonly WorldSolarCity[]> => {
        if (worldCities) return Promise.resolve(worldCities);
        if (worldCatalogPromiseRef.current) return worldCatalogPromiseRef.current;
        setWorldCatalogLoading(true);
        setWorldCatalogFailed(false);
        const request = import("./solarWorldCatalog.generated")
            .then((module) => module.loadWorldSolarCities())
            .then((records) => {
                if (mountedRef.current) {
                    setWorldCities(records);
                    setWorldCatalogLoading(false);
                }
                return records;
            })
            .catch((error: unknown) => {
                if (mountedRef.current) {
                    setWorldCatalogLoading(false);
                    setWorldCatalogFailed(true);
                }
                worldCatalogPromiseRef.current = null;
                throw error;
            });
        worldCatalogPromiseRef.current = request;
        return request;
    }, [worldCities]);

    useEffect(() => {
        const request = ++citySearchEpoch.current;
        if (!cityPickerOpen) {
            setCitySearchPending(false);
            return () => { if (citySearchEpoch.current === request) citySearchEpoch.current += 1; };
        }
        const curatedChoices = searchSolarCityChoices(citySearch, undefined, 12);
        setCityChoices(curatedChoices);
        if (!worldCities || !normalizeCitySearch(citySearch)) {
            setCitySearchPending(false);
            return () => { if (citySearchEpoch.current === request) citySearchEpoch.current += 1; };
        }
        setCitySearchPending(true);
        void searchSolarCityChoicesAsync(citySearch, worldCities, 12, () => citySearchEpoch.current !== request)
            .then((choices) => {
                if (citySearchEpoch.current !== request || !choices) return;
                setCityChoices(choices);
                setCitySearchPending(false);
            });
        return () => { if (citySearchEpoch.current === request) citySearchEpoch.current += 1; };
    }, [cityPickerOpen, citySearch, worldCities]);

    useEffect(() => {
        mountedRef.current = true;
        return () => { mountedRef.current = false; };
    }, []);

    useEffect(() => () => {
        requestEpoch.current += 1;
    }, []);

    useEffect(() => {
        if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
        const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
        const update = (event: MediaQueryListEvent) => setPrefersReducedMotion(event.matches);
        setPrefersReducedMotion(preference.matches);
        if (typeof preference.addEventListener === "function") {
            preference.addEventListener("change", update);
            return () => preference.removeEventListener("change", update);
        }
        preference.addListener(update);
        return () => preference.removeListener(update);
    }, []);

    useEffect(() => {
        const target = skyFigureRef.current;
        if (!active || !target) {
            updateSkyVisibility(false);
            return;
        }
        if (typeof IntersectionObserver === "undefined") {
            const updateVisibility = () => {
                const bounds = target.getBoundingClientRect();
                const hasLayout = bounds.width > 0 || bounds.height > 0;
                updateSkyVisibility(!hasLayout || (bounds.bottom > 0 && bounds.top < window.innerHeight));
            };
            updateVisibility();
            window.addEventListener("scroll", updateVisibility, { passive: true });
            window.addEventListener("resize", updateVisibility);
            return () => {
                window.removeEventListener("scroll", updateVisibility);
                window.removeEventListener("resize", updateVisibility);
            };
        }
        updateSkyVisibility(false);
        const observer = new IntersectionObserver((entries) => {
            const entry = entries.find((candidate) => candidate.target === target);
            if (entry) updateSkyVisibility(entry.isIntersecting && entry.intersectionRatio > 0);
        }, { threshold: 0.01 });
        observer.observe(target);
        return () => observer.disconnect();
    }, [active]);

    useEffect(() => {
        const updateVisibility = () => setDocumentIsVisible(document.visibilityState !== "hidden");
        updateVisibility();
        document.addEventListener("visibilitychange", updateVisibility);
        return () => document.removeEventListener("visibilitychange", updateVisibility);
    }, []);

    const referenceDate = useMemo(() => place ? civilDateAt(now, place.timeZone) : undefined, [now, place]);
    const adjacentEvents = useMemo(() => {
        if (!place || !referenceDate) return undefined;
        return {
            yesterday: placeEvents(addSolarCivilDays(referenceDate, -1), place),
            current: placeEvents(referenceDate, place),
            tomorrow: placeEvents(addSolarCivilDays(referenceDate, 1), place),
        };
    }, [place, referenceDate && partsKey(referenceDate)]);

    useEffect(() => {
        if (!active || manual) return;
        let timeout: number | undefined;
        const update = () => {
            const nextZone = detectDeviceTimeZone();
            setDeviceTimeZone(nextZone);
            if (referenceMode === "automatic" && nextZone !== deviceTimeZone) {
                setPlace(cityForTimeZone(nextZone) || null);
            } else if (place?.id === "coordenadas-temporales" && nextZone !== deviceTimeZone) {
                setPlace((current) => current?.id === "coordenadas-temporales"
                    ? { ...current, timeZone: nextZone || "UTC" }
                    : current);
            }
            setNow(new Date(nowProvider().getTime()));
        };
        const schedule = () => {
            if (timeout !== undefined) window.clearTimeout(timeout);
            if (!place || !referenceDate) return;
            const instant = nowProvider();
            const date = civilDateAt(instant, place.timeZone);
            const events = placeEvents(date, place);
            const nextDate = addSolarCivilDays(date, 1);
            const nextEvents = placeEvents(nextDate, place);
            const candidates = [
                nextMidnightAt(instant, place.timeZone),
                events.sunrise,
                events.sunset,
                nextEvents.sunrise,
                nextEvents.sunset,
            ].filter((value): value is Date => value !== null && value.getTime() > instant.getTime());
            const next = candidates.sort((left, right) => left.getTime() - right.getTime())[0];
            const delay = next ? Math.max(10, next.getTime() - instant.getTime() + 30) : 60_000;
            timeout = window.setTimeout(() => { update(); schedule(); }, delay);
        };
        const recheck = () => { update(); schedule(); };
        const visibility = () => { if (document.visibilityState === "visible") recheck(); };
        // When tracking is re-enabled (for example after returning from a manual
        // query), refresh the clock immediately instead of waiting for the
        // first minute tick or a solar boundary.
        update();
        schedule();
        const clockCheck = window.setInterval(recheck, 60_000);
        window.addEventListener("focus", recheck);
        window.addEventListener("pageshow", recheck);
        document.addEventListener("visibilitychange", visibility);
        return () => {
            if (timeout !== undefined) window.clearTimeout(timeout);
            window.clearInterval(clockCheck);
            window.removeEventListener("focus", recheck);
            window.removeEventListener("pageshow", recheck);
            document.removeEventListener("visibilitychange", visibility);
        };
    }, [active, manual, place, place?.timeZone, referenceDate && partsKey(referenceDate), nowProvider, timeZoneProvider, referenceMode, deviceTimeZone]);

    const invalidateGeolocation = () => {
        requestEpoch.current += 1;
        setGeolocationPending(false);
    };

    const activate = () => {
        if (active) {
            invalidateGeolocation();
            setActive(false);
            setCandidateCity(null);
            setCandidateSource(null);
            setCityPickerOpen(false);
            setGeoMessage("");
            setPlace(null);
            return;
        }
        const timeZone = detectDeviceTimeZone();
        const saved = loadSavedSolarReference();
        setDeviceTimeZone(timeZone);
        setCandidateCity(null);
        setCandidateSource(null);
        setCityPickerOpen(false);
        setGeoMessage("");
        if (saved) {
            setPlace(saved.place);
            setReferenceMode("saved");
        } else {
            setPlace(cityForTimeZone(timeZone) || null);
            setReferenceMode("automatic");
        }
        setAutomaticResetFailed(false);
        setNow(new Date(nowProvider().getTime()));
        setActive(true);
    };

    const openCityPicker = () => {
        invalidateGeolocation();
        setCandidateCity(null);
        setCandidateSource(null);
        setGeoMessage("");
        setCityPickerId(place?.id || "");
        setCitySearch("");
        setCoordinateTimeZoneText(place?.id === CUSTOM_SOLAR_REFERENCE_ID ? place.timeZone : deviceTimeZone || "UTC");
        setLatitudeText(place?.id === CUSTOM_SOLAR_REFERENCE_ID ? String(place.latitude) : "");
        setLongitudeText(place?.id === CUSTOM_SOLAR_REFERENCE_ID ? String(place.longitude) : "");
        setCustomNameText(place?.id === CUSTOM_SOLAR_REFERENCE_ID && place.label !== "Referencia personalizada" ? place.label : "");
        setCoordinatesOpen(place?.id === CUSTOM_SOLAR_REFERENCE_ID);
        setCityPickerOpen(true);
        void ensureWorldCatalog().catch(() => undefined);
    };

    const chooseManualCity = (id: string) => {
        invalidateGeolocation();
        const city = cityById(id) || cityChoices.find((item) => item.id === id);
        setCityPickerId(city?.id || "");
        setCandidateCity(city || null);
        setCandidateSource(city ? "manual" : null);
        setGeoMessage("");
    };

    const prepareCustomCandidate = (latitude: number, longitude: number, timeZone: string, message: string) => {
        const roundedLatitude = roundSolarCoordinate(latitude);
        const roundedLongitude = roundSolarCoordinate(longitude);
        setLatitudeText(String(roundedLatitude));
        setLongitudeText(String(roundedLongitude));
        setCoordinateTimeZoneText(timeZone || "UTC");
        setCustomNameText("");
        setCandidateCity({
            id: CUSTOM_SOLAR_REFERENCE_ID,
            label: "Referencia personalizada",
            latitude: roundedLatitude,
            longitude: roundedLongitude,
            timeZone: timeZone || "UTC",
            aliases: [],
        });
        setCandidateSource("custom");
        setCityPickerOpen(false);
        setCoordinatesOpen(false);
        setGeoMessage(message);
    };

    const useGeolocation = () => {
        invalidateGeolocation();
        setCityPickerOpen(false);
        setCandidateCity(null);
        setCandidateSource(null);
        setGeoMessage("");
        if (!navigator.geolocation) {
            setGeoMessage("Este navegador no ofrece geolocalización. Puedes elegir manualmente una ciudad.");
            return;
        }
        const request = requestEpoch.current;
        setGeolocationPending(true);
        setGeoMessage("El navegador puede pedir permiso. La ubicación precisa solo se usará para buscar una referencia pública cercana.");
        navigator.geolocation.getCurrentPosition(
            (position) => {
                if (request !== requestEpoch.current) return;
                setGeolocationPending(false);
                const latitude = position.coords.latitude;
                const longitude = position.coords.longitude;
                const accuracy = position.coords.accuracy;
                const curatedMatch = nearestReferenceCity(latitude, longitude, accuracy);
                if (!curatedMatch.ok && curatedMatch.reason !== "no-nearby-city") {
                    setGeolocationPending(false);
                    setGeoMessage(curatedMatch.reason === "imprecise"
                        ? "La ubicación disponible no tiene precisión suficiente para sugerir una ciudad. Puedes elegir una manualmente."
                        : "El navegador devolvió datos de ubicación inválidos. Puedes elegir una ciudad manualmente.");
                    return;
                }
                const timeZone = detectDeviceTimeZone() || "UTC";
                setGeoMessage("Revisando el catálogo mundial para sugerir la localidad de referencia más cercana.");
                void ensureWorldCatalog().then((records) => {
                    if (request !== requestEpoch.current) return;
                    const worldwideMatch = nearestWorldReferenceCity(latitude, longitude, accuracy, records);
                    if (worldwideMatch.ok) {
                        setCandidateCity(worldwideMatch.city);
                        setCandidateSource("detected");
                        setCityPickerOpen(false);
                        setGeoMessage(`Referencia pública cercana: ${worldwideMatch.city.label} (aproximada, a unos ${Math.round(worldwideMatch.distanceKm)} km). Confirma para usar sus coordenadas públicas.`);
                        return;
                    }
                    if (worldwideMatch.reason === "no-nearby-city") {
                        prepareCustomCandidate(latitude, longitude, timeZone,
                            "No encontramos una localidad del catálogo dentro de 80 km. Puedes usar esta referencia aproximada durante la sesión o guardarla en este dispositivo. No se identificó una ciudad.");
                    } else {
                        setGeoMessage(worldwideMatch.reason === "imprecise"
                            ? "La precisión dejó de ser suficiente para proponer una referencia. Puedes elegir una ciudad o introducir coordenadas manualmente."
                            : "La ubicación disponible no es válida. Puedes elegir una ciudad o introducir coordenadas manualmente.");
                    }
                }).catch(() => {
                    if (request !== requestEpoch.current) return;
                    if (curatedMatch.ok) {
                        setCandidateCity(curatedMatch.city);
                        setCandidateSource("detected");
                        setCityPickerOpen(false);
                        setGeoMessage(`No se pudo cargar el catálogo mundial. La referencia destacada más cercana es ${curatedMatch.city.label}, a unos ${Math.round(curatedMatch.distanceKm)} km; confirma para usar sus coordenadas públicas.`);
                    } else {
                        prepareCustomCandidate(latitude, longitude, timeZone,
                            "No se pudo cargar el catálogo mundial, así que no pudimos comprobar si hay una localidad cercana. Puedes usar esta referencia aproximada durante la sesión o guardarla localmente.");
                    }
                });
            },
            (error) => {
                if (request !== requestEpoch.current) return;
                setGeolocationPending(false);
                const message = error.code === error.PERMISSION_DENIED
                    ? "No se concedió permiso de ubicación. La referencia actual no cambia; puedes elegir otra ciudad."
                    : error.code === error.POSITION_UNAVAILABLE
                    ? "El navegador no pudo determinar la ubicación. La referencia actual no cambia; puedes elegir otra ciudad."
                    : "La solicitud de ubicación excedió el tiempo de espera. La referencia actual no cambia; puedes elegir otra ciudad.";
                setGeoMessage(message);
            },
            { enableHighAccuracy: false, maximumAge: 60_000, timeout: 12_000 }
        );
    };

    const confirmCandidate = () => {
        if (!candidateCity) return;
        invalidateGeolocation();
        if (candidateSource === "custom") {
            applyCustomReference(false);
            return;
        }
        const saved = saveSolarReference(candidateCity);
        setPlace(candidateCity);
        setReferenceMode(saved ? "saved" : "temporary");
        setAutomaticResetFailed(false);
        setCityPickerOpen(false);
        setCandidateCity(null);
        setGeoMessage(saved
            ? `Se guardó la referencia de ${candidateCity.label} en el almacenamiento local de este dispositivo. Se conservan datos públicos de la ciudad, no la ubicación precisa del navegador.`
            : `Se usará ${candidateCity.label} durante esta sesión; el almacenamiento local no está disponible.`);
        setCandidateSource(null);
    };

    const cancelCandidate = () => {
        invalidateGeolocation();
        setCandidateCity(null);
        setCandidateSource(null);
        setGeoMessage("");
    };

    const restoreAutomaticReference = () => {
        invalidateGeolocation();
        const removedSavedPreference = clearSavedSolarCity();
        setAutomaticResetFailed(!removedSavedPreference);
        const timeZone = detectDeviceTimeZone();
        setDeviceTimeZone(timeZone);
        setReferenceMode("automatic");
        setPlace(cityForTimeZone(timeZone) || null);
        setCandidateCity(null);
        setCandidateSource(null);
        setCityPickerOpen(false);
        setGeoMessage(!removedSavedPreference
            ? "Se usa la sugerencia de zona horaria durante esta sesión, pero no se pudo borrar la preferencia guardada; podría reaparecer al recargar. Puedes volver a intentar el restablecimiento."
            : cityForTimeZone(timeZone)
            ? "Se recuperó la sugerencia aproximada de la zona horaria; esta zona no identifica tu ubicación real."
            : "No hay una referencia automática fiable para esta zona. Elige una ciudad manualmente.");
    };

    const cancelCityPicker = () => {
        invalidateGeolocation();
        setCityPickerOpen(false);
        setCoordinatesOpen(false);
        setCandidateCity(null);
        setCandidateSource(null);
        setGeoMessage("");
    };

    const applyCustomReference = (persist: boolean) => {
        const latitude = Number(latitudeText);
        const longitude = Number(longitudeText);
        const timeZone = coordinateTimeZoneText.trim();
        if (!latitudeText.trim() || !longitudeText.trim() || !Number.isFinite(latitude) || !Number.isFinite(longitude)
            || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) {
            setCoordinateError("Introduce una latitud entre −90 y 90 y una longitud entre −180 y 180.");
            return;
        }
        if (!isValidSolarTimeZone(timeZone)) {
            setCoordinateError("Introduce una zona horaria IANA válida, por ejemplo America/Mexico_City.");
            return;
        }
        const roundedLatitude = roundSolarCoordinate(latitude);
        const roundedLongitude = roundSolarCoordinate(longitude);
        const name = customNameText.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
        const customPlace: ReferencePlace = {
            id: CUSTOM_SOLAR_REFERENCE_ID,
            label: name || "Referencia personalizada",
            latitude: roundedLatitude,
            longitude: roundedLongitude,
            timeZone,
            aliases: [],
        };
        const saved = persist && saveCustomSolarReference({
            latitude: roundedLatitude,
            longitude: roundedLongitude,
            timeZone,
            name,
        });
        setPlace(customPlace);
        setReferenceMode(saved ? "saved" : "temporary");
        setCityPickerOpen(false);
        setCoordinatesOpen(false);
        setCandidateCity(null);
        setCandidateSource(null);
        setCoordinateError("");
        setAutomaticResetFailed(false);
        setGeoMessage(saved
            ? `Se guardó ${name ? `“${name}”` : "la referencia personalizada"} en el almacenamiento local de este dispositivo. Las coordenadas se redondearon a 0.1°; el Almanaque no las envía a servicios ni las incluye en enlaces.`
            : persist
                ? "El almacenamiento local no está disponible. La referencia se usa solo durante esta sesión; no se guardó."
                : "Esta referencia aproximada se usa solo durante esta sesión; el Almanaque no envía sus coordenadas a servicios ni las incluye en enlaces.");
    };

    const applyTemporaryCoordinates = (event: React.FormEvent) => {
        event.preventDefault();
        invalidateGeolocation();
        applyCustomReference(false);
    };

    const customReferenceForm = (label: string) => <form className="day-start-coordinates" onSubmit={applyTemporaryCoordinates} noValidate aria-label={label}>
        <p>Las coordenadas se conservan redondeadas a 0.1° en esta referencia aproximada. Si la guardas, queda solo en el almacenamiento local de este dispositivo. El Almanaque no envía estas coordenadas a sus servidores ni las incluye en enlaces. La zona IANA indicada corresponde al dispositivo, no identifica la ubicación real.</p>
        <label htmlFor="day-start-custom-name">Nombre opcional<input id="day-start-custom-name" type="text" maxLength={80} value={customNameText} placeholder="Por ejemplo, Xalapa o Mi casa" onChange={(event) => setCustomNameText(event.currentTarget.value)} /></label>
        <label htmlFor="day-start-custom-latitude">Latitud<input id="day-start-custom-latitude" type="number" step="any" min="-90" max="90" value={latitudeText} onChange={(event) => setLatitudeText(event.currentTarget.value)} /></label>
        <label htmlFor="day-start-custom-longitude">Longitud<input id="day-start-custom-longitude" type="number" step="any" min="-180" max="180" value={longitudeText} onChange={(event) => setLongitudeText(event.currentTarget.value)} /></label>
        <label htmlFor="day-start-custom-timezone">Zona horaria IANA<input id="day-start-custom-timezone" type="text" value={coordinateTimeZoneText} onChange={(event) => setCoordinateTimeZoneText(event.currentTarget.value)} autoComplete="off" /></label>
        <div className="day-start-custom-actions">
            <button type="submit" className="day-start-location-button">Usar solo esta sesión</button>
            <button type="button" className="day-start-location-button" onClick={() => applyCustomReference(true)}>Guardar referencia solar</button>
            <button type="button" className="day-start-clear-button" onClick={candidateSource === "custom" ? cancelCandidate : cancelCityPicker}>Cancelar</button>
        </div>
        {coordinateError && <p className="day-start-error" role="alert">{coordinateError}</p>}
    </form>;

    const events = adjacentEvents;
    const selectedChroniclerState = chroniclerAvatarState(events?.current, now);
    const canAnimateChronicler = active && skyIsVisible && documentIsVisible && !prefersReducedMotion;
    const requestChroniclerGreeting = useCallback((manual = false) => {
        if (!canAnimateChronicler || !selectedChroniclerState || selectedChroniclerState === "madrugada"
            || (!manual && greetingAnimationActiveRef.current)) return false;

        greetingAnimationActiveRef.current = true;
        setGreetingAnimationCycle((cycle) => cycle + 1);
        setGreetingAnimationActive(true);
        if (greetingStopTimeoutRef.current !== null) window.clearTimeout(greetingStopTimeoutRef.current);
        greetingStopTimeoutRef.current = null;
        if (manual) resetAutomaticGreetingTimeoutRef.current?.();
        return true;
    }, [canAnimateChronicler, selectedChroniclerState]);
    const onChroniclerAnimationReady = useCallback(() => {
        if (!greetingAnimationActiveRef.current) return;
        if (greetingStopTimeoutRef.current !== null) window.clearTimeout(greetingStopTimeoutRef.current);
        greetingStopTimeoutRef.current = window.setTimeout(() => {
            greetingAnimationActiveRef.current = false;
            greetingStopTimeoutRef.current = null;
            setGreetingAnimationActive(false);
        }, CHRONICLER_GREETING_ANIMATION_MS);
    }, []);

    const manualGreetingAvailable = !!selectedChroniclerState
        && selectedChroniclerState !== "madrugada"
        && !prefersReducedMotion;
    const onChroniclerFocus = () => {
        // Keyboard focus scrolls the avatar into view; treat that as an explicit visible visit.
        if (active && documentIsVisible && !prefersReducedMotion) setSkyIsVisible(true);
    };
    const onChroniclerPointerEnter = (event: React.PointerEvent<HTMLButtonElement>) => {
        if (event.pointerType !== "mouse" || mousePointerInsideAvatarRef.current) return;
        mousePointerInsideAvatarRef.current = true;
        requestChroniclerGreeting(true);
    };
    const onChroniclerPointerLeave = (event: React.PointerEvent<HTMLButtonElement>) => {
        if (event.pointerType === "mouse") mousePointerInsideAvatarRef.current = false;
    };
    const onChroniclerPointerDown = (event: React.PointerEvent<HTMLButtonElement>) => {
        if (!canAnimateChronicler || event.pointerType !== "touch") return;
        touchGreetingGestureRef.current = {
            pointerId: event.pointerId,
            x: event.clientX,
            y: event.clientY,
            cancelled: false,
        };
    };
    const onChroniclerPointerMove = (event: React.PointerEvent<HTMLButtonElement>) => {
        const gesture = touchGreetingGestureRef.current;
        if (!gesture || event.pointerType !== "touch" || gesture.pointerId !== event.pointerId) return;
        if (Math.hypot(event.clientX - gesture.x, event.clientY - gesture.y) > 10) gesture.cancelled = true;
    };
    const onChroniclerPointerUp = (event: React.PointerEvent<HTMLButtonElement>) => {
        const gesture = touchGreetingGestureRef.current;
        if (!gesture || event.pointerType !== "touch" || gesture.pointerId !== event.pointerId) return;
        touchGreetingGestureRef.current = null;
        touchClickSuppressionUntilRef.current = Date.now() + 800;
        if (!gesture.cancelled) requestChroniclerGreeting(true);
    };
    const onChroniclerPointerCancel = (event: React.PointerEvent<HTMLButtonElement>) => {
        const gesture = touchGreetingGestureRef.current;
        if (!gesture || gesture.pointerId !== event.pointerId) return;
        touchGreetingGestureRef.current = null;
        touchClickSuppressionUntilRef.current = Date.now() + 800;
    };
    const onChroniclerClick = (event: React.MouseEvent<HTMLButtonElement>) => {
        const nativeEvent = event.nativeEvent as MouseEvent & {
            pointerType?: string;
            sourceCapabilities?: { firesTouchEvents: boolean } | null;
        };
        if (nativeEvent.pointerType === "touch" || nativeEvent.sourceCapabilities?.firesTouchEvents) {
            touchClickSuppressionUntilRef.current = 0;
            return;
        }
        if (event.detail !== 0) return; // Mouse clicks follow pointerenter; touch already fired at pointerup.
        if (touchClickSuppressionUntilRef.current > Date.now()) {
            touchClickSuppressionUntilRef.current = 0;
            return;
        }
        requestChroniclerGreeting(true); // Native Enter/Space and assistive-technology activation.
    };
    const onChroniclerKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
        if (event.key === "Enter" || event.key === " ") touchClickSuppressionUntilRef.current = 0;
    };

    useEffect(() => {
        if (!selectedChroniclerState || selectedChroniclerState === "madrugada" || !canAnimateChronicler) {
            mousePointerInsideAvatarRef.current = false;
            resetAutomaticGreetingTimeoutRef.current = null;
            if (greetingStopTimeoutRef.current !== null) window.clearTimeout(greetingStopTimeoutRef.current);
            greetingStopTimeoutRef.current = null;
            greetingAnimationActiveRef.current = false;
            setGreetingAnimationActive(false);
            return;
        }
        let cancelled = false;
        let repeatTimeout: number | undefined;
        const scheduleRepeat = () => {
            if (repeatTimeout !== undefined) window.clearTimeout(repeatTimeout);
            repeatTimeout = window.setTimeout(playGreeting, CHRONICLER_GREETING_INTERVAL_MS);
        };
        const playGreeting = () => {
            if (cancelled) return;
            requestChroniclerGreeting();
            scheduleRepeat();
        };
        resetAutomaticGreetingTimeoutRef.current = scheduleRepeat;
        playGreeting();
        return () => {
            cancelled = true;
            mousePointerInsideAvatarRef.current = false;
            resetAutomaticGreetingTimeoutRef.current = null;
            if (repeatTimeout !== undefined) window.clearTimeout(repeatTimeout);
            if (greetingStopTimeoutRef.current !== null) window.clearTimeout(greetingStopTimeoutRef.current);
            greetingStopTimeoutRef.current = null;
            greetingAnimationActiveRef.current = false;
            setGreetingAnimationActive(false);
        };
    }, [selectedChroniclerState, canAnimateChronicler, requestChroniclerGreeting]);

    const useAnimatedChronicler = !!selectedChroniclerState && canAnimateChronicler
        && (selectedChroniclerState === "madrugada" || greetingAnimationActive);
    const chroniclerAnimationKey = selectedChroniclerState
        ? `${selectedChroniclerState}-${selectedChroniclerState === "madrugada" ? "loop" : greetingAnimationCycle}-view${skyVisibilityCycle}`
        : "";
    const chroniclerAvatarClass = `day-start-chronicle-avatar${selectedChroniclerState ? ` is-${selectedChroniclerState}` : " is-unavailable"}`;
    const chroniclerAvatarContent = selectedChroniclerState && skyIsVisible ? <>
        <img
            className="day-start-chronicle-avatar-static"
            data-avatar-layer="static"
            src={chroniclerStaticAssets[selectedChroniclerState]}
            width="576"
            height="384"
            alt={manualGreetingAvailable ? "" : chroniclerAvatarAlt[selectedChroniclerState]}
            decoding="async"
            loading="eager"
        />
        {useAnimatedChronicler && <DecodedChroniclerAnimation
            key={chroniclerAnimationKey}
            animationKey={chroniclerAnimationKey}
            src={chroniclerAnimatedAssets[selectedChroniclerState]}
            replayFromStart={selectedChroniclerState !== "madrugada"}
            onReady={selectedChroniclerState !== "madrugada" ? onChroniclerAnimationReady : undefined}
        />}
    </> : selectedChroniclerState
        ? <span className="day-start-chronicle-avatar-placeholder" aria-hidden="true" />
        : <span className="day-start-chronicle-avatar-unavailable" role="note">No asignamos un estado visual sin amanecer y ocaso calculables.</span>;
    const cards = place && referenceDate && events && !manual
        ? systems.map((system) => {
            const card = makeCardData(system.id, now, referenceDate, place, events.yesterday, events.current, events.tomorrow);
            const narrativeCalendarDate = card ? civilDateFromParts(card.currentCivil) : undefined;
            const calendar = narrativeCalendarDate ? getCalendar(narrativeCalendarDate, system.id, options) : undefined;
            const selected = calendar && narrativeCalendarDate ? selectedDay(calendar, narrativeCalendarDate) : undefined;
            const label = selected ? dayLabel(selected, system.id, names) : undefined;
            return { system, card, calendar, label };
        })
        : [];

    const automaticScene: SkyScene = !place || !events?.current
        ? "no-sun"
        : events.current.condition !== "normal" || !events.current.sunrise || !events.current.sunset
            ? "no-sun"
            : now.getTime() < events.current.sunrise.getTime()
                ? events.current.sunrise.getTime() - now.getTime() < 60 * 60 * 1000 ? "dawn" : "night"
                : now.getTime() < events.current.sunset.getTime()
                    ? now.getTime() - events.current.sunrise.getTime() < 60 * 60 * 1000 ? "dawn"
                        : events.current.sunset.getTime() - now.getTime() < 60 * 60 * 1000 ? "dusk" : "day"
                    : now.getTime() - events.current.sunset.getTime() < 60 * 60 * 1000 ? "dusk" : "night";
    const skyScene = automaticScene;
    const sceneName = skyScene === "dawn" ? "Amanecer" : skyScene === "day" ? "Día" : skyScene === "dusk" ? "Ocaso" : skyScene === "no-sun" ? "Sin salida ni puesta calculable" : "Noche";
    const boundaryCards = [
        { id: "shire" as const, label: "La Comarca", boundary: "Medianoche", note: "Inferencia interpretativa", entry: cards.find((item) => item.system.id === "shire") },
        { id: "stewards" as const, label: "Gondor", boundary: "Amanecer", note: "Salida del Sol", entry: cards.find((item) => item.system.id === "stewards") },
        { id: "rivendell" as const, label: "Rivendel", boundary: "Ocaso", note: "Puesta del Sol", entry: cards.find((item) => item.system.id === "rivendell") },
    ];
    const deviceZone = deviceTimeZone || "UTC";
    const deviceCivilDate = civilDateAt(now, deviceZone);
    const referenceCivilDate = place ? civilDateAt(now, place.timeZone) : undefined;
    const clockDatesDiffer = !!referenceCivilDate && !sameCivilParts(deviceCivilDate, referenceCivilDate);
    const deviceClock = formatClockAt(now, deviceZone);
    const referenceClock = place ? formatClockAt(now, place.timeZone) : "";
    const clocksMatch = !!place && deviceClock === referenceClock && !clockDatesDiffer;
    const referenceQualifier = referenceMode === "automatic" ? "referencia aproximada" : referenceMode === "saved" ? "referencia confirmada" : "referencia temporal";
    const deviceDateSuffix = clockDatesDiffer ? ` · ${formatDateAt(now, deviceZone)}` : "";
    const referenceDateSuffix = clockDatesDiffer && place ? ` · ${formatDateAt(now, place.timeZone)}` : "";
    const chronicleGreeting = place
        ? chronicleGreetingForDevice(now, place.timeZone, events?.current)
        : "¡Hola, viajero!";
    const chronicleNarrative = chronicleNarrativeForReference(now, place, events?.current);
    const shortBoundaryLabel = (label: string) => place ? label.replace(` (${place.timeZone})`, "") : label;
    const customReference = place?.id === CUSTOM_SOLAR_REFERENCE_ID;
    return <section className="day-start-experience" aria-label="El ciclo del día">
        <div className="day-start-controls">
            <button type="button" className="day-start-toggle" aria-expanded={active} aria-controls={active ? "day-start-content" : undefined} onClick={activate}>
                {active ? "Ocultar ventana al cielo" : "Explorar el comienzo del día"}
            </button>
            <a className="day-start-guide-link" href="#guia/7">Leer la explicación ampliada en la Guía ↗</a>
        </div>
        {active && <div id="day-start-content" className="day-start-content">
            <figure className="day-start-sky" ref={(element) => { skyFigureRef.current = element; }} data-sky-state={skyScene} aria-label={`Paisaje ilustrativo de ${sceneName.toLocaleLowerCase("es-MX")}`}>
                <div className="day-start-sky-content">
                    <h2 id="day-start-title" className="day-start-sky-title">El ciclo del día</h2>
                    <div className="day-start-chronicle-signature">
                        <img className="day-start-chronicle-mark" src={chroniclerIcon} alt="" aria-hidden="true" />
                        <span className="day-start-chronicle-credit">El cronista de las cavernas</span>
                    </div>
                    <div className="day-start-chronicle-visit">
                        <div className="day-start-chronicle-avatar-column">
                            {manualGreetingAvailable ? <button
                                type="button"
                                className={`${chroniclerAvatarClass} day-start-chronicle-avatar-button`}
                                data-avatar-state={selectedChroniclerState || "unavailable"}
                                data-motion={selectedChroniclerState ? useAnimatedChronicler ? "animated" : "static" : "none"}
                                data-greeting-cycle={greetingAnimationCycle}
                                aria-label="Pedir un saludo al Cronista de las Cavernas"
                                aria-disabled={!canAnimateChronicler}
                                onFocus={onChroniclerFocus}
                                onPointerEnter={onChroniclerPointerEnter}
                                onPointerLeave={onChroniclerPointerLeave}
                                onPointerDown={onChroniclerPointerDown}
                                onPointerMove={onChroniclerPointerMove}
                                onPointerUp={onChroniclerPointerUp}
                                onPointerCancel={onChroniclerPointerCancel}
                                onKeyDown={onChroniclerKeyDown}
                                onClick={onChroniclerClick}
                            >
                                {chroniclerAvatarContent}
                            </button> : <div
                                className={chroniclerAvatarClass}
                                data-avatar-state={selectedChroniclerState || "unavailable"}
                                data-motion={selectedChroniclerState ? useAnimatedChronicler ? "animated" : "static" : "none"}
                                data-greeting-cycle={greetingAnimationCycle}
                            >
                                {chroniclerAvatarContent}
                            </div>}
                        </div>
                        <p className="day-start-chronicle-message">
                        <span className="day-start-chronicle-greeting">{chronicleGreeting} Desde las profundidades de Aglarond te doy la bienvenida.</span>
                        <span className="day-start-chronicle-narrative">{chronicleNarrative}</span>
                        </p>
                    </div>
                    <div className={`day-start-sky-clock-panel ${clocksMatch ? "is-shared" : "is-split"}`} aria-label="Hora del dispositivo y referencia solar">
                        {clocksMatch ? <div className="day-start-sky-clock-cell">
                            <span>Referencia solar · {place?.label}</span>
                            <strong>{referenceClock}{referenceDateSuffix}</strong>
                            <small>{deviceZone === place?.timeZone
                                ? `${place?.timeZone} · ${referenceQualifier}`
                                : `Misma hora en ${deviceZone} y ${place?.timeZone} · ${referenceQualifier}`}</small>
                        </div> : <>
                            <div className="day-start-sky-clock-cell">
                                <span>Hora del dispositivo · {deviceZone}</span>
                                <strong>{deviceClock}{deviceDateSuffix}</strong>
                            </div>
                            <div className="day-start-sky-clock-cell">
                                <span>Referencia solar · {place?.label || "sin ciudad"}</span>
                                {place ? <><strong>{referenceClock}{referenceDateSuffix}</strong><small>{place.timeZone} · {referenceQualifier}</small></> : <strong>No hay una referencia fiable elegida</strong>}
                            </div>
                        </>}
                    </div>
                    {place && events ? <SolarCycleTimeline
                        now={now}
                        timeZone={place.timeZone}
                        placeLabel={`${place.label} · ${place.timeZone}`}
                        yesterday={events.yesterday}
                        current={events.current}
                        tomorrow={events.tomorrow}
                        unavailableMessage={events.current.condition === "polar-night"
                            ? "La referencia atraviesa una noche polar: no hay una serie completa de salida y puesta del Sol para trazar el ciclo. No se inventan transiciones."
                            : events.current.condition === "polar-day"
                                ? "La referencia atraviesa un día polar: no hay una serie completa de salida y puesta del Sol para trazar el ciclo. No se inventan transiciones."
                                : "No hay una serie completa de salida y puesta del Sol para trazar este ciclo. No se inventan transiciones."}
                    /> : <p className="solar-cycle-unavailable" role="status">Elige una ciudad de referencia para calcular el ciclo solar local.</p>}
                    <p className="day-start-sky-footnote">* La medianoche como comienzo del día de la Comarca es una interpretación. La voz del Cronista es una creación editorial de Aglarond.</p>
                </div>
            </figure>
            <details className="day-start-boundary-details">
                <summary>¿Cuándo comienza el día en cada tradición?</summary>
                <p className="day-start-boundary-intro">Las horas mostradas corresponden a la ciudad de referencia. Usamos su amanecer, su ocaso y su medianoche para ilustrar cuándo comienza el día en Gondor, Rivendel y la Comarca, respectivamente. No son horas propias de la Tierra Media. La medianoche hobbit se presenta como una interpretación editorial.</p>
                <section className="day-start-boundaries" aria-label="Detalle del comienzo del día en cada tradición">
                {boundaryCards.map((item) => <article className="day-start-boundary" key={item.id}>
                    <div className="day-start-boundary-top"><h3>{item.label}</h3><span>{item.boundary}</span></div>
                    {item.note && <small>{item.id === "shire" ? "Inferencia interpretativa" : item.note}</small>}
                    {item.entry?.card ? <div className="day-start-boundary-times">
                        <p><span>Jornada actual comenzó</span><strong>{shortBoundaryLabel(item.entry.card.startLabel)}</strong></p>
                        <p><span>Próximo cambio</span><strong>{shortBoundaryLabel(item.entry.card.nextLabel)}</strong></p>
                    </div> : <p className="day-start-unavailable">No hay {item.id === "rivendell" ? "puesta" : "salida"} calculable; el inicio solar de esta jornada no se puede determinar.</p>}
                </article>)}
                </section>
            </details>
            {manual ? <aside className="day-start-manual-note" role="note">
                <strong>Consulta manual activa.</strong> La fecha elegida en Calendarios permanece intacta. Esta experiencia usa el tiempo real del dispositivo y no sustituye esa consulta.
                {onReturnToToday && <button type="button" className="text-button" onClick={onReturnToToday}>Volver a Hoy para activar el seguimiento</button>}
            </aside> : null}
            <details className="day-start-five-details">
                <summary>Ver el detalle de los cinco cómputos</summary>
                <p>Las cinco equivalencias usan la configuración activa de sincronización y nomenclatura. El reloj de la ciudad de referencia ayuda a explicar el comienzo del día; no elige otro modelo.</p>
                <div className="day-start-five-detail-list">
                    {cards.map(({ system, card, calendar, label }) => <article className="day-start-five-detail" key={system.id}>
                        <h3>{system.short}</h3>
                        {card && calendar && label ? <><strong>{label} · año {calendar.year.toLocaleString("es-MX", { useGrouping: false })}</strong><p>{card.status}</p><p><b>Este día comenzó:</b> {card.startLabel}<br/><b>El siguiente comienza:</b> {card.nextLabel}</p></> : <p className="day-start-unavailable">No se puede determinar la fecha narrativa de este cómputo con las transiciones solares disponibles.</p>}
                    </article>)}
                </div>
            </details>
            <details className="day-start-reference-details">
                <summary>Referencia solar y opciones de ciudad</summary>
                <div className="day-start-reference">
                    {place ? <p className="day-start-reference-summary day-start-place-line"><strong>Referencia solar: {place.label}{referenceMode === "temporary" ? " (temporal)" : referenceMode === "saved" ? " (confirmada)" : " (aproximada)"}.</strong> {referenceMode === "automatic"
                        ? `Detectamos la zona horaria (${deviceTimeZone}), pero no identifica tu ubicación real. Si quieres ajustar los horarios solares a tu ciudad, puedes pedir una sugerencia.`
                        : referenceMode === "saved" && customReference
                            ? `Esta referencia personalizada usa coordenadas redondeadas a 0.1° y la zona IANA ${place.timeZone}. Está guardada solo en el almacenamiento local de este dispositivo.`
                            : referenceMode === "saved"
                                ? "Esta ciudad se guarda como referencia pública en el almacenamiento local de este dispositivo; no se conserva la ubicación precisa del navegador."
                                : customReference
                                    ? `Esta referencia aproximada solo se usa durante esta sesión, en la zona IANA ${place.timeZone}; no se ha guardado.`
                                    : "Esta ciudad se usa durante esta sesión y no se guarda ni se comparte."}</p> : <p className="day-start-reference-summary day-start-place-line"><strong>No hay una referencia automática fiable para la zona horaria detectada.</strong> Elige una ciudad del catálogo; no suponemos que estés en Ciudad de México.</p>}
                    <div className="day-start-location-actions">
                        <button type="button" className="day-start-location-button" onClick={useGeolocation}>Detectar mi ciudad</button>
                        <button type="button" className="day-start-location-button" onClick={openCityPicker}>Elegir otra ciudad</button>
                        {customReference && <button type="button" className="day-start-location-button" onClick={openCityPicker}>Editar referencia personalizada</button>}
                        {customReference && referenceMode === "saved"
                            ? <button type="button" className="day-start-clear-button" onClick={restoreAutomaticReference}>Eliminar referencia guardada</button>
                            : (referenceMode !== "automatic" || automaticResetFailed)
                                ? <button type="button" className="day-start-clear-button" onClick={restoreAutomaticReference}>Recuperar referencia automática</button>
                                : null}
                        {referenceMode === "automatic" && place && <span className="day-start-zone">Zona horaria usada solo para sugerir: <strong>{deviceTimeZone}</strong>.</span>}
                    </div>
                </div>
                {cityPickerOpen && <div className="day-start-city-picker">
                    <label htmlFor="day-start-city-search">Buscar ciudad, región o país</label>
                    <input id="day-start-city-search" type="search" value={citySearch} onChange={(event) => { setCitySearch(event.currentTarget.value); setCityPickerId(""); setCandidateCity(null); setCandidateSource(null); }} placeholder="Escribe una localidad; por ejemplo Xalapa o Cáceres" aria-controls="day-start-city-select" aria-describedby="day-start-city-search-help" />
                    <small id="day-start-city-search-help" className="day-start-catalog-help">Hasta 12 coincidencias, con región y país. El catálogo de GeoNames puede omitir poblaciones pequeñas.</small>
                    <small className="day-start-catalog-attribution">
                        Catálogo: registros seleccionados, normalizados y comprimidos de{" "}
                        <a href="https://www.geonames.org/export/" target="_blank" rel="noopener noreferrer">GeoNames cities500</a>
                        {" "}(corte 31 dic 2026), bajo{" "}
                        <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>.
                    </small>
                    {worldCatalogLoading && <p className="day-start-feedback" role="status">Cargando el catálogo mundial en este dispositivo…</p>}
                    {worldCatalogFailed && <p className="day-start-feedback" role="status">No se pudo cargar el catálogo mundial. Puedes buscar las referencias destacadas o introducir coordenadas.</p>}
                    {citySearchPending && <p className="day-start-feedback" role="status">Buscando coincidencias…</p>}
                    <label htmlFor="day-start-city-select">Localidades disponibles</label>
                    <select id="day-start-city-select" value={cityPickerId} onChange={(event) => chooseManualCity(event.currentTarget.value)}>
                        <option value="">Selecciona una localidad</option>
                        {cityChoices.map((item) => <option key={item.id} value={item.id}>{item.label}{item.timeZone === deviceTimeZone ? " · coincide con la zona del dispositivo" : ""}</option>)}
                    </select>
                    {citySearch && !worldCatalogLoading && !citySearchPending && cityChoices.length === 0 && <p className="day-start-feedback" role="status">No encontramos coincidencias con ese texto. Puedes probar otra grafía o introducir coordenadas.</p>}
                    <button type="button" className="day-start-location-button" disabled={!candidateCity || candidateSource !== "manual"} onClick={confirmCandidate}>Confirmar ciudad y guardar</button>
                    <button type="button" className="day-start-clear-button" onClick={() => {
                        invalidateGeolocation();
                        setCandidateCity(null);
                        setCandidateSource(null);
                        setCityPickerId("");
                        setCoordinateError("");
                        if (!coordinatesOpen) {
                            setLatitudeText("");
                            setLongitudeText("");
                            setCustomNameText("");
                            setCoordinateTimeZoneText(deviceTimeZone || "UTC");
                        }
                        setCoordinatesOpen((open) => !open);
                    }}>{coordinatesOpen ? "Cerrar coordenadas" : "Introducir o fijar coordenadas"}</button>
                    {coordinatesOpen && customReferenceForm("Coordenadas de una referencia solar personalizada")}
                    <button type="button" className="day-start-clear-button" onClick={cancelCityPicker}>Cancelar</button>
                </div>}
                <p className="day-start-base-note">La fecha principal sigue el día local del dispositivo. La zona de referencia determina únicamente el cielo y los horarios solares. Modelo activo: <strong>{activeModelDescription(options)}</strong></p>
                {geolocationPending && <p className="day-start-feedback" role="status">Esperando la respuesta del navegador. El Almanaque usará las coordenadas en memoria para buscar una referencia; no las enviará a sus servidores ni las añadirá a enlaces.</p>}
                {geoMessage && <p className="day-start-feedback" role="status">{geoMessage}</p>}
                {candidateCity && candidateSource === "detected" && <div className="day-start-city-confirmation" role="group" aria-label="Confirmación de ciudad detectada">
                    <p><strong>¿Usar {candidateCity.label}?</strong> Para calcular se usarán las coordenadas públicas de referencia de esa ciudad; las coordenadas originales del dispositivo se descartan.</p>
                    <button type="button" className="day-start-location-button" onClick={confirmCandidate}>Confirmar ciudad y guardar</button>
                    <button type="button" className="day-start-clear-button" onClick={cancelCandidate}>Cancelar</button>
                </div>}
                {candidateCity && candidateSource === "custom" && <div className="day-start-city-confirmation" role="group" aria-label="Confirmar referencia solar aproximada">
                    <p><strong>Referencia solar aproximada.</strong> La ubicación original solo se usó en memoria para buscar. El formulario contiene coordenadas redondeadas a 0.1° y la zona horaria del dispositivo; puedes corregirlas o asignarles un nombre antes de usar o guardar.</p>
                    {customReferenceForm("Referencia solar aproximada personalizada")}
                </div>}
            </details>
        </div>}
    </section>;
}

export default DayStartExperience;
