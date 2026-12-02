import { describe, expect, it } from "vitest";
import {
  ebp,
  findF3,
  peakDb,
  portLength,
  sealedBox,
  sealedFromVolume,
  sealedResponseDb,
  suggestedBox,
  ventedAlignment,
  ventedResponseDb,
} from "./acoustics";

const driver = { fs: 30, qts: 0.4, vas: 60, qes: 0.45 };

describe("caixa selada", () => {
  it("calcula o volume para Qtc 0,707 (Butterworth)", () => {
    const result = sealedBox(driver, 0.707)!;
    // alpha = (0,707 / 0,4)² − 1 = 2,124 → Vb = 60 / 2,124
    expect(result.vb).toBeCloseTo(28.25, 1);
    expect(result.fc).toBeCloseTo(53.0, 1);
    // no Butterworth o −3 dB cai exatamente em Fc
    expect(result.f3).toBeCloseTo(result.fc, 1);
  });

  it("recusa Qtc menor ou igual ao Qts", () => {
    expect(sealedBox(driver, 0.4)).toBeNull();
    expect(sealedBox(driver, 0.3)).toBeNull();
  });

  it("volume livre e alinhamento chegam no mesmo resultado", () => {
    const aligned = sealedBox(driver, 0.8)!;
    const fromVolume = sealedFromVolume(driver, aligned.vb)!;
    expect(fromVolume.qtc).toBeCloseTo(0.8, 6);
    expect(fromVolume.fc).toBeCloseTo(aligned.fc, 6);
  });

  it("resposta passa por −3 dB em Fc quando Qtc = 0,707", () => {
    expect(sealedResponseDb(50, 50, Math.SQRT1_2)).toBeCloseTo(-3.01, 2);
    expect(sealedResponseDb(500, 50, Math.SQRT1_2)).toBeCloseTo(0, 1);
  });

  it("F3 numérico bate com a fórmula fechada", () => {
    const result = sealedBox(driver, 1.0)!;
    const numeric = findF3((f) => sealedResponseDb(f, result.fc, result.qtc))!;
    expect(numeric).toBeCloseTo(result.f3, 1);
  });
});

describe("caixa dutada", () => {
  it("alinhamento B4 clássico: −3 dB na Fs com Qts 0,383 e Vb = Vas / 1,414", () => {
    const b4 = { fs: 40, qts: 0.383, vas: 50 };
    const vb = 50 / 1.414;
    // perdas desprezíveis (QL muito alto) para comparar com o alinhamento teórico
    expect(ventedResponseDb(40, b4, vb, 40, 1e9)).toBeCloseTo(-3.0, 1);
    expect(ventedResponseDb(400, b4, vb, 40, 1e9)).toBeCloseTo(0, 1);
  });

  it("aplica as aproximações de Keele", () => {
    const result = ventedAlignment(driver)!;
    expect(result.vb).toBeCloseTo(15 * 60 * 0.4 ** 2.87, 6);
    expect(result.fb).toBeCloseTo(0.42 * 30 * 0.4 ** -0.9, 6);
    expect(result.f3).toBeCloseTo(0.26 * 30 * 0.4 ** -1.4, 6);
  });

  it("abaixo da sintonia a resposta cai 24 dB por oitava", () => {
    const vb = 40;
    const fb = 30;
    const at8 = ventedResponseDb(8, driver, vb, fb, 1e9);
    const at4 = ventedResponseDb(4, driver, vb, fb, 1e9);
    expect(at8 - at4).toBeCloseTo(24, 0);
  });

  it("detecta pico quando a caixa é pequena demais para o falante", () => {
    const highQ = { fs: 35, qts: 0.65, vas: 35 };
    const peak = peakDb((f) => ventedResponseDb(f, highQ, 20, 45));
    expect(peak).toBeGreaterThan(1);
  });
});

describe("duto", () => {
  it("calcula o comprimento de um duto redondo", () => {
    // Lef = c² · S / (4π² · Fb² · Vb) com c = 34 400 cm/s; correção 0,732 × D
    const result = portLength({ vb: 50, fb: 35, shape: "redondo", diameter: 10, count: 1 })!;
    const area = (Math.PI * 100) / 4;
    const expected = (34400 ** 2 * area) / (4 * Math.PI ** 2 * 35 ** 2 * 50000) - 7.32;
    expect(result.length).toBeCloseTo(expected, 6);
    expect(result.length).toBeCloseTo(31.1, 1);
  });

  it("fenda equivale a um duto redondo de mesma área", () => {
    const slot = portLength({ vb: 53, fb: 34.5, shape: "fenda", slotWidth: 32, slotHeight: 2, count: 1 })!;
    expect(slot.area).toBe(64);
    // blueprint do sub 12" Hi-Fi 80: fenda 32 × 2 cm com 23 cm para ~34–35 Hz
    expect(slot.length).toBeGreaterThan(21);
    expect(slot.length).toBeLessThan(26);
  });

  it("dois dutos precisam ser mais compridos que um", () => {
    const one = portLength({ vb: 50, fb: 35, shape: "redondo", diameter: 7.5, count: 1 })!;
    const two = portLength({ vb: 50, fb: 35, shape: "redondo", diameter: 7.5, count: 2 })!;
    expect(two.length).toBeGreaterThan(one.length);
  });

  it("recusa entradas inválidas", () => {
    expect(portLength({ vb: 0, fb: 35, shape: "redondo", diameter: 10, count: 1 })).toBeNull();
    expect(portLength({ vb: 50, fb: 35, shape: "fenda", slotWidth: 0, slotHeight: 2, count: 1 })).toBeNull();
  });
});

describe("sugestão pelo EBP", () => {
  it("classifica pelo Fs / Qes", () => {
    expect(ebp(driver)).toBeCloseTo(66.7, 1);
    expect(suggestedBox(driver)).toBe("ambas");
    expect(suggestedBox({ ...driver, qes: 0.8 })).toBe("selada");
    expect(suggestedBox({ ...driver, qes: 0.3 })).toBe("dutada");
    expect(suggestedBox({ fs: 30, qts: 0.4, vas: 60 })).toBeNull();
  });
});
