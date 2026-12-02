import { ProjectGrid } from "../components/ProjectGrid";
import { useTitle } from "../hooks";
import { projects, totalSheets } from "../data/projects";

export function Projects() {
  useTitle("Projetos");
  return (
    <section className="blueprint blueprint--page">
      <div className="wrap">
        <div className="section-head">
          <h1>Projetos</h1>
          <p>
            {projects.length} projetos e {totalSheets} folhas. Cada projeto traz o visual, o blueprint com as medidas, o plano de corte do
            MDF, o manual de montagem e a lista de compras.
          </p>
        </div>
        <ProjectGrid headingLevel={2} />
      </div>
    </section>
  );
}
