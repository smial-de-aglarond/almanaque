import { it, expect } from "@jest/globals";
import { afteryuleDate, anchorData } from "../anchorArithmetic";

it("el ejercicio muestra los dos anclajes y el desplazamiento civil", () => {
    expect(anchorData(23, 9).selected).toBe("1 ene");
    expect(afteryuleDate(23, 9).toISOString().slice(0, 10)).toBe("2026-01-01");
    expect(anchorData(25, 9).selected).toBe("3 ene");
    expect(anchorData(23, 1).selected).toBe("24 dic");
    expect(anchorData(23, 30).selected).toBe("22 ene");
    expect(anchorData(20, 1).selected).toBe("21 dic");
    expect(anchorData(27, 30).selected).toBe("26 ene");
    expect(anchorData(23, 9).difference).toBe(0);
    expect(anchorData(20, 9).difference).toBe(-3);
    for (let anchor = 20; anchor <= 27; anchor++) for (let day = 1; day <= 30; day++) {
        expect((afteryuleDate(anchor, day).getTime() - afteryuleDate(23, day).getTime()) / 86400000).toBe(anchor - 23);
    }
    expect(() => afteryuleDate(25, 0)).toThrow(RangeError);
    expect(() => afteryuleDate(28, 1)).toThrow(RangeError);
});
