/** Mostrador VU do logo, desenhado em SVG. O ponteiro sobe uma vez quando a página abre. */

const PIVOT = { x: 160, y: 188 };
const TICKS = [-48, -40, -32, -24, -16, -8, 0, 8, 16, 24, 32, 40, 48];

function polar(angleDeg: number, radius: number) {
  const a = (angleDeg * Math.PI) / 180;
  return { x: PIVOT.x + radius * Math.sin(a), y: PIVOT.y - radius * Math.cos(a) };
}

function arcPath(radius: number, from: number, to: number) {
  const start = polar(from, radius);
  const end = polar(to, radius);
  return `M ${start.x} ${start.y} A ${radius} ${radius} 0 0 1 ${end.x} ${end.y}`;
}

export function VuMeter() {
  return (
    <div className="vu">
      <div className="vu__bezel">
        <svg className="vu__face" viewBox="0 0 320 200" role="img" aria-label="Mostrador VU com o ponteiro perto do vermelho">
          <defs>
            <linearGradient id="vu-glow" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#F9E8C2" />
              <stop offset="0.55" stopColor="#F4CF86" />
              <stop offset="1" stopColor="#EAA645" />
            </linearGradient>
          </defs>
          <rect width="320" height="200" rx="6" fill="url(#vu-glow)" />
          {TICKS.map((angle, i) => {
            const major = i % 2 === 0;
            const inner = polar(angle, major ? 128 : 136);
            const outer = polar(angle, 148);
            return (
              <line
                key={angle}
                x1={inner.x}
                y1={inner.y}
                x2={outer.x}
                y2={outer.y}
                stroke={angle >= 32 ? "#B5381F" : "#2A241E"}
                strokeWidth={major ? 3.2 : 1.8}
                strokeLinecap="round"
              />
            );
          })}
          <path d={arcPath(112, -50, 50)} fill="none" stroke="#2A241E" strokeWidth="1.6" />
          <text x="160" y="132" textAnchor="middle" className="vu__label">
            VU
          </text>
          <g className="vu__needle">
            <line x1={PIVOT.x} y1={PIVOT.y} x2={PIVOT.x} y2={PIVOT.y - 156} stroke="#1E1A16" strokeWidth="2.6" strokeLinecap="round" />
          </g>
          <circle cx={PIVOT.x} cy={PIVOT.y} r="11" fill="#1E1A16" />
        </svg>
      </div>
      <div className="vu__bar" aria-hidden="true" />
    </div>
  );
}
