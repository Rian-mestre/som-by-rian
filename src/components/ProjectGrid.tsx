import { projects } from "../data/projects";
import sheets from "../data/sheets.json";
import { asset } from "../lib/format";

type SheetIndex = Record<string, { w: number; h: number }>;

/** Lista dos projetos, cada um com a capa e o resumo. */
export function ProjectGrid({ headingLevel = 3 }: { headingLevel?: 2 | 3 }) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  return (
    <ul className="project-grid">
      {projects.map((project) => {
        const count = project.groups.reduce((sum, g) => sum + g.sheets.length, 0);
        const cover = (sheets as SheetIndex)[project.cover];
        return (
          <li key={project.id} className="project-card">
            <a href={`#/projetos/${project.id}`}>
              <span className="project-card__cover">
                <img src={asset(`projetos/thumbs/${project.cover}.webp`)} alt="" width={cover.w} height={cover.h} loading="lazy" />
              </span>
              <span className="project-card__body">
                <Heading className="project-card__name">{project.name}</Heading>
                <span className="project-card__meta">
                  <span className="status">{project.status}</span>
                  <span>{count} folhas</span>
                </span>
                <span className="project-card__summary">{project.summary}</span>
              </span>
            </a>
          </li>
        );
      })}
    </ul>
  );
}
