import { useMemo, useState } from "react";
import { Lightbox } from "../components/Lightbox";
import { useTitle } from "../hooks";
import { findProject, projects } from "../data/projects";
import { asset } from "../lib/format";
import { NotFound } from "./NotFound";

export function ProjectPage({ id }: { id: string }) {
  const project = findProject(id);
  useTitle(project?.name);
  const [open, setOpen] = useState<number | null>(null);
  const sheets = useMemo(() => project?.groups.flatMap((g) => g.sheets) ?? [], [project]);

  if (!project) return <NotFound />;

  const position = projects.indexOf(project);
  const next = projects[(position + 1) % projects.length];
  let offset = 0;

  return (
    <section className="blueprint blueprint--page project">
      <div className="wrap">
        <a className="back-link" href="#/projetos">
          Todos os projetos
        </a>
        <header className="project__head">
          <h1>{project.name}</h1>
          <p className="project-card__meta">
            <span className="status">{project.status}</span>
            <span>{sheets.length} folhas</span>
          </p>
          <p className="project__description">{project.description}</p>
        </header>

        {project.groups.map((group) => {
          const start = offset;
          offset += group.sheets.length;
          return (
            <section key={group.name} className="sheet-group" aria-labelledby={`g-${project.id}-${start}`}>
              {project.groups.length > 1 && <h2 id={`g-${project.id}-${start}`}>{group.name}</h2>}
              <ul className="sheet-grid">
                {group.sheets.map((sheet, i) => (
                  <li key={sheet.id}>
                    <button type="button" className="sheet" onClick={() => setOpen(start + i)}>
                      <span className="sheet__image">
                        <img
                          src={asset(`projetos/thumbs/${sheet.id}.webp`)}
                          alt=""
                          width={sheet.width}
                          height={sheet.height}
                          loading="lazy"
                        />
                      </span>
                      <span className="sheet__title">{sheet.short}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}

        <nav className="project__next" aria-label="Próximo projeto">
          <a href={`#/projetos/${next.id}`}>
            <span>Próximo projeto</span>
            <strong>{next.name}</strong>
          </a>
        </nav>
      </div>
      <Lightbox sheets={sheets} index={open} onChange={setOpen} />
    </section>
  );
}
