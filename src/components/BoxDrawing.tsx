import { useElementWidth } from "../hooks";
import type { BoxResult } from "../lib/box";
import type { PortResult } from "../lib/acoustics";
import type { PortSettings } from "../lib/design";
import { fmt } from "../lib/format";

interface BoxDrawingProps {
  box: BoxResult;
  thicknessMm: number;
  frame: number;
  cutout: number;
  port: PortResult | null;
  portSettings: PortSettings;
}

/** Vista de frente e de lado da caixa, no estilo dos blueprints dos projetos. */
export function BoxDrawing({ box, thicknessMm, frame, cutout, port, portSettings }: BoxDrawingProps) {
  const [ref, measured] = useElementWidth<HTMLDivElement>();
  const { width: W, height: H, depth: D } = box.external;
  const t = thicknessMm / 10;

  const pad = { left: 46, right: 16, top: 16, bottom: 56 };
  const gap = 64;
  const available = Math.max(measured, 300) - pad.left - pad.right - gap;
  const maxDrawingH = 300;
  const scale = Math.min(available / (W + D), maxDrawingH / H);
  const svgW = Math.max(measured, 300);
  const svgH = H * scale + pad.top + pad.bottom;

  const fx = pad.left; // frente: canto superior esquerdo
  const sx = pad.left + W * scale + gap; // lateral
  const top = pad.top;
  const px = (cm: number) => cm * scale;

  // furo do falante e duto na frente, um embaixo do outro, se couber
  const hasPort = port !== null && port.length > 0;
  const portH = !hasPort ? 0 : portSettings.shape === "redondo" ? portSettings.diameter : portSettings.slotHeight;
  const portRowW = !hasPort
    ? 0
    : portSettings.shape === "redondo"
      ? portSettings.count * portSettings.diameter + (portSettings.count - 1) * 3
      : portSettings.slotWidth;
  const space = 3;
  const portOnFront = hasPort && frame + portH + space * 3 <= H && portRowW <= W - 2 * t;
  const stack = frame + (portOnFront ? space + portH : 0);
  const startY = (H - stack) / 2;
  const driverCy = startY + frame / 2;
  const portCy = startY + frame + space + portH / 2;
  const portLength = hasPort ? port.length : 0;

  const ports = () => {
    if (!hasPort) return null;
    const cy = portOnFront ? portCy : H / 2;
    if (portSettings.shape === "redondo") {
      const total = portRowW;
      return Array.from({ length: portSettings.count }, (_, i) => {
        const cx = (W - total) / 2 + portSettings.diameter / 2 + i * (portSettings.diameter + 3);
        return <circle key={i} cx={fx + px(cx)} cy={top + px(cy)} r={px(portSettings.diameter / 2)} className="bp-line" />;
      });
    }
    return (
      <rect
        x={fx + px((W - portSettings.slotWidth) / 2)}
        y={top + px(cy - portSettings.slotHeight / 2)}
        width={px(portSettings.slotWidth)}
        height={px(portSettings.slotHeight)}
        className="bp-line"
      />
    );
  };

  // duto visto de lado: reto se couber, senão em L subindo (ou descendo) junto da traseira
  const portY = portOnFront ? portCy : H / 2;
  const portPath = (() => {
    if (!hasPort) return "";
    const h = portH;
    const straightMax = D - t - h;
    const P = (cx: number, cy: number) => `${(sx + px(cx)).toFixed(1)},${(top + px(cy)).toFixed(1)}`;
    if (portLength <= straightMax) {
      return `M${P(0, portY - h / 2)} L${P(portLength, portY - h / 2)} L${P(portLength, portY + h / 2)} L${P(0, portY + h / 2)} Z`;
    }
    const run = Math.max(h, D - t - 1.5 * h);
    const up = portY > H / 2;
    const room = up ? portY - h / 2 - t - h / 2 : H - t - h / 2 - (portY + h / 2);
    const rise = Math.min(Math.max(portLength - run - h / 2, 0), Math.max(room, 0));
    if (up) {
      return `M${P(0, portY - h / 2)} L${P(run, portY - h / 2)} L${P(run, portY - h / 2 - rise)} L${P(run + h, portY - h / 2 - rise)} L${P(run + h, portY + h / 2)} L${P(0, portY + h / 2)} Z`;
    }
    return `M${P(0, portY - h / 2)} L${P(run + h, portY - h / 2)} L${P(run + h, portY + h / 2 + rise)} L${P(run, portY + h / 2 + rise)} L${P(run, portY + h / 2)} L${P(0, portY + h / 2)} Z`;
  })();

  return (
    <div ref={ref} className="drawing">
      {measured > 0 && (
        <svg width={svgW} height={svgH} role="img" aria-label={`Desenho da caixa: ${fmt(W)} cm de largura, ${fmt(H)} cm de altura e ${fmt(D)} cm de profundidade, por fora.`}>
          {/* Frente */}
          <rect x={fx} y={top} width={px(W)} height={px(H)} className="bp-outline" />
          <line x1={fx} x2={fx + px(W)} y1={top + px(t)} y2={top + px(t)} className="bp-joint" />
          <line x1={fx} x2={fx + px(W)} y1={top + px(H - t)} y2={top + px(H - t)} className="bp-joint" />
          <line x1={fx + px(t)} x2={fx + px(t)} y1={top + px(t)} y2={top + px(H - t)} className="bp-joint" />
          <line x1={fx + px(W - t)} x2={fx + px(W - t)} y1={top + px(t)} y2={top + px(H - t)} className="bp-joint" />
          <circle cx={fx + px(W / 2)} cy={top + px(driverCy)} r={px(frame / 2)} className="bp-line" />
          <circle cx={fx + px(W / 2)} cy={top + px(driverCy)} r={px(cutout / 2)} className="bp-hidden" />
          {portOnFront && ports()}

          {/* Lateral: frente à esquerda */}
          <rect x={sx} y={top} width={px(D)} height={px(H)} className="bp-outline" />
          <line x1={sx} x2={sx + px(D)} y1={top + px(t)} y2={top + px(t)} className="bp-joint" />
          <line x1={sx} x2={sx + px(D)} y1={top + px(H - t)} y2={top + px(H - t)} className="bp-joint" />
          <line x1={sx + px(t)} x2={sx + px(t)} y1={top + px(t)} y2={top + px(H - t)} className="bp-hidden" />
          <line x1={sx + px(D - t)} x2={sx + px(D - t)} y1={top + px(t)} y2={top + px(H - t)} className="bp-hidden" />
          {hasPort && <path d={portPath} className="bp-hidden" />}

          <DimensionH x1={fx} x2={fx + px(W)} y={top + px(H) + 18} label={`${fmt(W)} cm`} />
          <DimensionH x1={sx} x2={sx + px(D)} y={top + px(H) + 18} label={`${fmt(D)} cm`} />
          <DimensionV y1={top} y2={top + px(H)} x={fx - 18} label={`${fmt(H)} cm`} />

          <text x={fx + px(W) / 2} y={svgH - 6} className="bp-caption" textAnchor="middle">
            Frente
          </text>
          <text x={sx + px(D) / 2} y={svgH - 6} className="bp-caption" textAnchor="middle">
            Lateral
          </text>
        </svg>
      )}
      <p className="drawing__legend">
        Medidas externas. Linha cheia: carcaça do falante (~{fmt(frame, 0)} cm){hasPort ? " e boca do duto" : ""}. Tracejado: furo de ~
        {fmt(cutout, 1)} cm, peças por trás{hasPort ? " e o duto por dentro" : ""}.
        {hasPort && !portOnFront ? " O duto não coube abaixo do falante: ele pode ir na traseira ou na lateral." : ""}
      </p>
    </div>
  );
}

function DimensionH({ x1, x2, y, label }: { x1: number; x2: number; y: number; label: string }) {
  return (
    <g className="bp-dim">
      <line x1={x1} x2={x2} y1={y} y2={y} />
      <line x1={x1} x2={x1} y1={y - 5} y2={y + 5} />
      <line x1={x2} x2={x2} y1={y - 5} y2={y + 5} />
      <text x={(x1 + x2) / 2} y={y + 17} textAnchor="middle">
        {label}
      </text>
    </g>
  );
}

function DimensionV({ y1, y2, x, label }: { y1: number; y2: number; x: number; label: string }) {
  const cy = (y1 + y2) / 2;
  return (
    <g className="bp-dim">
      <line x1={x} x2={x} y1={y1} y2={y2} />
      <line x1={x - 5} x2={x + 5} y1={y1} y2={y1} />
      <line x1={x - 5} x2={x + 5} y1={y2} y2={y2} />
      <text x={x - 8} y={cy} textAnchor="middle" transform={`rotate(-90 ${x - 8} ${cy})`}>
        {label}
      </text>
    </g>
  );
}
