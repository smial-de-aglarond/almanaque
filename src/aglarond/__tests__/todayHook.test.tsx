/** @jest-environment jsdom */
import React from "react";
import { act } from "react-dom/test-utils";
import { createRoot, Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, jest } from "@jest/globals";
import { dateKey } from "../calendar";
import { civilDateFromParts, useLocalToday } from "../today";

function TodayProbe() {
    const { today } = useLocalToday();
    return <output data-testid="today">{dateKey(civilDateFromParts(today))}</output>;
}

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 11, 31, 23, 59, 50));
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
});

afterEach(() => {
    act(() => root.unmount());
    host.remove();
    jest.useRealTimers();
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: false });
});

it("actualiza Hoy al cruzar la medianoche sin un sondeo por segundo", () => {
    act(() => root.render(<TodayProbe />));
    expect(host.querySelector("output")?.textContent).toBe("2026-12-31");

    act(() => jest.advanceTimersByTime(10_050));
    expect(host.querySelector("output")?.textContent).toBe("2027-1-1");
});

it("vuelve a revisar Hoy al recuperar el foco después de una suspensión", () => {
    act(() => root.render(<TodayProbe />));
    jest.setSystemTime(new Date(2027, 0, 2, 9, 0, 0));

    act(() => window.dispatchEvent(new Event("focus")));
    expect(host.querySelector("output")?.textContent).toBe("2027-1-2");
});
