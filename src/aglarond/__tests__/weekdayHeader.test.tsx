import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "@jest/globals";
import { WeekdayHeaderCell } from "../CalendarPresentation";

it("abrevia Hevensday visualmente y conserva el nombre completo accesible", () => {
    const markup = renderToStaticMarkup(
        <table>
            <thead>
                <tr>
                    <WeekdayHeaderCell name="Hevensday" />
                </tr>
            </thead>
        </table>
    );

    expect(markup).toContain('aria-label="Hevensday"');
    expect(markup).toContain('title="Hevensday"');
    expect(markup).toContain(
        'class="weekday-header-full" aria-hidden="true">Hevensday'
    );
    expect(markup).toContain(
        'class="weekday-header-short" aria-hidden="true">Hev.'
    );
});

it("distingue abreviaturas hobbit parecidas y reduce nombres gondorianos largos sin perder el nombre accesible", () => {
    const markup = renderToStaticMarkup(
        <table><thead><tr>
            <WeekdayHeaderCell name="Dister" />
            <WeekdayHeaderCell name="Disol" />
            <WeekdayHeaderCell name="Día de los Valar o Poderes" />
        </tr></thead></table>
    );
    expect(markup).toContain('aria-label="Dister"');
    expect(markup).toContain('aria-label="Disol"');
    expect(markup).toContain('aria-label="Día de los Valar o Poderes"');
    expect(markup).toContain('aria-hidden="true">Dist.</span>');
    expect(markup).toContain('aria-hidden="true">Diso.</span>');
    expect(markup).toContain('aria-hidden="true">Val.</span>');
});
