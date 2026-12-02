/**
 * Junta os cálculos acústicos e de marcenaria num resultado só, a partir de
 * tudo o que a pessoa preenche na calculadora. Funções puras: a tela só desenha.
 */
import {
  type BoxKind,
  type Driver,
  type PortResult,
  type PortShape,
  ebp,
  findF3,
  isValidDriver,
  peakDb,
  portLength,
  sealedBox,
  sealedFromVolume,
  sealedResponseDb,
  suggestedBox,
  ventedAlignment,
  ventedResponseDb,
} from "./acoustics";
import { type BoxResult, type BoxShape, type CutPiece, MDF_SHEET_AREA, designBox } from "./box";

export type SealedMode = "qtc" | "volume";
export type VentedMode = "sugerido" | "livre";

export interface DriverSize {
  id: string;
  label: string;
  /** Volume que o falante ocupa dentro da caixa (L), valor típico */
  displacement: number;
  /** Diâmetro do furo no MDF (cm), valor típico */
  cutout: number;
  /** Diâmetro externo da carcaça (cm), valor típico */
  frame: number;
}

/** Valores típicos por tamanho. Cada modelo muda um pouco: confira no manual do falante. */
export const DRIVER_SIZES: DriverSize[] = [
  { id: "6.5", label: "6,5\"", displacement: 0.3, cutout: 14.2, frame: 17 },
  { id: "8", label: "8\"", displacement: 0.6, cutout: 18.5, frame: 21 },
  { id: "10", label: "10\"", displacement: 1.2, cutout: 23, frame: 26 },
  { id: "12", label: "12\"", displacement: 2.2, cutout: 28, frame: 31 },
  { id: "15", label: "15\"", displacement: 3.5, cutout: 35, frame: 39 },
];

export interface PortSettings {
  shape: PortShape;
  diameter: number;
  slotWidth: number;
  slotHeight: number;
  count: number;
}

export interface DesignInput {
  driver: Driver;
  driverSize: string;
  kind: BoxKind;
  sealedMode: SealedMode;
  qtc: number;
  sealedVolume: number;
  ventedMode: VentedMode;
  ventedVolume: number;
  tuning: number;
  port: PortSettings;
  displacement: number;
  thicknessMm: number;
  shape: BoxShape;
  /** Medidas externas (cm) usadas no formato livre */
  externalWidth: number;
  externalDepth: number;
  bracingPercent: number;
  quantity: number;
}

/** Falante de exemplo: valores ilustrativos de um sub de 12", não de um modelo específico. */
export const EXAMPLE_INPUT: DesignInput = {
  driver: { fs: 30, qts: 0.4, vas: 60, qes: 0.45 },
  driverSize: "12",
  kind: "dutada",
  sealedMode: "qtc",
  qtc: 0.707,
  sealedVolume: 30,
  ventedMode: "sugerido",
  ventedVolume: 60,
  tuning: 30,
  port: { shape: "redondo", diameter: 10, slotWidth: 30, slotHeight: 4, count: 1 },
  displacement: 2.2,
  thicknessMm: 18,
  shape: "aurea",
  externalWidth: 45,
  externalDepth: 40,
  bracingPercent: 5,
  quantity: 1,
};

export type Response = (f: number) => number;

export interface BoxResponse {
  kind: BoxKind;
  /** Volume líquido (L) */
  vb: number;
  f3: number | null;
  /** Caixa selada */
  qtc?: number;
  fc?: number;
  /** Caixa dutada */
  fb?: number;
  response: Response;
}

export interface Note {
  tone: "atencao" | "dica";
  text: string;
}

export interface DesignResult {
  ebp: number | null;
  suggestion: BoxKind | "ambas" | null;
  main: BoxResponse | null;
  /** O outro tipo de caixa, para comparar no gráfico */
  comparison: BoxResponse | null;
  peak: number | null;
  port: PortResult | null;
  box: BoxResult | null;
  /** Peças já multiplicadas pela quantidade de caixas */
  pieces: CutPiece[];
  /** Área total de MDF de todas as caixas (m²), sem perdas */
  totalArea: number;
  /** Fração de chapa 2,75 × 1,85 m */
  sheets: number;
  notes: Note[];
}

const BUTTERWORTH = 0.707;

const number = (value: number, digits = 1) =>
  value.toLocaleString("pt-BR", { minimumFractionDigits: digits, maximumFractionDigits: digits });

function sealed(vb: number, qtc: number, fc: number, f3: number): BoxResponse {
  return { kind: "selada", vb, qtc, fc, f3, response: (f) => sealedResponseDb(f, fc, qtc) };
}

function vented(driver: Driver, vb: number, fb: number): BoxResponse {
  const response: Response = (f) => ventedResponseDb(f, driver, vb, fb);
  return { kind: "dutada", vb, fb, f3: findF3(response), response };
}

function mainResponse(input: DesignInput, notes: Note[]): BoxResponse | null {
  const { driver } = input;
  if (input.kind === "selada") {
    if (input.sealedMode === "qtc") {
      const result = sealedBox(driver, input.qtc);
      if (!result) {
        notes.push({
          tone: "atencao",
          text: `O Qtc precisa ser maior que o Qts do falante (${number(driver.qts, 2)}). Escolha um Qtc acima disso.`,
        });
        return null;
      }
      return sealed(result.vb, result.qtc, result.fc, result.f3);
    }
    const result = sealedFromVolume(driver, input.sealedVolume);
    if (!result) {
      notes.push({ tone: "atencao", text: "Informe um volume maior que zero." });
      return null;
    }
    return sealed(result.vb, result.qtc, result.fc, result.f3);
  }

  const alignment = ventedAlignment(driver);
  if (!alignment) return null;
  const vb = input.ventedMode === "sugerido" ? alignment.vb : input.ventedVolume;
  const fb = input.ventedMode === "sugerido" ? alignment.fb : input.tuning;
  if (!(vb > 0) || !(fb > 0)) {
    notes.push({ tone: "atencao", text: "Informe volume e sintonia maiores que zero." });
    return null;
  }
  return vented(driver, vb, fb);
}

function comparisonResponse(input: DesignInput): BoxResponse | null {
  const { driver } = input;
  if (input.kind === "dutada") {
    const result = sealedBox(driver, BUTTERWORTH);
    return result ? sealed(result.vb, result.qtc, result.fc, result.f3) : null;
  }
  const alignment = ventedAlignment(driver);
  return alignment ? vented(driver, alignment.vb, alignment.fb) : null;
}

export function computeDesign(input: DesignInput): DesignResult {
  const { driver } = input;
  const notes: Note[] = [];
  const empty: DesignResult = {
    ebp: null,
    suggestion: null,
    main: null,
    comparison: null,
    peak: null,
    port: null,
    box: null,
    pieces: [],
    totalArea: 0,
    sheets: 0,
    notes,
  };

  if (!isValidDriver(driver)) {
    notes.push({ tone: "atencao", text: "Preencha Fs, Qts e Vas com valores maiores que zero para calcular." });
    return empty;
  }

  const ebpValue = ebp(driver);
  const suggestion = suggestedBox(driver);
  if (ebpValue !== null && suggestion === "selada" && input.kind === "dutada") {
    notes.push({
      tone: "dica",
      text: `O EBP deste falante é ${number(ebpValue, 0)}: ele costuma render melhor em caixa selada.`,
    });
  }
  if (ebpValue !== null && suggestion === "dutada" && input.kind === "selada") {
    notes.push({
      tone: "dica",
      text: `O EBP deste falante é ${number(ebpValue, 0)}: ele costuma render melhor em caixa dutada.`,
    });
  }
  if (input.kind === "dutada" && driver.qts > 0.5) {
    notes.push({
      tone: "atencao",
      text: "Com Qts acima de 0,5 a caixa dutada tende a ficar grande e com o grave embolado. Compare com a selada.",
    });
  }

  const main = mainResponse(input, notes);
  const comparison = comparisonResponse(input);
  if (!main) return { ...empty, ebp: ebpValue, suggestion, comparison };

  const peak = peakDb(main.response);
  if (peak > 1) {
    notes.push({
      tone: "atencao",
      text:
        `A curva tem um pico de +${number(peak)} dB, o que deixa o grave embolado. ` +
        (main.kind === "selada" ? "Aumente o volume para baixar o Qtc." : "Aumente o volume ou abaixe a sintonia."),
    });
  }

  let port: PortResult | null = null;
  if (main.kind === "dutada" && main.fb) {
    port = portLength({ vb: main.vb, fb: main.fb, ...input.port });
    if (!port) {
      notes.push({ tone: "atencao", text: "Preencha as medidas e a quantidade de dutos." });
    } else if (port.length <= 0) {
      notes.push({
        tone: "atencao",
        text: "Com essa área o duto ficaria com comprimento zero ou negativo. Diminua o diâmetro ou a altura da fenda.",
      });
    }
  }

  const t = input.thicknessMm / 10;
  const box = designBox({
    netVolume: main.vb,
    driverDisplacement: input.displacement,
    portVolume: port && port.length > 0 ? port.volume : 0,
    bracingPercent: input.bracingPercent,
    thicknessMm: input.thicknessMm,
    shape: input.shape,
    width: input.externalWidth - 2 * t,
    depth: input.externalDepth - 2 * t,
  });

  if (!box && input.shape === "livre") {
    notes.push({
      tone: "atencao",
      text: "No formato livre, largura e profundidade externas precisam ser maiores que duas espessuras de MDF.",
    });
  }

  if (box) {
    const size = DRIVER_SIZES.find((s) => s.id === input.driverSize);
    if (size && box.external.width < size.frame) {
      notes.push({
        tone: "atencao",
        text: `A frente tem ${number(box.external.width)} cm de largura e um falante de ${size.label} precisa de uns ${number(size.frame, 0)} cm. Use o formato livre para ganhar largura.`,
      });
    }
    if (size && box.external.height < size.frame) {
      notes.push({
        tone: "atencao",
        text: `A caixa tem ${number(box.external.height)} cm de altura e um falante de ${size.label} precisa de uns ${number(size.frame, 0)} cm.`,
      });
    }
    if (port && port.length > 0 && port.length > box.internal.depth - port.equivalentDiameter) {
      notes.push({
        tone: "dica",
        text:
          `O duto (${number(port.length)} cm) não cabe reto na profundidade interna (${number(box.internal.depth)} cm) ` +
          "deixando uma folga no fundo. Faça o duto em L, como no sub automotivo, ou dobrado junto à lateral.",
      });
    }
  }

  const quantity = Math.max(1, Math.round(input.quantity || 1));
  const pieces = box ? box.pieces.map((p) => ({ ...p, quantity: p.quantity * quantity })) : [];
  const totalArea = box ? box.area * quantity : 0;

  return {
    ebp: ebpValue,
    suggestion,
    main,
    comparison,
    peak,
    port,
    box,
    pieces,
    totalArea,
    sheets: totalArea / MDF_SHEET_AREA,
    notes,
  };
}
