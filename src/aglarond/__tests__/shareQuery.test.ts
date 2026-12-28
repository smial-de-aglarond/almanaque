import { describe, expect, it } from "@jest/globals";
import { fullYearDate } from "../../Utils";
import { RivendellRulesEnum } from "../../RivendellReckoning";
import { defaults, setRivendellScheme, setShireScheme } from "../calendar";
import { GeneralPreferences } from "../preferences";
import { createShareUrl, parseShareUrl, SHARE_QUERY_VERSION, ShareableCalendarState } from "../shareQuery";

function state(overrides: Partial<ShareableCalendarState> = {}): ShareableCalendarState {
    const preferences: GeneralPreferences = {
        options: defaults(),
        names: "appendixD",
        system: "shire",
        compare: true,
        second: "rivendell",
        yearView: false,
        vertical: false,
        secondYearView: true,
        secondVertical: true,
    };
    return {
        ...preferences,
        date: { year: 2026, month: 2, day: 25 },
        ...overrides,
    };
}

describe("enlaces compartibles de consultas", () => {
    it("reproduce fecha, cómputos, modelos, reglas, nombres y vistas con IDs estables", () => {
        const options = setRivendellScheme(setShireScheme(defaults(), 3), 4);
        options.traditional = true;
        options.rivendellRules = RivendellRulesEnum.REFORMED;
        const original = state({
            date: { year: 2028, month: 1, day: 29 },
            options,
            system: "kings",
            second: "new",
            names: "quenya",
            vertical: true,
        });
        const href = createShareUrl("https://almanaque.test/#calendarios", original);
        expect(href).toBeDefined();
        const params = new URL(href!).searchParams;
        expect(params.get("ag_v")).toBe(String(SHARE_QUERY_VERSION));
        expect(params.get("ag_shire_sync")).toBe("south-solstice");
        expect(params.get("ag_rivendell_sync")).toBe("enderi-march-25-southern");

        const decoded = parseShareUrl(href!);
        expect(decoded?.date).toEqual(original.date);
        expect(decoded?.system).toBe("kings");
        expect(decoded?.second).toBe("new");
        expect(decoded?.names).toBe("quenya");
        expect(decoded?.options).toMatchObject({
            shireSync: 3,
            rivendellSync: 4,
            traditional: true,
            rivendellRules: RivendellRulesEnum.REFORMED,
        });
        expect(decoded?.yearView).toBe(original.yearView);
        expect(decoded?.vertical).toBe(true);
        expect(decoded?.secondYearView).toBe(true);
        expect(decoded?.secondVertical).toBe(true);
        expect(new URL(href!).hash).toBe("#calendarios");
    });

    it("conserva año cero, años negativos y ambos orígenes personalizados como componentes civiles", () => {
        const options = {
            ...defaults(),
            shireSync: -1,
            shireEpoch: fullYearDate(0, 1, 29),
            rivendellSync: -1,
            rivendellEpoch: fullYearDate(-44, 2, 15),
            traditional: true,
            rivendellRules: RivendellRulesEnum.REFORMED,
        };
        const original = state({ date: { year: 0, month: 1, day: 29 }, options });
        const href = createShareUrl("https://almanaque.test/", original)!;
        const params = new URL(href).searchParams;
        expect(params.get("ag_y")).toBe("0");
        expect(params.get("ag_shire_origin")).toBe("0,1,29");
        expect(params.get("ag_rivendell_origin")).toBe("-44,2,15");

        const decoded = parseShareUrl(href);
        expect(decoded?.date).toEqual({ year: 0, month: 1, day: 29 });
        expect(decoded?.options.shireSync).toBe(-1);
        expect(decoded?.options.shireEpoch).toEqual(fullYearDate(0, 1, 29));
        expect(decoded?.options.rivendellSync).toBe(-1);
        expect(decoded?.options.rivendellEpoch).toEqual(fullYearDate(-44, 2, 15));
        expect(decoded?.options.rivendellRules).toBe(RivendellRulesEnum.REFORMED);

        const negative = parseShareUrl("https://almanaque.test/?ag_v=1&ag_y=-44&ag_m=2&ag_d=15"
            + "&ag_system=shire&ag_compare=0&ag_second=rivendell&ag_shire_sync=appendix-d"
            + "&ag_shire_rules=gregorian&ag_rivendell_sync=enderi-september-22"
            + "&ag_rivendell_rules=traditional&ag_names=es&ag_year_view=0&ag_orientation=horizontal"
            + "&ag_second_year_view=0&ag_second_orientation=horizontal");
        expect(negative?.date).toEqual({ year: -44, month: 2, day: 15 });
    });

    it("borra parámetros no relacionados para no compartir datos ajenos al estado del almanaque", () => {
        const href = createShareUrl("https://almanaque.test/?email=private&place=elsewhere#taller", state())!;
        expect(href).not.toContain("email");
        expect(href).not.toContain("private");
        expect(href).not.toContain("place");
        expect(new URL(href).hash).toBe("#taller");
    });

    it.each([
        ["bad Gregorian date", "https://almanaque.test/?ag_v=1&ag_y=2026&ag_m=1&ag_d=30"],
        ["unknown scheme", "https://almanaque.test/?ag_v=9"],
        ["malformed year", "https://almanaque.test/?ag_v=1&ag_y=20x6"],
        ["missing required state", "https://almanaque.test/?ag_v=1&ag_y=2026"],
        ["unknown system", "https://almanaque.test/?ag_v=1&ag_y=2026&ag_m=2&ag_d=25&ag_system=unknown"],
    ])("regresa estado seguro ante enlace inválido: %s", (_label, href) => {
        expect(parseShareUrl(href)).toBeUndefined();
    });

    it("rechaza orígenes personalizados inválidos y campos ajenos a modelos predefinidos", () => {
        const base = "https://almanaque.test/?ag_v=1&ag_y=2026&ag_m=2&ag_d=25"
            + "&ag_system=shire&ag_compare=0&ag_second=rivendell&ag_shire_rules=gregorian"
            + "&ag_rivendell_rules=traditional&ag_names=es&ag_year_view=0&ag_orientation=horizontal"
            + "&ag_second_year_view=0&ag_second_orientation=horizontal";
        expect(parseShareUrl(`${base}&ag_shire_sync=custom&ag_shire_origin=2026,1,30&ag_rivendell_sync=enderi-september-22`))
            .toBeUndefined();
        expect(parseShareUrl(`${base}&ag_shire_sync=appendix-d&ag_shire_origin=0,1,29&ag_rivendell_sync=enderi-september-22`))
            .toBeUndefined();
        expect(createShareUrl("https://almanaque.test/", state({
            options: { ...defaults(), shireSync: -1, shireEpoch: new Date(Number.NaN) },
        }))).toBeUndefined();
    });

    it("rechaza un estado inválido al crear enlace en vez de serializarlo parcialmente", () => {
        expect(createShareUrl("https://almanaque.test/", state({ date: { year: 2026, month: 1, day: 30 } })))
            .toBeUndefined();
        expect(createShareUrl("relative/path", state())).toBeUndefined();
    });
});
