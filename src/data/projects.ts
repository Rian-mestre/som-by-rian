import sheets from "./sheets.json";

export interface Sheet {
  id: string;
  /** Título completo, como "Rack 3.0 – Montagem 1/5: Mesinha cascata" */
  title: string;
  /** Título dentro do projeto, sem o nome dele: "Montagem 1/5: Mesinha cascata" */
  short: string;
  width: number;
  height: number;
}

export interface SheetGroup {
  name: string;
  sheets: Sheet[];
}

export interface Project {
  id: string;
  name: string;
  status: string;
  summary: string;
  description: string;
  cover: string;
  groups: SheetGroup[];
}

type SheetIndex = Record<string, { title: string; w: number; h: number }>;
const index = sheets as SheetIndex;

/** Títulos que ficaram em caixa alta ou sem o nome da peça nas folhas originais. */
const TITLES: Record<string, string> = {
  Cronograma: "Rack 1.0 – Cronograma da obra",
  MateriaisGerais: "Rack 1.0 – Materiais gerais do projeto",
  Main: "Sub 12\" – Blueprint técnico (em pé ou deitada)",
  Visual: "Sub 12\" – Visual final e acabamento",
  OpcaoB2: "Torre B.2 – Blueprint 3 vias (Gradiente 10\" + 6x9 Orion + tweeter domo)",
  OpcaoB2Divisor: "Torre B.2 – Divisor 3 vias 4 Ω",
  OpcaoB2Visual: "Torre B.2 – Visual da torre 3 vias 10\"",
  OpcaoHCunha: "Cunha Hafler – Blueprint",
  OpcaoHCunhaVisual: "Cunha Hafler – Visual",
  RackEletrica2: "Rack – Elétrica v1 2/2 · Caminho dos cabos (as rotas continuam valendo)",
  Rack20Capa: "Rack 2.0 – Capa do projeto",
  Rack20Indice: "Rack 2.0 – Índice e checklist",
  OpcaoB: "Opção B – Blueprint da torre 3 vias (8\" + 6x9 + AMT)",
  OpcaoBVisual: "Opção B – Visual da torre 3 vias",
  OpcaoC: "Opção C – Visual do monitor 2 vias (6x9 + AMT)",
  OpcaoCBlueprint: "Opção C – Blueprint do monitor 2 vias",
  R3Surround: "Rack 3.0 – Surround de parede, cunha bipolar (blueprint base)",
  PioneerMain: "Sub automotivo – Caixa dutada 12\" para Pioneer TS-W312S4 (blueprint)",
  PioneerBandpass: "Sub automotivo – Bandpass de 4ª ordem para 2 Pioneer TS-W312S4 (blueprint)",
  PioneerDesignA: "Sub automotivo – Acabamento A: carpete",
  PioneerDesignB: "Sub automotivo – Acabamento B: preto piano",
  PioneerDesignC: "Sub automotivo – Acabamento C: madeira",
  PioneerDesignD: "Sub automotivo – Acabamento D: carbono",
};

function sheet(id: string): Sheet {
  const data = index[id];
  if (!data) throw new Error(`Folha não encontrada: ${id}`);
  const title = (TITLES[id] ?? data.title).replace(" · ", ": ").replace(/ · /g, ", ");
  const dash = title.indexOf(" – ");
  const short = dash >= 0 ? title.slice(dash + 3) : title;
  return { id, title, short: short.charAt(0).toUpperCase() + short.slice(1), width: data.w, height: data.h };
}

function group(name: string, ids: string[]): SheetGroup {
  return { name, sheets: ids.map(sheet) };
}

export const projects: Project[] = [
  {
    id: "rack-1",
    name: "Rack 1.0",
    status: "Em preparação",
    summary: "O som principal, em volta do conjunto Gradiente DS-40: rack console, subs de 12\", torres de 3 vias e ambiência.",
    description:
      "Rack console modular em MDF com nichos para toca-discos, LPs, CDs e K7, montado em volta do conjunto Gradiente DS-40. Embaixo, dois subs de 12\" dutados por fenda, amplificados por uma placa TPA3255 com pré e filtro passa-baixa. Dos lados, torres de 3 vias com woofer Gradiente de 10\" e 6x9 Orion. Completam o sistema as cunhas de ambiência no esquema Hafler e os painéis acústicos.",
    cover: "RackVisual",
    groups: [
      group("Visão geral", ["MateriaisGerais", "Cronograma"]),
      group("Rack console", [
        "RackVisual",
        "RackVisualLado",
        "RackBlueprint",
        "RackPlanoCorte",
        "RackPlanoCorteChapa1",
        "RackPlanoCorteChapa2",
        "RackM1Banco",
        "RackM2Nichos",
        "RackM3LPTecnico",
        "RackM3bTecnicoV2",
        "RackM4CDK7",
        "RackM5Montagem",
        "RackF1Furacao",
        "RackF2Furacao",
        "RackListaCompras",
      ]),
      group("Elétrica", ["RackEletrica3", "RackEletrica4", "RackEletrica2"]),
      group("Subs de 12\"", ["Visual", "Main", "SubCorte", "SubManual", "PeTravessa"]),
      group("Torres de 3 vias", ["OpcaoB2Visual", "OpcaoB2", "OpcaoB2Divisor", "TorreCorte", "TorreManual"]),
      group("Cunhas de ambiência (Hafler)", ["OpcaoHCunhaVisual", "OpcaoHCunha", "CunhaCorte", "CunhaManual"]),
      group("Painéis acústicos", ["PaineisVisual", "PaineisBlueprint", "PaineisManual"]),
    ],
  },
  {
    id: "rack-3",
    name: "Rack 3.0",
    status: "Em preparação",
    summary: "Mesinha modular para o system Sony do quarto, com caixas novas e subs de 12\".",
    description:
      "Mesinha baixa e modular para o system Sony LBT-N355 e o toca-discos, com gaveta de K7 e CDs, caixote de LPs e luz branca fria que acende junto com o som. O projeto também traz caixas novas: um par de 3 vias (tweeter, médio de 5 a 6\" e 10\"), dois subs de 12\" em cubo e surrounds bipolares de parede.",
    cover: "R3Visual3D",
    groups: [
      group("Visão geral", ["R3Completo", "R3Visual3D", "R3Visual", "R3Blueprint"]),
      group("Montagem passo a passo", ["R3Manual1", "R3Manual2", "R3Manual3", "R3Manual4", "R3Manual5"]),
      group("Detalhes", ["R3GavetaCD", "R3GavetaCD3D", "R3CaixoteLP", "R3BaseSony"]),
      group("Peças, compras e elétrica", ["R3Pecas", "R3Compras", "R3Eletrica"]),
      group("Caixas", ["R3CxVisual", "R3CxPrincipal", "R3CxSub", "R3Surround"]),
    ],
  },
  {
    id: "rian-by-mini",
    name: "Rian by Mini",
    status: "Em preparação",
    summary: "Boombox estéreo com bateria e falantes de 5\", que também toca no carro.",
    description:
      "Boombox estéreo com bateria e falantes de 5\", com 46 × 24 × 18 cm, corpo em nogueira, frente preta e alça de couro. Tem modo carro: recebe o som do porta-malas por um cabo ligado na entrada P2.",
    cover: "MiniVisual",
    groups: [group("Folhas do projeto", ["MiniVisual", "MiniBlueprint", "MiniPecas", "MiniEletrica", "MiniManual", "MiniCompras"])],
  },
  {
    id: "mini-2",
    name: "Mini 2.0",
    status: "Em preparação",
    summary: "Par de caixas bob prontas, adaptadas para ficarem ativas, com bateria e sem fio.",
    description:
      "Adaptação de duas caixas bob de MDF compradas prontas. Cada uma recebe um falante de 8\" e um coaxial de 6\", placa ZK-1001U e bateria própria, num módulo técnico removível. As duas tocam em par, sem fio, pelo TWS.",
    cover: "M2Blueprint",
    groups: [group("Folhas do projeto", ["M2Blueprint", "M2Eletrica", "M2Compras"])],
  },
  {
    id: "sub-automotivo",
    name: "Sub automotivo",
    status: "Em preparação",
    summary: "Caixa para dois Pioneer TS-W312S4 no porta-malas: versão dutada e versão bandpass.",
    description:
      "Duas opções de caixa para um par de subwoofers Pioneer TS-W312S4 de 12\": uma dutada, com cerca de 50 litros por sub e duto em L, e uma bandpass de 4ª ordem. O projeto também traz quatro opções de acabamento.",
    cover: "PioneerDesignB",
    groups: [
      group("Blueprints", ["PioneerMain", "PioneerBandpass"]),
      group("Acabamento", ["PioneerDesignA", "PioneerDesignB", "PioneerDesignC", "PioneerDesignD"]),
    ],
  },
  {
    id: "rack-2",
    name: "Rack 2.0",
    status: "Projeto futuro",
    summary: "Plano para um estúdio novo, com 8 vias ativas e DSP, console de áudio e mesa do PC.",
    description:
      "Plano para um estúdio novo e independente, separado do Rack 1.0, com 8 vias ativas e DSP. As caixas são separadas por faixa: médios e agudos (A 2.0), médio-graves (B 2.0) e graves em low-boy com 15\", 12\" e 10\" (C 2.0). Completam o plano as cunhas bipolares de ambiência (H 2.0), um console de áudio e a mesa do PC.",
    cover: "A20Visual",
    groups: [
      group("Visão geral", ["Rack20Capa", "Rack20Indice", "Rack20Compras", "Rack20MateriaisGerais"]),
      group("A 2.0 (médios e agudos)", ["A20Visual", "A20Blueprint", "A20Corte", "A20Manual", "A20Materiais"]),
      group("B 2.0 (médio-graves)", ["B20Visual", "B20Blueprint", "B20Corte", "B20Manual", "B20Materiais"]),
      group("C 2.0 (graves)", ["C20Visual", "C20Blueprint", "C20Corte", "C20Manual", "C20Materiais"]),
      group("H 2.0 (ambiência)", ["H20Visual", "H20Blueprint", "H20Corte", "H20Manual", "H20Materiais"]),
      group("Console de áudio", ["R20ConsoleVisual", "R20Console", "R20ConsoleCorte", "R20ConsoleManual", "R20ConsoleMateriais"]),
      group("Mesa do PC", ["R20MesaVisual", "R20Mesa", "R20MesaCorte", "R20MesaManual", "R20MesaMateriais"]),
      group("Ligação do sistema", ["Sistema20Ligacao", "Sistema20Canais"]),
      group("Ideias anteriores", ["OpcaoBVisual", "OpcaoB", "OpcaoC", "OpcaoCBlueprint"]),
    ],
  },
];

export const totalSheets = projects.reduce((sum, p) => sum + p.groups.reduce((s, g) => s + g.sheets.length, 0), 0);

export function findProject(id: string): Project | undefined {
  return projects.find((p) => p.id === id);
}
