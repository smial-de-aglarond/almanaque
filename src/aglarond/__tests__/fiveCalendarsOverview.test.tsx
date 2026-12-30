/** @jest-environment jsdom */
import React from "react";
import { act } from "react-dom/test-utils";
import { createRoot, Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, jest } from "@jest/globals";
import { fullYearDate } from "../../Utils";
import { FiveCalendarsOverview } from "../FiveCalendarsOverview";

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
});

afterEach(() => {
    act(() => root.unmount());
    host.remove();
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: false });
});

it("muestra los cinco cómputos y permite abrir uno en el detalle", () => {
    const onOpenDate = jest.fn();
    const date = fullYearDate(2026, 2, 18);
    act(() => root.render(<FiveCalendarsOverview date={date} onOpenDate={onOpenDate} />));

    const cards = host.querySelectorAll<HTMLButtonElement>(".five-calendar-summary-card");
    expect(cards).toHaveLength(5);
    expect(host.querySelector(".five-calendars-query")?.textContent).toContain("18 de marzo de 2026");

    act(() => cards[2].click());
    expect(host.querySelectorAll(".five-calendars-panels .calendar-paper")).toHaveLength(2);
    const open = host.querySelector<HTMLButtonElement>(".five-calendars-actions .text-button");
    act(() => open?.click());
    expect(onOpenDate).toHaveBeenCalledWith(date, "stewards", expect.any(Object), "appendixD");
});

it("mantiene fija la fecha consultada al navegar períodos en ambos paneles", () => {
    act(() => root.render(<FiveCalendarsOverview date={fullYearDate(2026, 11, 25)} initialCompare />));
    const query = host.querySelector(".five-calendars-query")?.textContent;
    const nextPeriod = Array.from(host.querySelectorAll<HTMLButtonElement>(".five-calendars-panels .arrow-button"))
        .find((button) => button.getAttribute("aria-label")?.startsWith("Período siguiente del "));
    expect(nextPeriod).toBeDefined();
    act(() => nextPeriod?.click());
    expect(host.querySelector(".five-calendars-query")?.textContent).toBe(query);
    expect(host.querySelectorAll(".five-calendar-summary-card")).toHaveLength(5);
});
