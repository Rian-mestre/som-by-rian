import { type ReactNode, useEffect, useState } from "react";
import { Home } from "./pages/Home";
import { Calculator } from "./pages/Calculator";
import { Projects } from "./pages/Projects";
import { ProjectPage } from "./pages/ProjectPage";
import { NotFound } from "./pages/NotFound";

const REPO_URL = "https://github.com/Rian-mestre/som-by-rian";
const PROFILE_URL = "https://github.com/Rian-mestre";

function currentPath(): string {
  const hash = window.location.hash.replace(/^#/, "");
  return hash.startsWith("/") ? hash : "/";
}

function useHashPath(): string {
  const [path, setPath] = useState(currentPath);
  useEffect(() => {
    const onChange = () => {
      setPath(currentPath());
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return path;
}

type Section = "inicio" | "calculadora" | "projetos" | null;

function route(path: string): { section: Section; page: ReactNode } {
  if (path === "/") return { section: "inicio", page: <Home /> };
  if (path === "/calculadora") return { section: "calculadora", page: <Calculator /> };
  if (path === "/projetos") return { section: "projetos", page: <Projects /> };
  const match = path.match(/^\/projetos\/([\w-]+)$/);
  if (match) return { section: "projetos", page: <ProjectPage id={match[1]} /> };
  return { section: null, page: <NotFound /> };
}

const NAV: { id: Exclude<Section, null>; href: string; label: string }[] = [
  { id: "inicio", href: "#/", label: "Início" },
  { id: "calculadora", href: "#/calculadora", label: "Calculadora" },
  { id: "projetos", href: "#/projetos", label: "Projetos" },
];

export function App() {
  const path = useHashPath();
  const { section, page } = route(path);

  return (
    <>
      <a className="skip-link" href="#conteudo" onClick={(e) => {
        e.preventDefault();
        document.getElementById("conteudo")?.focus();
      }}>
        Pular para o conteúdo
      </a>
      <header className="site-header">
        <div className="wrap site-header__inner">
          <a className="wordmark" href="#/">
            by Rian
          </a>
          <nav aria-label="Principal">
            <ul className="nav">
              {NAV.map((item) => (
                <li key={item.id}>
                  <a href={item.href} aria-current={section === item.id ? "page" : undefined}>
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>
      <main id="conteudo" tabIndex={-1}>
        {page}
      </main>
      <footer className="site-footer">
        <div className="wrap site-footer__inner">
          <p>Som by Rian. Projetos e calculadora de Rian Rosa Miranda.</p>
          <ul className="footer-links">
            <li>
              <a href={REPO_URL}>Código no GitHub</a>
            </li>
            <li>
              <a href={PROFILE_URL}>Outros projetos</a>
            </li>
          </ul>
        </div>
      </footer>
    </>
  );
}
