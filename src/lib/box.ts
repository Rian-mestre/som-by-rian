/**
 * Medidas da caixa e lista de cortes do MDF.
 *
 * Montagem considerada (a mesma dos blueprints "by Rian"):
 * tampo e fundo cobrem tudo; as laterais ficam entre eles; frente e traseira
 * entram por dentro das laterais. Medidas em cm.
 */

export type BoxShape = "aurea" | "cubo" | "livre";

export interface BoxInput {
  /** Volume líquido desejado (L) */
  netVolume: number;
  /** Volume ocupado pelo falante dentro da caixa (L) */
  driverDisplacement: number;
  /** Volume ocupado pelo duto (L) */
  portVolume: number;
  /** Reserva para reforços internos, em % do volume líquido */
  bracingPercent: number;
  /** Espessura do MDF (mm) */
  thicknessMm: number;
  shape: BoxShape;
  /** Para o formato livre: largura e profundidade internas (cm) */
  width?: number;
  depth?: number;
}

export interface Dimensions {
  width: number;
  height: number;
  depth: number;
}

export interface CutPiece {
  name: string;
  quantity: number;
  /** Medidas da peça (cm) */
  a: number;
  b: number;
  note: string;
}

export interface BoxResult {
  /** Volume interno bruto (L) */
  grossVolume: number;
  internal: Dimensions;
  external: Dimensions;
  pieces: CutPiece[];
  /** Área total de MDF por caixa (m²) */
  area: number;
}

/** Proporção áurea: altura 1,618 : largura 1 : profundidade 0,618. */
const GOLDEN = 1.618;

export function grossVolume(input: Pick<BoxInput, "netVolume" | "driverDisplacement" | "portVolume" | "bracingPercent">): number {
  const { netVolume, driverDisplacement, portVolume, bracingPercent } = input;
  return netVolume + driverDisplacement + portVolume + (netVolume * bracingPercent) / 100;
}

export function internalDimensions(volumeLiters: number, shape: BoxShape, width?: number, depth?: number): Dimensions | null {
  if (!(volumeLiters > 0)) return null;
  const v = volumeLiters * 1000; // cm³
  if (shape === "cubo") {
    const side = Math.cbrt(v);
    return { width: side, height: side, depth: side };
  }
  if (shape === "aurea") {
    const w = Math.cbrt(v); // altura × largura × profundidade = w · 1,618 · w · w / 1,618 = w³
    return { width: w, height: w * GOLDEN, depth: w / GOLDEN };
  }
  if (!(width && width > 0) || !(depth && depth > 0)) return null;
  return { width, depth, height: v / (width * depth) };
}

export function cutList(internal: Dimensions, thicknessMm: number): CutPiece[] {
  const t = thicknessMm / 10;
  const { width: w, height: h, depth: d } = internal;
  return [
    { name: "Tampo e fundo", quantity: 2, a: w + 2 * t, b: d + 2 * t, note: "cobrem a caixa inteira" },
    { name: "Laterais", quantity: 2, a: h, b: d + 2 * t, note: "entre o tampo e o fundo" },
    { name: "Frente", quantity: 1, a: w, b: h, note: "entre as laterais, com o furo do falante" },
    { name: "Traseira", quantity: 1, a: w, b: h, note: "entre as laterais, com o furo do borne" },
  ];
}

export function designBox(input: BoxInput): BoxResult | null {
  const gross = grossVolume(input);
  const internal = internalDimensions(gross, input.shape, input.width, input.depth);
  if (!internal || !(input.thicknessMm > 0)) return null;
  const t = input.thicknessMm / 10;
  const external = { width: internal.width + 2 * t, height: internal.height + 2 * t, depth: internal.depth + 2 * t };
  const pieces = cutList(internal, input.thicknessMm);
  const area = pieces.reduce((sum, p) => sum + (p.quantity * p.a * p.b) / 10000, 0);
  return { grossVolume: gross, internal, external, pieces, area };
}

/** Chapa de MDF padrão no Brasil: 2,75 × 1,85 m. */
export const MDF_SHEET_AREA = 2.75 * 1.85;
