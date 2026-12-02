import { useMemo, useState } from "react";
import { Plate } from "../components/Plate";
import { NumberField, Segmented, SelectField } from "../components/Fields";
import { ResponseChart, type ChartSeries } from "../components/ResponseChart";
import { BoxDrawing } from "../components/BoxDrawing";
import { useTitle } from "../hooks";
import { DRIVER_SIZES, EXAMPLE_INPUT, computeDesign, type BoxResponse, type DesignInput } from "../lib/design";
import type { Driver } from "../lib/acoustics";
import type { BoxShape } from "../lib/box";
import { fmt } from "../lib/format";

export const SERIES_COLORS = { main: "#D48A1F", comparison: "#5A9FE0" };

export function describeBox(box: BoxResponse): string {
  return box.kind === "selada"
    ? `selada, ${fmt(box.vb)} L, Qtc ${fmt(box.qtc ?? 0, 2)}`
    : `dutada, ${fmt(box.vb)} L em ${fmt(box.fb ?? 0)} Hz`;
}

/** Curvas do gráfico: a caixa da pessoa e o outro tipo de caixa para comparar. */
export function chartSeries(main: BoxResponse | null, comparison: BoxResponse | null): ChartSeries[] {
  const series: ChartSeries[] = [];
  if (main) {
    series.push({
      id: "atual",
      name: `Sua caixa: ${describeBox(main)}`,
      short: "Sua caixa",
      color: SERIES_COLORS.main,
      response: main.response,
      f3: main.f3,
    });
  }
  if (comparison) {
    series.push({
      id: "comparacao",
      name: `Comparação: ${describeBox(comparison)}`,
      short: comparison.kind === "selada" ? "Selada 0,707" : "Dutada sugerida",
      color: SERIES_COLORS.comparison,
      response: comparison.response,
      f3: comparison.f3,
    });
  }
  return series;
}

const SUGGESTION_TEXT = {
  selada: "combina mais com caixa selada",
  dutada: "combina mais com caixa dutada",
  ambas: "funciona bem em caixa selada ou dutada",
};

const SHAPES: { value: BoxShape; label: string }[] = [
  { value: "aurea", label: "Proporção áurea" },
  { value: "cubo", label: "Cubo" },
  { value: "livre", label: "Medidas livres" },
];

export function Calculator() {
  useTitle("Calculadora de caixas");
  const [input, setInput] = useState<DesignInput>(EXAMPLE_INPUT);
  const result = useMemo(() => computeDesign(input), [input]);
  const series = useMemo(() => chartSeries(result.main, result.comparison), [result]);

  const update = (patch: Partial<DesignInput>) => setInput((prev) => ({ ...prev, ...patch }));
  const updateDriver = (patch: Partial<Driver>) => setInput((prev) => ({ ...prev, driver: { ...prev.driver, ...patch } }));
  const updatePort = (patch: Partial<DesignInput["port"]>) => setInput((prev) => ({ ...prev, port: { ...prev.port, ...patch } }));

  const size = DRIVER_SIZES.find((s) => s.id === input.driverSize) ?? DRIVER_SIZES[3];
  const { main, port, box } = result;

  const chooseVentedMode = (mode: DesignInput["ventedMode"]) => {
    // ao sair do sugerido, começa dos valores sugeridos em vez de números soltos
    if (mode === "livre" && input.ventedMode === "sugerido" && main?.kind === "dutada") {
      update({ ventedMode: mode, ventedVolume: round(main.vb, 1), tuning: round(main.fb ?? input.tuning, 1) });
    } else update({ ventedMode: mode });
  };

  const chooseSealedMode = (mode: DesignInput["sealedMode"]) => {
    if (mode === "volume" && main?.kind === "selada") update({ sealedMode: mode, sealedVolume: round(main.vb, 1) });
    else update({ sealedMode: mode });
  };

  return (
    <>
      <div className="page-head wrap">
        <h1>Calculadora de caixas</h1>
        <p>
          Para subwoofers e falantes de grave em caixa selada ou dutada. Os resultados mudam enquanto você digita; os valores que vêm
          preenchidos são de um sub de 12" de exemplo.
        </p>
      </div>

      <div className="wrap">
        <Plate className="calc" labelledBy="calc-title">
          <h2 id="calc-title" className="sr-only">
            Dados e resultados
          </h2>
          <div className="calc__grid">
            <form className="calc__controls" onSubmit={(e) => e.preventDefault()} aria-label="Dados do falante e da caixa">
              <fieldset className="group">
                <legend>Falante</legend>
                <SelectField
                  label="Tamanho"
                  value={input.driverSize}
                  options={DRIVER_SIZES.map((s) => ({ value: s.id, label: s.label }))}
                  onChange={(id) => {
                    const next = DRIVER_SIZES.find((s) => s.id === id);
                    if (next) update({ driverSize: id, displacement: next.displacement });
                  }}
                />
                <div className="field-row">
                  <NumberField label="Fs" unit="Hz" value={input.driver.fs} onChange={(fs) => updateDriver({ fs })} digits={1} />
                  <NumberField label="Qts" value={input.driver.qts} onChange={(qts) => updateDriver({ qts })} digits={3} />
                </div>
                <div className="field-row">
                  <NumberField label="Vas" unit="L" value={input.driver.vas} onChange={(vas) => updateDriver({ vas })} digits={1} />
                  <NumberField
                    label="Qes (opcional)"
                    value={input.driver.qes ?? 0}
                    onChange={(qes) => updateDriver({ qes: qes > 0 ? qes : undefined })}
                    digits={3}
                  />
                </div>
                <p className="ebp" aria-live="polite">
                  {result.ebp !== null && result.suggestion ? (
                    <>
                      <strong>EBP {fmt(result.ebp, 0)}</strong>: {SUGGESTION_TEXT[result.suggestion]}.
                    </>
                  ) : (
                    "Com o Qes, a calculadora mostra o EBP e diz qual caixa combina mais com o falante."
                  )}
                </p>
              </fieldset>

              <fieldset className="group">
                <legend>Caixa</legend>
                <Segmented
                  legend="Tipo"
                  name="tipo"
                  value={input.kind}
                  options={[
                    { value: "dutada", label: "Dutada" },
                    { value: "selada", label: "Selada" },
                  ]}
                  onChange={(kind) => update({ kind })}
                />

                {input.kind === "selada" ? (
                  <>
                    <Segmented
                      legend="Calcular por"
                      name="selada"
                      value={input.sealedMode}
                      options={[
                        { value: "qtc", label: "Qtc desejado" },
                        { value: "volume", label: "Volume que já tenho" },
                      ]}
                      onChange={chooseSealedMode}
                    />
                    {input.sealedMode === "qtc" ? (
                      <NumberField
                        label="Qtc"
                        value={input.qtc}
                        onChange={(qtc) => update({ qtc })}
                        digits={3}
                        hint="0,707 é o equilíbrio. Abaixo disso o grave fica mais seco; acima, com mais punch e menos extensão."
                      />
                    ) : (
                      <NumberField label="Volume líquido" unit="L" value={input.sealedVolume} onChange={(sealedVolume) => update({ sealedVolume })} digits={1} />
                    )}
                  </>
                ) : (
                  <>
                    <Segmented
                      legend="Volume e sintonia"
                      name="dutada"
                      value={input.ventedMode}
                      options={[
                        { value: "sugerido", label: "Sugeridos" },
                        { value: "livre", label: "Escolher" },
                      ]}
                      onChange={chooseVentedMode}
                    />
                    {input.ventedMode === "livre" && (
                      <div className="field-row">
                        <NumberField label="Volume líquido" unit="L" value={input.ventedVolume} onChange={(ventedVolume) => update({ ventedVolume })} digits={1} />
                        <NumberField label="Sintonia" unit="Hz" value={input.tuning} onChange={(tuning) => update({ tuning })} digits={1} />
                      </div>
                    )}
                  </>
                )}
              </fieldset>

              {input.kind === "dutada" && (
                <fieldset className="group">
                  <legend>Duto</legend>
                  <Segmented
                    legend="Formato"
                    name="duto"
                    value={input.port.shape}
                    options={[
                      { value: "redondo", label: "Redondo" },
                      { value: "fenda", label: "Fenda" },
                    ]}
                    onChange={(shape) => updatePort({ shape })}
                  />
                  {input.port.shape === "redondo" ? (
                    <NumberField label="Diâmetro interno" unit="cm" value={input.port.diameter} onChange={(diameter) => updatePort({ diameter })} digits={1} />
                  ) : (
                    <div className="field-row">
                      <NumberField label="Largura" unit="cm" value={input.port.slotWidth} onChange={(slotWidth) => updatePort({ slotWidth })} digits={1} />
                      <NumberField label="Altura" unit="cm" value={input.port.slotHeight} onChange={(slotHeight) => updatePort({ slotHeight })} digits={1} />
                    </div>
                  )}
                  <NumberField
                    label="Quantidade de dutos"
                    value={input.port.count}
                    min={1}
                    onChange={(count) => updatePort({ count: Math.max(1, Math.round(count)) })}
                    digits={0}
                  />
                </fieldset>
              )}

              <fieldset className="group">
                <legend>Construção</legend>
                <SelectField
                  label="Espessura do MDF"
                  value={String(input.thicknessMm)}
                  options={[
                    { value: "15", label: "15 mm" },
                    { value: "18", label: "18 mm" },
                    { value: "25", label: "25 mm" },
                  ]}
                  onChange={(value) => update({ thicknessMm: Number(value) })}
                />
                <Segmented legend="Formato" name="formato" value={input.shape} options={SHAPES} onChange={(shape) => update({ shape })} />
                {input.shape === "livre" && (
                  <div className="field-row">
                    <NumberField label="Largura externa" unit="cm" value={input.externalWidth} onChange={(externalWidth) => update({ externalWidth })} digits={1} />
                    <NumberField label="Profundidade externa" unit="cm" value={input.externalDepth} onChange={(externalDepth) => update({ externalDepth })} digits={1} />
                  </div>
                )}
                <div className="field-row">
                  <NumberField
                    label="Volume do falante"
                    unit="L"
                    value={input.displacement}
                    onChange={(displacement) => update({ displacement })}
                    digits={1}
                  />
                  <NumberField
                    label="Reforços"
                    unit="%"
                    value={input.bracingPercent}
                    onChange={(bracingPercent) => update({ bracingPercent })}
                    digits={0}
                  />
                </div>
                <NumberField
                  label="Quantidade de caixas"
                  value={input.quantity}
                  min={1}
                  onChange={(quantity) => update({ quantity: Math.max(1, Math.round(quantity)) })}
                  digits={0}
                />
              </fieldset>
            </form>

            <div className="calc__output">
              <div className="display" aria-live="polite">
                <dl className="readouts">
                  <Readout label="Volume líquido" value={main ? fmt(main.vb) : null} unit="L" />
                  {input.kind === "dutada" ? (
                    <Readout label="Sintonia do duto" value={main?.fb ? fmt(main.fb) : null} unit="Hz" />
                  ) : (
                    <Readout label="Qtc" value={main?.qtc ? fmt(main.qtc, 2) : null} />
                  )}
                  <Readout label="Corte em −3 dB" value={main?.f3 ? fmt(main.f3) : null} unit="Hz" />
                  {input.kind === "dutada" ? (
                    <Readout
                      label={input.port.count > 1 ? "Comprimento de cada duto" : "Comprimento do duto"}
                      value={port && port.length > 0 ? fmt(port.length) : null}
                      unit="cm"
                    />
                  ) : (
                    <Readout label="Ressonância na caixa" value={main?.fc ? fmt(main.fc) : null} unit="Hz" />
                  )}
                </dl>
                {series.length > 0 && <ResponseChart series={series} />}
              </div>

              {result.notes.length > 0 && (
                <ul className="notes">
                  {result.notes.map((note) => (
                    <li key={note.text} className={`note note--${note.tone}`}>
                      <span className="note__icon" aria-hidden="true">
                        {note.tone === "atencao" ? "!" : "i"}
                      </span>
                      <p>
                        <strong>{note.tone === "atencao" ? "Atenção" : "Dica"}:</strong> {note.text}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </Plate>
      </div>

      {box && (
        <section className="blueprint cuts" aria-labelledby="cortes">
          <div className="wrap">
            <h2 id="cortes">Medidas e lista de cortes</h2>
            <p className="cuts__summary">
              Por fora, a caixa fica com {fmt(box.external.width)} cm de largura, {fmt(box.external.height)} cm de altura e{" "}
              {fmt(box.external.depth)} cm de profundidade. Por dentro cabem {fmt(box.grossVolume)} L: o volume líquido mais o falante,
              {port && port.length > 0 ? " o duto" : ""} e os reforços.
            </p>
            <div className="cuts__grid">
              <BoxDrawing box={box} thicknessMm={input.thicknessMm} frame={size.frame} cutout={size.cutout} port={port} portSettings={input.port} />
              <div>
                <div className="table-scroll">
                  <table className="cut-table">
                    <caption className="sr-only">Peças de MDF</caption>
                    <thead>
                      <tr>
                        <th scope="col">Peça</th>
                        <th scope="col" className="num">
                          Qtd.
                        </th>
                        <th scope="col" className="num">
                          Medidas (cm)
                        </th>
                        <th scope="col">Onde fica</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.pieces.map((piece) => (
                        <tr key={piece.name}>
                          <th scope="row">{piece.name}</th>
                          <td className="num">{piece.quantity}</td>
                          <td className="num">
                            {fmt(piece.a)} × {fmt(piece.b)}
                          </td>
                          <td>{piece.note}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="cuts__total">
                  MDF de {input.thicknessMm} mm: {fmt(result.totalArea, 2)} m²
                  {input.quantity > 1 ? ` para as ${input.quantity} caixas` : ""},{" "}
                  {result.sheets < 1
                    ? `cerca de ${fmt(result.sheets * 100, 0)}% de uma chapa de 2,75 × 1,85 m`
                    : `cerca de ${fmt(result.sheets, 1)} chapas de 2,75 × 1,85 m`}
                  . Conte uns 15% a mais pelas perdas no corte.
                </p>
                {port && port.length > 0 && (
                  <p className="cuts__total">
                    Duto: {input.port.count > 1 ? `${input.port.count} dutos de ` : ""}
                    {input.port.shape === "redondo"
                      ? `${fmt(input.port.diameter)} cm de diâmetro interno`
                      : `fenda de ${fmt(input.port.slotWidth)} × ${fmt(input.port.slotHeight)} cm`}{" "}
                    e {fmt(port.length)} cm de comprimento.
                  </p>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      <section className="wrap method" aria-labelledby="contas">
        <h2 id="contas">Como as contas são feitas</h2>
        <div className="method__grid">
          <div>
            <h3>Os parâmetros do falante</h3>
            <p>
              <strong>Fs</strong> é a frequência de ressonância do falante solto, <strong>Qts</strong> diz o quanto ele é amortecido e{" "}
              <strong>Vas</strong> é o volume de ar com a mesma rigidez da suspensão. Os três vêm no manual ou no site do fabricante. Com o{" "}
              <strong>Qes</strong>, dá para calcular o EBP (Fs ÷ Qes): abaixo de uns 50 o falante combina com caixa selada, acima de 90 com
              dutada.
            </p>
          </div>
          <div>
            <h3>Caixa selada</h3>
            <p>
              O volume sai do Qtc escolhido: Vb = Vas ÷ ((Qtc ÷ Qts)² − 1). A ressonância na caixa é Fc = Fs × Qtc ÷ Qts, e a curva é a de um
              filtro passa-altas de 2ª ordem, que cai 12 dB por oitava abaixo do corte.
            </p>
          </div>
          <div>
            <h3>Caixa dutada</h3>
            <p>
              O alinhamento sugerido usa as aproximações de D. B. Keele (Vb = 15 × Vas × Qts<sup>2,87</sup> e Fb = 0,42 × Fs × Qts
              <sup>−0,9</sup>). A curva vem do modelo de 4ª ordem de Thiele e Small, com perdas típicas (QL = 7), e cai 24 dB por oitava
              abaixo da sintonia.
            </p>
          </div>
          <div>
            <h3>Duto</h3>
            <p>
              O comprimento sai da fórmula do ressonador de Helmholtz, com o som a 344 m/s, descontando a correção de ponta (0,732 × o
              diâmetro equivalente). Conferido com o Sub 12" do Rack 1.0: para 53 L em 34,5 Hz com fenda de 32 × 2 cm, a calculadora dá
              23,8 cm, e o blueprint usou 23 cm.
            </p>
          </div>
          <div>
            <h3>Medidas e cortes</h3>
            <p>
              Segue a montagem dos projetos: tampo e fundo cobrem a caixa inteira, as laterais ficam entre eles e frente e traseira entram
              entre as laterais. O volume interno soma o volume líquido, o espaço do falante, do duto e a reserva para reforços.
            </p>
          </div>
          <div>
            <h3>Antes de cortar o MDF</h3>
            <p>
              Os resultados são um ponto de partida. Confira os parâmetros do seu falante (fichas de lojas às vezes trazem números
              trocados), e se puder simule também no WinISD. No carro, o espaço pequeno reforça o grave mais baixo, então o som real fica
              mais cheio que a curva.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}

function Readout({ label, value, unit }: { label: string; value: string | null; unit?: string }) {
  return (
    <div className="readout">
      <dt>{label}</dt>
      <dd>
        {value ?? "–"}
        {value && unit && <span className="readout__unit">{unit}</span>}
      </dd>
    </div>
  );
}

const round = (value: number, digits: number) => Number(value.toFixed(digits));
