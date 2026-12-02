import { describe, expect, it } from "vitest";
import { cutList, designBox, grossVolume, internalDimensions } from "./box";

describe("volume interno", () => {
  it("soma falante, duto e reforços ao volume líquido", () => {
    expect(grossVolume({ netVolume: 50, driverDisplacement: 2.4, portVolume: 3, bracingPercent: 5 })).toBeCloseTo(57.9, 6);
  });
});

describe("medidas internas", () => {
  it("cubo tem os três lados iguais", () => {
    const d = internalDimensions(27, "cubo")!;
    expect(d.width).toBeCloseTo(30, 6);
    expect(d.height).toBeCloseTo(30, 6);
    expect(d.depth).toBeCloseTo(30, 6);
  });

  it("proporção áurea mantém o volume", () => {
    const d = internalDimensions(50, "aurea")!;
    expect(d.width * d.height * d.depth).toBeCloseTo(50000, 3);
    expect(d.height / d.width).toBeCloseTo(1.618, 3);
  });

  it("formato livre calcula a altura a partir de largura e profundidade", () => {
    const d = internalDimensions(50, "livre", 40, 42)!;
    expect(d.height).toBeCloseTo(50000 / (40 * 42), 6);
  });
});

describe("lista de cortes", () => {
  it("segue a montagem tampo/fundo por fora e frente/traseira por dentro", () => {
    // caixa do sub Pioneer: interno 40,0 × 38,0 × 42,0 com MDF de 18 mm
    const pieces = cutList({ width: 40, height: 38, depth: 42 }, 18);
    const byName = Object.fromEntries(pieces.map((p) => [p.name, p]));
    expect(byName["Tampo e fundo"].a).toBeCloseTo(43.6, 6);
    expect(byName["Tampo e fundo"].b).toBeCloseTo(45.6, 6);
    expect(byName["Laterais"].a).toBeCloseTo(38, 6);
    expect(byName["Laterais"].b).toBeCloseTo(45.6, 6);
    expect(byName["Traseira"].a).toBeCloseTo(40, 6);
    expect(byName["Traseira"].b).toBeCloseTo(38, 6);
  });

  it("medidas externas somam duas espessuras de MDF", () => {
    const box = designBox({
      netVolume: 50,
      driverDisplacement: 0,
      portVolume: 0,
      bracingPercent: 0,
      thicknessMm: 18,
      shape: "cubo",
    })!;
    expect(box.external.width - box.internal.width).toBeCloseTo(3.6, 6);
    expect(box.area).toBeGreaterThan(0);
  });
});
