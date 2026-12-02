import { describe, expect, it } from "vitest";
import { EXAMPLE_INPUT, computeDesign, type DesignInput } from "./design";

const input = (changes: Partial<DesignInput> = {}): DesignInput => ({ ...EXAMPLE_INPUT, ...changes });

describe("computeDesign", () => {
  it("usa o alinhamento sugerido na caixa dutada de exemplo", () => {
    const result = computeDesign(input());
    expect(result.main?.kind).toBe("dutada");
    // Keele: Vb = 15 · 60 · 0,4^2,87 e Fb = 0,42 · 30 · 0,4^−0,9
    expect(result.main?.vb).toBeCloseTo(64.9, 1);
    expect(result.main?.fb).toBeCloseTo(28.7, 1);
    expect(result.main?.f3).toBeGreaterThan(24);
    expect(result.main?.f3).toBeLessThan(34);
    expect(result.port?.length).toBeGreaterThan(30);
  });

  it("compara a dutada com a selada Butterworth", () => {
    const result = computeDesign(input());
    expect(result.comparison?.kind).toBe("selada");
    expect(result.comparison?.qtc).toBeCloseTo(0.707, 3);
    expect(result.comparison?.vb).toBeCloseTo(28.25, 1);
  });

  it("compara a selada com a dutada sugerida", () => {
    const result = computeDesign(input({ kind: "selada" }));
    expect(result.main?.kind).toBe("selada");
    expect(result.main?.f3).toBeCloseTo(result.main?.fc ?? 0, 1);
    expect(result.comparison?.kind).toBe("dutada");
    expect(result.port).toBeNull();
  });

  it("avisa quando o Qtc pedido é menor que o Qts", () => {
    const result = computeDesign(input({ kind: "selada", qtc: 0.35 }));
    expect(result.main).toBeNull();
    expect(result.notes.some((n) => n.text.includes("Qtc precisa ser maior"))).toBe(true);
  });

  it("avisa sobre pico quando o Qtc é alto", () => {
    const result = computeDesign(input({ kind: "selada", qtc: 1.2 }));
    expect(result.peak).toBeGreaterThan(1);
    expect(result.notes.some((n) => n.text.includes("pico"))).toBe(true);
  });

  it("inclui o volume do duto, do falante e dos reforços no volume bruto", () => {
    const result = computeDesign(input());
    const { main, port, box } = result;
    expect(main && port && box).toBeTruthy();
    const expected = main!.vb + 2.2 + port!.volume + main!.vb * 0.05;
    expect(box!.grossVolume).toBeCloseTo(expected, 6);
  });

  it("converte as medidas externas do formato livre em internas", () => {
    const result = computeDesign(input({ shape: "livre", externalWidth: 45, externalDepth: 40, thicknessMm: 18 }));
    expect(result.box?.external.width).toBeCloseTo(45, 6);
    expect(result.box?.external.depth).toBeCloseTo(40, 6);
    expect(result.box?.internal.width).toBeCloseTo(41.4, 6);
  });

  it("multiplica peças e área pela quantidade de caixas", () => {
    const one = computeDesign(input());
    const two = computeDesign(input({ quantity: 2 }));
    expect(two.pieces[0].quantity).toBe(one.pieces[0].quantity * 2);
    expect(two.totalArea).toBeCloseTo(one.totalArea * 2, 6);
    expect(two.sheets).toBeCloseTo(two.totalArea / (2.75 * 1.85), 6);
  });

  it("sugere duto em L quando ele não cabe reto", () => {
    const result = computeDesign(input());
    expect(result.notes.some((n) => n.text.includes("duto em L"))).toBe(true);
  });

  it("não calcula sem os parâmetros do falante", () => {
    const result = computeDesign(input({ driver: { fs: 0, qts: 0.4, vas: 60 } }));
    expect(result.main).toBeNull();
    expect(result.notes[0].text).toContain("Fs, Qts e Vas");
  });
});
