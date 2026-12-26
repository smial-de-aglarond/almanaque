import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { it, expect } from "@jest/globals";
import { CalendarIcon } from "../CalendarPresentation";
import { systems } from "../calendar";

const expectedDesigns = [
    ["shire", 'cx="16" cy="19" r="7"'],
    ["rivendell", "M2.5 23"],
    ["stewards", "M8 29V4.5"],
    ["new", 'cx="13.2" cy="3.8"'],
    ["kings", "M9 23C9 17 12 9 16 4"],
] as const;

it.each(expectedDesigns)("renderiza el icono nuevo de %s", (system, marker) => {
    const markup = renderToStaticMarkup(<CalendarIcon system={system} />);

    expect(markup).toContain(`data-calendar-system="${system}"`);
    expect(markup).toContain('aria-hidden="true"');
    expect(markup).toContain(marker);
});

it("mantiene los cinco cómputos sin los glifos heredados", () => {
    expect(systems.map(({ id }) => id)).toEqual([
        "shire",
        "rivendell",
        "stewards",
        "new",
        "kings",
    ]);
    expect(systems.every((system) => !("symbol" in system))).toBe(true);
});
