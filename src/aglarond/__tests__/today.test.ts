import { it, expect } from "@jest/globals";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import * as typescript from "typescript";
import {
    civilDateFromParts,
    civilDateParts,
    createDateTrackingState,
    type CivilDateParts,
    localCivilDate,
    nextLocalMidnight,
    returnToToday,
    selectManualDate,
    updateLocalToday,
} from "../today";

const originalTimeZone =
    process.env.TZ
    || Intl.DateTimeFormat().resolvedOptions().timeZone
    || "UTC";

function inTimeZone<T>(timeZone: string, run: () => T): T {
    const previous = process.env.TZ || originalTimeZone;
    try {
        process.env.TZ = timeZone;
        return run();
    } finally {
        process.env.TZ = previous;
    }
}

const parts = (value: Date | CivilDateParts) => {
    if (!(value instanceof Date)) {
        return [value.year, value.month, value.day, 0, 0, 0, 0];
    }
    return [
        value.getFullYear(),
        value.getMonth(),
        value.getDate(),
        value.getHours(),
        value.getMinutes(),
        value.getSeconds(),
        value.getMilliseconds(),
    ];
};

function localCivilPartsInChildTimeZone(timeZone: string, instant: Date) {
    const source = readFileSync(resolve(__dirname, "../today.ts"), "utf8");
    const compiled = typescript.transpileModule(source, {
        compilerOptions: {
            module: typescript.ModuleKind.CommonJS,
            target: typescript.ScriptTarget.ES2020,
        },
    }).outputText;
    const childScript = [
        "const compiled = " + JSON.stringify(compiled) + ";",
        "const loaded = { exports: {} };",
        "const fakeRequire = (id) => {",
        "  if (id === 'react') return { useCallback: (fn) => fn, useEffect: () => {}, useState: () => [] };",
        "  if (id === './calendar') return { dateKey: (date) => [date.getFullYear(), date.getMonth(), date.getDate()].join('-') };",
        "  throw new Error('Unexpected module: ' + id);",
        "};",
        "new Function('exports', 'require', 'module', compiled)(loaded.exports, fakeRequire, loaded);",
        "const civil = loaded.exports.localCivilDate(new Date(" + JSON.stringify(instant.toISOString()) + "));",
        "process.stdout.write(JSON.stringify([civil.getFullYear(), civil.getMonth(), civil.getDate(), civil.getHours(), civil.getMinutes()]));",
    ].join("\n");
    const result = spawnSync(process.execPath, ["-e", childScript], {
        encoding: "utf8",
        env: { ...process.env, TZ: timeZone },
    });
    if (result.error) throw result.error;
    if (result.status !== 0) {
        throw new Error(result.stderr || ("Child process failed in " + timeZone + "."));
    }
    return JSON.parse(result.stdout) as number[];
}

function nextLocalMidnightInChildTimeZone(timeZone: string, instant: string) {
    const source = readFileSync(resolve(__dirname, "../today.ts"), "utf8");
    const compiled = typescript.transpileModule(source, {
        compilerOptions: {
            module: typescript.ModuleKind.CommonJS,
            target: typescript.ScriptTarget.ES2020,
        },
    }).outputText;
    const childScript = [
        "const compiled = " + JSON.stringify(compiled) + ";",
        "const loaded = { exports: {} };",
        "const fakeRequire = (id) => {",
        "  if (id === 'react') return { useCallback: (fn) => fn, useEffect: () => {}, useState: () => [] };",
        "  if (id === './calendar') return { dateKey: (date) => [date.getFullYear(), date.getMonth(), date.getDate()].join('-') };",
        "  throw new Error('Unexpected module: ' + id);",
        "};",
        "new Function('exports', 'require', 'module', compiled)(loaded.exports, fakeRequire, loaded);",
        "const now = new Date(" + JSON.stringify(instant) + ");",
        "const next = loaded.exports.nextLocalMidnight(now);",
        "process.stdout.write(JSON.stringify({ parts: [next.getFullYear(), next.getMonth(), next.getDate(), next.getHours(), next.getMinutes(), next.getSeconds(), next.getMilliseconds()], delay: next.getTime() - now.getTime() }));",
    ].join("\n");
    const result = spawnSync(process.execPath, ["-e", childScript], {
        encoding: "utf8",
        env: { ...process.env, TZ: timeZone },
    });
    if (result.error) throw result.error;
    if (result.status !== 0) {
        throw new Error(result.stderr || ("Child process failed in " + timeZone + "."));
    }
    return JSON.parse(result.stdout) as { parts: number[]; delay: number };
}

it("obtiene la fecha civil local y calcula la medianoche al cambiar de año", () => {
    inTimeZone("America/Ciudad_Juarez", () => {
        const now = new Date(2026, 11, 31, 23, 59, 30);
        expect(parts(localCivilDate(now))).toEqual([2026, 11, 31, 0, 0, 0, 0]);
        expect(parts(nextLocalMidnight(now))).toEqual([2027, 0, 1, 0, 0, 0, 0]);
        expect(nextLocalMidnight(now).getTime() - now.getTime()).toBe(30_000);
    });
});

it("calcula la siguiente medianoche local a través de los cambios de horario", () => {
    const spring = nextLocalMidnightInChildTimeZone("America/Chicago", "2024-03-10T06:30:00.000Z");
    expect(spring.parts).toEqual([2024, 2, 11, 0, 0, 0, 0]);
    expect(spring.delay).toBe(22.5 * 60 * 60 * 1000);

    const fall = nextLocalMidnightInChildTimeZone("America/Chicago", "2024-11-03T05:30:00.000Z");
    expect(fall.parts).toEqual([2024, 10, 4, 0, 0, 0, 0]);
    expect(fall.delay).toBe(24.5 * 60 * 60 * 1000);
});

it("mantiene fija la consulta manual al avanzar el día local", () => {
    inTimeZone("America/Ciudad_Juarez", () => {
        const beforeMidnight = new Date(2026, 11, 31, 23, 59);
        const initial = createDateTrackingState(beforeMidnight);
        const selected = selectManualDate(initial, new Date(2026, 5, 21, 14, 30));
        const nextDay = updateLocalToday(selected, new Date(2027, 0, 1, 0, 1));

        expect(nextDay.mode).toBe("manual");
        expect(parts(nextDay.today)).toEqual([2027, 0, 1, 0, 0, 0, 0]);
        expect(parts(nextDay.query)).toEqual([2026, 5, 21, 0, 0, 0, 0]);
    });
});

it("Hoy reactiva el seguimiento y la consulta vuelve a avanzar al día siguiente", () => {
    inTimeZone("America/Ciudad_Juarez", () => {
        const manual = selectManualDate(
            createDateTrackingState(new Date(2026, 11, 31, 12)),
            new Date(2024, 1, 29, 10)
        );
        const followingToday = returnToToday(manual, new Date(2027, 0, 1, 1));
        const nextDay = updateLocalToday(followingToday, new Date(2027, 0, 2, 0, 1));

        expect(followingToday.mode).toBe("today");
        expect(parts(followingToday.query)).toEqual([2027, 0, 1, 0, 0, 0, 0]);
        expect(parts(nextDay.query)).toEqual([2027, 0, 2, 0, 0, 0, 0]);
    });
});

it("a las 04:00 UTC distingue Hoy en Ciudad Juárez y Buenos Aires", () => {
    const instant = new Date("2027-01-01T04:00:00.000Z");

    const juarez = localCivilPartsInChildTimeZone(
        "America/Ciudad_Juarez",
        instant
    );
    const buenosAires = localCivilPartsInChildTimeZone(
        "America/Argentina/Buenos_Aires",
        instant
    );

    expect(juarez).toEqual([2026, 11, 31, 0, 0]);
    expect(buenosAires).toEqual([2027, 0, 1, 0, 0]);
});

it.each([
    {
        from: "America/Argentina/Buenos_Aires",
        to: "America/Ciudad_Juarez",
        civil: { year: 2027, month: 0, day: 1 },
    },
    {
        from: "America/Ciudad_Juarez",
        to: "America/Argentina/Buenos_Aires",
        civil: { year: 2026, month: 11, day: 31 },
    },
    {
        from: "America/Argentina/Buenos_Aires",
        to: "America/Ciudad_Juarez",
        civil: { year: 0, month: 0, day: 1 },
    },
    {
        from: "America/Ciudad_Juarez",
        to: "America/Argentina/Buenos_Aires",
        civil: { year: -44, month: 2, day: 15 },
    },
])(
    "conserva consulta, origen y foco civil al cambiar la zona $from → $to ($civil.year)",
    ({ from, to, civil }) => {
        const previousTimeZone = process.env.TZ;
        try {
            process.env.TZ = from;
            const selected = civilDateFromParts(civil);
            const tracking = selectManualDate(
                createDateTrackingState(new Date(2027, 0, 1, 12)),
                selected
            );
            const origin = civilDateParts(civilDateFromParts(civil));
            const focus = civilDateParts(civilDateFromParts(civil));

            expect(tracking.query).toEqual(civil);
            process.env.TZ = to;

            expect(parts(civilDateFromParts(tracking.query))).toEqual([
                civil.year, civil.month, civil.day, 0, 0, 0, 0,
            ]);
            expect(parts(civilDateFromParts(origin))).toEqual([
                civil.year, civil.month, civil.day, 0, 0, 0, 0,
            ]);
            expect(parts(civilDateFromParts(focus))).toEqual([
                civil.year, civil.month, civil.day, 0, 0, 0, 0,
            ]);
            const todayAdvanced = updateLocalToday(
                tracking,
                new Date(2027, 0, 2, 12)
            );
            expect(todayAdvanced.query).toEqual(civil);
            expect(todayAdvanced.mode).toBe("manual");

            process.env.TZ = from;
            expect(parts(civilDateFromParts(tracking.query))).toEqual([
                civil.year, civil.month, civil.day, 0, 0, 0, 0,
            ]);
        } finally {
            if (previousTimeZone === undefined) delete process.env.TZ;
            else process.env.TZ = previousTimeZone;
        }
    }
);

it("no cambia el estado de Hoy si solo avanza la hora dentro del mismo día", () => {
    inTimeZone("America/Ciudad_Juarez", () => {
        const current = createDateTrackingState(new Date(2027, 0, 1, 8));
        expect(updateLocalToday(current, new Date(2027, 0, 1, 23, 59))).toBe(
            current
        );
    });
});
