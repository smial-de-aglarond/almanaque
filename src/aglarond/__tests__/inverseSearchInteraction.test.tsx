/** @jest-environment jsdom */
import React from "react";
import { act, Simulate } from "react-dom/test-utils";
import { createRoot, Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it } from "@jest/globals";
import { fullYearDate } from "../../Utils";
import { defaults, Names, Options, setShireScheme, System } from "../calendar";
import { InverseSearch } from "../InverseSearch";
import { Workshop } from "../legacy";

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

const edit = (target: HTMLInputElement | HTMLSelectElement, value: string) => {
    act(() => {
        const prototype = target instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
        Object.getOwnPropertyDescriptor(prototype, "value")?.set?.call(target, value);
        target.dispatchEvent(new Event(target instanceof HTMLSelectElement ? "change" : "input", { bubbles: true }));
    });
};

const changeRadio = (target: HTMLInputElement) => act(() => target.click());

const search = () => {
    const form = host.querySelector(".inverse-search-form");
    if (!form) throw new Error("No se encontró el formulario de búsqueda inversa");
    act(() => Simulate.submit(form));
};

const options: Options = setShireScheme(defaults(), 1);
const consultedDate = fullYearDate(2026, 2, 18);

it("inicializa la fecha interna desde la fecha consultada y abre el resultado con modelo y nomenclatura", () => {
    const opened: { date: Date; system: System; options?: Options; names?: Names }[] = [];
    const onOpenInCalendars = (date: Date, system: System, usedOptions?: Options, names?: Names) => opened.push({ date, system, options: usedOptions, names });
    act(() => root.render(
        <InverseSearch
            initialDate={consultedDate}
            options={options}
            names="appendixD"
            onOpenInCalendars={onOpenInCalendars}
        />
    ));

    const inputs = host.querySelectorAll<HTMLInputElement>('input[type="number"]');
    expect(inputs[0].value).toBe("2026");
    expect(inputs[1].value).toBe("25");
    expect(host.querySelectorAll<HTMLSelectElement>("select")[1].value).toBe("2");

    search();
    expect(host.querySelector(".inverse-result-card")?.textContent).toContain("18 de marzo de 2026");
    const openButton = host.querySelector<HTMLButtonElement>(".inverse-result-card button");
    expect(openButton).not.toBeNull();
    act(() => Simulate.click(openButton!));

    expect(opened).toHaveLength(1);
    expect([opened[0]!.date.getFullYear(), opened[0]!.date.getMonth(), opened[0]!.date.getDate()]).toEqual([2026, 2, 18]);
    expect(opened[0]!.system).toBe("shire");
    expect(opened[0]!.options).toBe(options);
    expect(opened[0]!.names).toBe("appendixD");
});

it("invalida resultados obsoletos al editar año, mes, día y festividad", () => {
    act(() => root.render(<InverseSearch initialDate={consultedDate} options={options} />));

    search();
    expect(host.querySelector(".inverse-results")).not.toBeNull();
    edit(host.querySelectorAll<HTMLInputElement>('input[type="number"]')[0], "2027");
    expect(host.querySelector(".inverse-results")).toBeNull();

    search();
    expect(host.querySelector(".inverse-results")).not.toBeNull();
    edit(host.querySelectorAll<HTMLSelectElement>("select")[1], "3");
    expect(host.querySelector(".inverse-results")).toBeNull();

    search();
    expect(host.querySelector(".inverse-results")).not.toBeNull();
    edit(host.querySelectorAll<HTMLInputElement>('input[type="number"]')[1], "24");
    expect(host.querySelector(".inverse-results")).toBeNull();

    const kind = host.querySelectorAll<HTMLInputElement>('.inverse-date-kind input[type="radio"]')[1];
    expect(kind).not.toBeNull();
    changeRadio(kind!);
    search();
    expect(host.querySelector(".inverse-results")).not.toBeNull();
    const festival = host.querySelectorAll<HTMLSelectElement>("select")[1];
    edit(festival, "2 Yule");
    expect(host.querySelector(".inverse-results")).toBeNull();
});

it("mantiene una festividad válida y el año interno correspondiente al cambiar de cómputo", () => {
    act(() => root.render(<InverseSearch initialDate={consultedDate} options={options} />));
    const kind = host.querySelectorAll<HTMLInputElement>('.inverse-date-kind input[type="radio"]')[1];
    changeRadio(kind!);

    const compute = host.querySelector<HTMLSelectElement>(".inverse-search-form select");
    edit(compute!, "kings");
    expect(host.querySelector<HTMLInputElement>('input[type="number"]')?.value).toBe("2026");
    expect(host.querySelectorAll<HTMLSelectElement>("select")[1].value).toBe("Yestarë");
    expect(Array.from(host.querySelectorAll<HTMLSelectElement>("select")[1].options).map((item) => item.value)).toContain("Yestarë");

    edit(compute!, "rivendell");
    expect(host.querySelectorAll<HTMLSelectElement>("select")[1].value).toBe("Yestarë");
    expect(Array.from(host.querySelectorAll<HTMLSelectElement>("select")[1].options).map((item) => item.value)).toContain("Yestarë");
});

it("conecta Workshop con búsqueda inversa y reenvía la fecha y la configuración a Calendarios", async () => {
    const opened: { date: Date; system: System; options?: Options; names?: Names }[] = [];
    const onOpenDate = (date: Date, system: System, usedOptions?: Options, names?: Names) => opened.push({ date, system, options: usedOptions, names });
    await act(async () => {
        root.render(
            <Workshop
                embedded
                initialView="busqueda-inversa"
                route="taller/busqueda-inversa"
                initialDate={consultedDate}
                initialOptions={options}
                initialNames="appendixD"
                onOpenDate={onOpenDate}
            />
        );
        await new Promise((resolve) => setTimeout(resolve, 25));
    });

    expect(host.querySelector(".inverse-search")).not.toBeNull();
    search();
    const openButton = host.querySelector<HTMLButtonElement>(".inverse-result-card button");
    expect(openButton).not.toBeNull();
    act(() => Simulate.click(openButton!));

    expect(opened).toHaveLength(1);
    expect([opened[0]!.date.getFullYear(), opened[0]!.date.getMonth(), opened[0]!.date.getDate()]).toEqual([2026, 2, 18]);
    expect(opened[0]!.system).toBe("shire");
    expect(opened[0]!.options).toBe(options);
    expect(opened[0]!.names).toBe("appendixD");
});
