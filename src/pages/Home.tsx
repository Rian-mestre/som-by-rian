import { useMemo } from "react";
import { Plate } from "../components/Plate";
import { VuMeter } from "../components/VuMeter";
import { ResponseChart } from "../components/ResponseChart";
import { ProjectGrid } from "../components/ProjectGrid";
import { useTitle } from "../hooks";
import { EXAMPLE_INPUT, computeDesign } from "../lib/design";
import { totalSheets, projects } from "../data/projects";
import { fmt } from "../lib/format";
import { chartSeries } from "./Calculator";

export function Home() {
  useTitle();
  const example = useMemo(() => computeDesign(EXAMPLE_INPUT), []);
  const series = useMemo(() => chartSeries(example.main, example.comparison), [example]);

  return (
    <>
      <div className="wrap hero-wrap">
        <Plate className="hero" as="div">
          <VuMeter />
          <div className="hero__text">
            <h1 className="hero__title">by Rian</h1>
            <p className="hero__tagline">Som vintage hi-fi</p>
            <p className="hero__sub">Rack, subs, torres e ambiência</p>
            <div className="hero__power" aria-hidden="true">
              <span>Power</span>
              <span className="led" />
              <span className="knob" />
            </div>
          </div>
        </Plate>
        <p className="intro">
          Projetos de som que eu desenho para construir em casa, cada um com visual, blueprint, plano de corte, manual de montagem e lista
          de compras. E a calculadora que uso para chegar no volume da caixa e no tamanho do duto.
        </p>
      </div>

      <div className="wrap">
        <Plate className="teaser" labelledBy="teaser-title">
          <div className="teaser__text">
            <h2 id="teaser-title">Calculadora de caixas</h2>
            <p>
              Coloque os parâmetros Thiele-Small do falante e veja o volume da caixa selada ou dutada, a sintonia e o comprimento do duto,
              a curva de resposta e a lista de cortes do MDF.
            </p>
            <a className="button" href="#/calculadora">
              Abrir a calculadora
            </a>
          </div>
          {example.main && (
            <div className="display display--small">
              <p className="display__note">Exemplo com um sub de 12"</p>
              <dl className="readouts readouts--small">
                <div className="readout">
                  <dt>Volume</dt>
                  <dd>
                    {fmt(example.main.vb)}
                    <span className="readout__unit">L</span>
                  </dd>
                </div>
                <div className="readout">
                  <dt>Sintonia</dt>
                  <dd>
                    {fmt(example.main.fb ?? 0)}
                    <span className="readout__unit">Hz</span>
                  </dd>
                </div>
                <div className="readout">
                  <dt>Corte em −3 dB</dt>
                  <dd>
                    {fmt(example.main.f3 ?? 0)}
                    <span className="readout__unit">Hz</span>
                  </dd>
                </div>
              </dl>
              <ResponseChart series={series} compact />
            </div>
          )}
        </Plate>
      </div>

      <section className="blueprint home-projects" aria-labelledby="projetos-title">
        <div className="wrap">
          <div className="section-head">
            <h2 id="projetos-title">Projetos</h2>
            <p>
              {totalSheets} folhas desenhadas para {projects.length} projetos, do rack da sala ao sub do carro.
            </p>
          </div>
          <ProjectGrid />
        </div>
      </section>
    </>
  );
}
