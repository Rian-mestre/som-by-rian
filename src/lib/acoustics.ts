/**
 * Cálculos de caixa acústica a partir dos parâmetros Thiele-Small do falante.
 *
 * Unidades: frequências em Hz, volumes em litros, medidas de duto em cm.
 * As curvas de resposta são normalizadas: 0 dB é a região plana acima da
 * frequência de corte (não incluem sensibilidade, potência nem ganho da sala).
 */

/** Velocidade do som (m/s) a ~22 °C. */
export const SPEED_OF_SOUND = 344;

export interface Driver {
  /** Frequência de ressonância (Hz) */
  fs: number;
  /** Fator Q total */
  qts: number;
  /** Volume equivalente (litros) */
  vas: number;
  /** Fator Q elétrico (opcional, usado no EBP) */
  qes?: number;
}

export type BoxKind = "selada" | "dutada";

export interface SealedResult {
  /** Volume líquido (L) */
  vb: number;
  /** Frequência de ressonância na caixa (Hz) */
  fc: number;
  /** Frequência de −3 dB (Hz) */
  f3: number;
  qtc: number;
}

export interface VentedResult {
  /** Volume líquido (L) */
  vb: number;
  /** Sintonia do duto (Hz) */
  fb: number;
  /** Frequência de −3 dB (Hz) */
  f3: number;
}

const isPositive = (n: number | undefined): n is number => typeof n === "number" && Number.isFinite(n) && n > 0;

export function isValidDriver(d: Driver): boolean {
  return isPositive(d.fs) && isPositive(d.qts) && isPositive(d.vas);
}

/** Efficiency Bandwidth Product: Fs / Qes. */
export function ebp(driver: Driver): number | null {
  return isPositive(driver.qes) ? driver.fs / driver.qes : null;
}

/**
 * Sugestão pelo EBP: abaixo de ~50 o falante vai melhor em caixa selada,
 * acima de ~90 em caixa dutada; no meio, as duas funcionam.
 */
export function suggestedBox(driver: Driver): BoxKind | "ambas" | null {
  const value = ebp(driver);
  if (value === null) return null;
  if (value < 50) return "selada";
  if (value > 90) return "dutada";
  return "ambas";
}

/* ------------------------------------------------------------------ */
/* Caixa selada                                                        */
/* ------------------------------------------------------------------ */

/** Volume que leva o falante ao Qtc desejado. Retorna null se Qtc <= Qts. */
export function sealedBox(driver: Driver, qtc: number): SealedResult | null {
  if (!isValidDriver(driver) || !isPositive(qtc) || qtc <= driver.qts) return null;
  const alpha = (qtc / driver.qts) ** 2 - 1;
  const vb = driver.vas / alpha;
  const fc = (driver.fs * qtc) / driver.qts;
  return { vb, fc, f3: sealedF3(fc, qtc), qtc };
}

/** Caixa selada com volume livre: calcula Qtc, Fc e F3 para um Vb qualquer. */
export function sealedFromVolume(driver: Driver, vb: number): SealedResult | null {
  if (!isValidDriver(driver) || !isPositive(vb)) return null;
  const alpha = driver.vas / vb;
  const ratio = Math.sqrt(alpha + 1);
  const qtc = driver.qts * ratio;
  const fc = driver.fs * ratio;
  return { vb, fc, f3: sealedF3(fc, qtc), qtc };
}

/** Frequência de −3 dB de um passa-altas de 2ª ordem com corte fc e fator Q. */
export function sealedF3(fc: number, qtc: number): number {
  const k = 1 / qtc ** 2 - 2;
  return fc * Math.sqrt((k + Math.sqrt(k * k + 4)) / 2);
}

/** Resposta (dB) da caixa selada na frequência f. */
export function sealedResponseDb(f: number, fc: number, qtc: number): number {
  const x = f / fc;
  const magnitude = (x * x) / Math.sqrt((1 - x * x) ** 2 + (x / qtc) ** 2);
  return 20 * Math.log10(magnitude);
}

/* ------------------------------------------------------------------ */
/* Caixa dutada (bass reflex)                                          */
/* ------------------------------------------------------------------ */

/**
 * Alinhamento sugerido pelas aproximações de D. B. Keele, usadas pela maioria
 * das calculadoras: Vb = 15·Vas·Qts^2,87, Fb = 0,42·Fs·Qts^−0,9 e
 * F3 = 0,26·Fs·Qts^−1,4. Funcionam melhor para Qts entre ~0,2 e ~0,5.
 */
export function ventedAlignment(driver: Driver): VentedResult | null {
  if (!isValidDriver(driver)) return null;
  return {
    vb: 15 * driver.vas * driver.qts ** 2.87,
    fb: 0.42 * driver.fs * driver.qts ** -0.9,
    f3: 0.26 * driver.fs * driver.qts ** -1.4,
  };
}

/**
 * Resposta (dB) da caixa dutada (modelo de Thiele/Small, 4ª ordem).
 * `ql` é o fator de perdas por vazamento da caixa; 7 é o valor típico.
 */
export function ventedResponseDb(f: number, driver: Driver, vb: number, fb: number, ql = 7): number {
  const { fs, qts: qt } = driver;
  const h = fb / fs;
  const alpha = driver.vas / vb;
  const sqrtH = Math.sqrt(h);

  const a1 = (ql + h * qt) / (sqrtH * ql * qt);
  const a2 = (h + (alpha + 1 + h * h) * ql * qt) / (h * ql * qt);
  const a3 = (h * ql + qt) / (sqrtH * ql * qt);

  const x = f / Math.sqrt(fs * fb);
  const real = x ** 4 - a2 * x ** 2 + 1;
  const imag = a3 * x - a1 * x ** 3;
  return 20 * Math.log10(x ** 4 / Math.hypot(real, imag));
}

/**
 * Encontra a frequência de −3 dB varrendo a curva de cima para baixo.
 * Funciona para qualquer resposta passa-altas, com ou sem pico.
 */
export function findF3(response: (f: number) => number, fMin = 5, fMax = 500): number | null {
  const steps = 2000;
  const ratio = (fMax / fMin) ** (1 / steps);
  let previousF = fMax;
  let previousDb = response(fMax);
  for (let i = 1; i <= steps; i++) {
    const f = fMax / ratio ** i;
    const db = response(f);
    if (db <= -3 && previousDb > -3) {
      // interpola em escala logarítmica entre os dois pontos
      const t = (-3 - previousDb) / (db - previousDb);
      return Math.exp(Math.log(previousF) + t * (Math.log(f) - Math.log(previousF)));
    }
    previousF = f;
    previousDb = db;
  }
  return null;
}

/** Ponto mais alto da curva (dB) entre fMin e fMax: indica pico de grave. */
export function peakDb(response: (f: number) => number, fMin = 10, fMax = 300): number {
  let max = -Infinity;
  const steps = 400;
  const ratio = (fMax / fMin) ** (1 / steps);
  for (let i = 0; i <= steps; i++) max = Math.max(max, response(fMin * ratio ** i));
  return max;
}

/* ------------------------------------------------------------------ */
/* Duto                                                                */
/* ------------------------------------------------------------------ */

export type PortShape = "redondo" | "fenda";

export interface PortInput {
  /** Volume líquido da caixa (L) */
  vb: number;
  /** Sintonia desejada (Hz) */
  fb: number;
  shape: PortShape;
  /** Diâmetro interno do duto redondo (cm) */
  diameter?: number;
  /** Largura e altura da fenda (cm) */
  slotWidth?: number;
  slotHeight?: number;
  /** Quantidade de dutos */
  count: number;
}

export interface PortResult {
  /** Comprimento físico de cada duto (cm) */
  length: number;
  /** Área de cada duto (cm²) */
  area: number;
  /** Diâmetro equivalente de cada duto (cm) */
  equivalentDiameter: number;
  /** Volume ocupado pelos dutos dentro da caixa (L), considerando paredes de MDF desprezíveis */
  volume: number;
}

/**
 * Comprimento do duto pela fórmula de Helmholtz:
 * Lef = c² · S / (4π² · Fb² · Vb), menos a correção de ponta (0,732 × diâmetro
 * equivalente, para duto com uma ponta na frente da caixa e outra livre por dentro).
 * Para fendas, a correção é uma aproximação.
 */
export function portLength(input: PortInput): PortResult | null {
  const { vb, fb, count } = input;
  if (!isPositive(vb) || !isPositive(fb) || !isPositive(count)) return null;

  let area: number;
  if (input.shape === "redondo") {
    if (!isPositive(input.diameter)) return null;
    area = (Math.PI * input.diameter ** 2) / 4;
  } else {
    if (!isPositive(input.slotWidth) || !isPositive(input.slotHeight)) return null;
    area = input.slotWidth * input.slotHeight;
  }

  const c = SPEED_OF_SOUND * 100; // cm/s
  const vbCm3 = vb * 1000;
  const effective = (c * c * area * count) / (4 * Math.PI ** 2 * fb ** 2 * vbCm3);
  const equivalentDiameter = 2 * Math.sqrt(area / Math.PI);
  const length = effective - 0.732 * equivalentDiameter;
  const volume = (area * Math.max(length, 0) * count) / 1000;
  return { length, area, equivalentDiameter, volume };
}

/* ------------------------------------------------------------------ */
/* Curvas para o gráfico                                               */
/* ------------------------------------------------------------------ */

export interface CurvePoint {
  f: number;
  db: number;
}

/** Frequências em escala logarítmica para desenhar as curvas. */
export function logFrequencies(fMin: number, fMax: number, points = 160): number[] {
  const ratio = (fMax / fMin) ** (1 / (points - 1));
  return Array.from({ length: points }, (_, i) => fMin * ratio ** i);
}

export function curve(response: (f: number) => number, fMin = 10, fMax = 300, points = 160): CurvePoint[] {
  return logFrequencies(fMin, fMax, points).map((f) => ({ f, db: response(f) }));
}
