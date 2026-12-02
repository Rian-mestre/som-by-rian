import { useId, useMemo, useState, type KeyboardEvent, type PointerEvent } from "react";
import { useElementWidth } from "../hooks";
import { fmt, fmtDb } from "../lib/format";

export interface ChartSeries {
  id: string;
  /** Nome completo, usado na legenda e no tooltip */
  name: string;
  /** Nome curto, escrito junto da curva */
  short: string;
  color: string;
  response: (f: number) => number;
  f3: number | null;
}

interface ResponseChartProps {
  series: ChartSeries[];
  /** Versão pequena, sem interação nem tabela (usada na página inicial) */
  compact?: boolean;
}

const F_MIN = 10;
const F_MAX = 300;
const DB_MAX = 6;
const DB_MIN = -30;
const GRID_F = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 200, 300];
const LABEL_F = [10, 20, 30, 50, 100, 200, 300];
const GRID_DB = [6, 0, -6, -12, -18, -24, -30];
const TABLE_F = [10, 15, 20, 25, 30, 35, 40, 50, 60, 80, 100, 150, 200, 300];
const LABEL_FONT = 12;
const CHAR_WIDTH = 6.7;

interface Box {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

interface PlacedLabel {
  id: string;
  text: string;
  x: number;
  y: number;
  anchor: "start" | "end";
}

const hz = (f: number) => (f >= 20 ? fmt(f, 0) : fmt(f, 1));

export function ResponseChart({ series, compact = false }: ResponseChartProps) {
  const [ref, measured] = useElementWidth<HTMLDivElement>();
  const [hoverF, setHoverF] = useState<number | null>(null);
  const [showTable, setShowTable] = useState(false);
  const clipId = useId();

  const width = Math.max(measured, 280);
  const height = compact ? 190 : Math.round(Math.min(340, Math.max(250, width * 0.56)));
  const margin = { top: 14, right: 14, bottom: 30, left: 46 };
  const plotW = width - margin.left - margin.right;
  const plotH = height - margin.top - margin.bottom;

  const logSpan = Math.log(F_MAX / F_MIN);
  const x = (f: number) => margin.left + (Math.log(f / F_MIN) / logSpan) * plotW;
  const fromX = (px: number) => F_MIN * Math.exp(((px - margin.left) / plotW) * logSpan);
  const y = (db: number) => margin.top + ((DB_MAX - db) / (DB_MAX - DB_MIN)) * plotH;

  const paths = useMemo(() => {
    const points = 220;
    return series.map((s) => {
      let d = "";
      for (let i = 0; i < points; i++) {
        const f = F_MIN * Math.exp((i / (points - 1)) * logSpan);
        const db = Math.max(DB_MIN - 12, Math.min(DB_MAX + 12, s.response(f)));
        d += `${i === 0 ? "M" : "L"}${x(f).toFixed(1)},${y(db).toFixed(1)}`;
      }
      return d;
    });
  }, [series, width, height]);

  const labels = useMemo(() => placeLabels(), [series, width, height]);

  // rótulos do eixo de frequência, da direita para a esquerda, pulando os que encostariam no vizinho
  const xLabels: { f: number; text: string; anchor: "start" | "middle" | "end" }[] = [];
  let leftEdge = Infinity;
  for (const f of [...LABEL_F].reverse()) {
    const text = f === F_MAX ? "300 Hz" : String(f);
    const anchor = f === F_MAX ? "end" : f === F_MIN ? "start" : "middle";
    const w = text.length * 6.2;
    const x0 = anchor === "end" ? x(f) - w : anchor === "start" ? x(f) : x(f) - w / 2;
    if (x0 + w + 6 > leftEdge) continue;
    xLabels.push({ f, text, anchor });
    leftEdge = x0;
  }

  function placeLabels(): PlacedLabel[] {
    if (series.length < 2 && compact) return [];
    const placed: Box[] = [];
    const result: PlacedLabel[] = [];
    const plot: Box = { x0: margin.left + 2, x1: width - margin.right - 2, y0: margin.top + 2, y1: height - margin.bottom - 2 };

    const crossing = (s: ChartSeries, target: number): number | null => {
      for (let i = 400; i > 0; i--) {
        const f = F_MIN * Math.exp((i / 400) * logSpan);
        if (s.response(f) <= target) return f;
      }
      return null;
    };

    const collides = (box: Box) => {
      if (box.x0 < plot.x0 || box.x1 > plot.x1 || box.y0 < plot.y0 || box.y1 > plot.y1) return true;
      if (placed.some((p) => box.x0 < p.x1 && box.x1 > p.x0 && box.y0 < p.y1 && box.y1 > p.y0)) return true;
      for (const s of series) {
        for (let px = box.x0 - 3; px <= box.x1 + 3; px += 3) {
          const py = y(s.response(fromX(px)));
          if (py >= box.y0 - 4 && py <= box.y1 + 4) return true;
        }
      }
      return false;
    };

    for (const s of series) {
      const text = s.short;
      const textW = text.length * CHAR_WIDTH;
      const candidates: { x: number; y: number; anchor: "start" | "end" }[] = [];
      if (s.f3 && s.f3 > F_MIN && s.f3 < F_MAX) {
        const px = x(s.f3);
        const py = y(-3);
        candidates.push({ x: px - 10, y: py - 10, anchor: "end" }, { x: px + 10, y: py + 18, anchor: "start" });
      }
      for (const level of [-12, -20, -8]) {
        const f = crossing(s, level);
        if (!f || f <= F_MIN) continue;
        const px = x(f);
        const py = y(level);
        candidates.push({ x: px + 9, y: py + 4, anchor: "start" }, { x: px - 9, y: py + 4, anchor: "end" });
      }
      for (const c of candidates) {
        const box: Box = {
          x0: c.anchor === "start" ? c.x : c.x - textW,
          x1: c.anchor === "start" ? c.x + textW : c.x,
          y0: c.y - LABEL_FONT,
          y1: c.y + 3,
        };
        if (!collides(box)) {
          placed.push(box);
          result.push({ id: s.id, text, ...c });
          break;
        }
      }
    }
    return result;
  }

  const updateFromPointer = (event: PointerEvent<SVGRectElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const px = margin.left + ((event.clientX - rect.left) / rect.width) * plotW;
    setHoverF(Math.min(F_MAX, Math.max(F_MIN, fromX(px))));
  };

  const onKeyDown = (event: KeyboardEvent<SVGRectElement>) => {
    const step = event.shiftKey ? 2 ** (1 / 2) : 2 ** (1 / 12);
    let next = hoverF ?? 40;
    if (event.key === "ArrowRight" || event.key === "ArrowUp") next *= step;
    else if (event.key === "ArrowLeft" || event.key === "ArrowDown") next /= step;
    else if (event.key === "Home") next = F_MIN;
    else if (event.key === "End") next = F_MAX;
    else return;
    event.preventDefault();
    setHoverF(Math.min(F_MAX, Math.max(F_MIN, next)));
  };

  const summary =
    "Curva de resposta de 10 a 300 Hz. " +
    series.map((s) => `${s.name}: ${s.f3 ? `F3 de ${hz(s.f3)} Hz` : "F3 fora da faixa"}.`).join(" ");

  const tooltipLeft = hoverF !== null && x(hoverF) > width * 0.6;

  return (
    <figure className={`chart ${compact ? "chart--compact" : ""}`}>
      {series.length > 1 && (
        <ul className="chart__legend">
          {series.map((s) => (
            <li key={s.id}>
              <span className="chart__swatch" style={{ background: s.color }} aria-hidden="true" />
              {s.name}
            </li>
          ))}
        </ul>
      )}

      <div ref={ref} className="chart__area" hidden={showTable}>
        {measured > 0 && (
          <svg width={width} height={height} role="img" aria-label={summary}>
            <defs>
              <clipPath id={clipId}>
                <rect x={margin.left} y={margin.top} width={plotW} height={plotH} />
              </clipPath>
            </defs>

            {GRID_F.map((f) => (
              <line key={`gx${f}`} className="chart__grid" x1={x(f)} x2={x(f)} y1={margin.top} y2={margin.top + plotH} />
            ))}
            {GRID_DB.map((db) => (
              <line
                key={`gy${db}`}
                className={db === 0 ? "chart__zero" : "chart__grid"}
                x1={margin.left}
                x2={margin.left + plotW}
                y1={y(db)}
                y2={y(db)}
              />
            ))}

            {xLabels.map(({ f, text, anchor }) => (
              <text key={`lx${f}`} className="chart__tick" x={x(f)} y={height - 9} textAnchor={anchor}>
                {text}
              </text>
            ))}
            {GRID_DB.map((db) => (
              <text key={`ly${db}`} className="chart__tick" x={margin.left - 8} y={y(db) + 4} textAnchor="end">
                {db === DB_MAX ? "+6 dB" : db === 0 ? "0" : fmtDb(db, 0)}
              </text>
            ))}

            <line className="chart__ref" x1={margin.left} x2={margin.left + plotW} y1={y(-3)} y2={y(-3)} />
            <text className="chart__ref-label" x={margin.left + 6} y={y(-3) - 6}>
              −3 dB
            </text>

            <g clipPath={`url(#${clipId})`}>
              {series.map((s, i) => (
                <path key={s.id} d={paths[i]} fill="none" stroke={s.color} strokeWidth={2} strokeLinejoin="round" />
              ))}
            </g>

            {series.map((s) =>
              s.f3 && s.f3 > F_MIN && s.f3 < F_MAX ? (
                <circle key={`f3${s.id}`} className="chart__marker" cx={x(s.f3)} cy={y(-3)} r={4} fill={s.color} />
              ) : null,
            )}

            {labels.map((l) => (
              <text key={`dl${l.id}`} className="chart__direct" x={l.x} y={l.y} textAnchor={l.anchor}>
                {l.text}
              </text>
            ))}

            {hoverF !== null && (
              <g pointerEvents="none">
                <line className="chart__crosshair" x1={x(hoverF)} x2={x(hoverF)} y1={margin.top} y2={margin.top + plotH} />
                {series.map((s) => {
                  const db = s.response(hoverF);
                  if (db < DB_MIN || db > DB_MAX) return null;
                  return <circle key={`h${s.id}`} className="chart__marker" cx={x(hoverF)} cy={y(db)} r={4.5} fill={s.color} />;
                })}
              </g>
            )}

            {!compact && (
              <rect
                className="chart__hit"
                x={margin.left}
                y={margin.top}
                width={plotW}
                height={plotH}
                tabIndex={0}
                role="slider"
                aria-label="Frequência do cursor no gráfico"
                aria-valuemin={F_MIN}
                aria-valuemax={F_MAX}
                aria-valuenow={Math.round(hoverF ?? 40)}
                aria-valuetext={
                  hoverF === null
                    ? "Use as setas para percorrer as frequências"
                    : `${hz(hoverF)} Hz: ` + series.map((s) => `${s.short} ${fmtDb(s.response(hoverF))} dB`).join(", ")
                }
                onPointerMove={updateFromPointer}
                onPointerDown={updateFromPointer}
                onPointerLeave={() => setHoverF(null)}
                onFocus={() => setHoverF((f) => f ?? 40)}
                onBlur={() => setHoverF(null)}
                onKeyDown={onKeyDown}
              />
            )}
          </svg>
        )}

        {hoverF !== null && !compact && (
          <div
            className="chart__tooltip"
            style={
              tooltipLeft
                ? { right: width - x(hoverF) + 12, top: margin.top + 6 }
                : { left: x(hoverF) + 12, top: margin.top + 6 }
            }
          >
            <strong>{hz(hoverF)} Hz</strong>
            {series.map((s) => (
              <span key={s.id} className="chart__tooltip-row">
                <span className="chart__swatch" style={{ background: s.color }} aria-hidden="true" />
                {s.short}
                <b>{fmtDb(s.response(hoverF))} dB</b>
              </span>
            ))}
          </div>
        )}
      </div>

      {showTable && (
        <div className="chart__table-wrap">
          <table className="chart__table">
            <caption>Resposta em dB, relativa à região plana</caption>
            <thead>
              <tr>
                <th scope="col">Frequência</th>
                {series.map((s) => (
                  <th key={s.id} scope="col">
                    {s.short}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {TABLE_F.map((f) => (
                <tr key={f}>
                  <th scope="row">{f} Hz</th>
                  {series.map((s) => (
                    <td key={s.id}>{fmtDb(s.response(f))} dB</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!compact && (
        <figcaption className="chart__caption">
          <span>
            Curva normalizada: 0 dB é a região plana. Não inclui sensibilidade do falante nem o ganho de grave do ambiente ou do carro.
          </span>
          <button type="button" className="text-button" onClick={() => setShowTable((v) => !v)}>
            {showTable ? "Ver gráfico" : "Ver valores em tabela"}
          </button>
        </figcaption>
      )}
    </figure>
  );
}
