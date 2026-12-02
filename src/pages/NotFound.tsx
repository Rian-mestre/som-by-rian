import { useTitle } from "../hooks";

export function NotFound() {
  useTitle("Página não encontrada");
  return (
    <div className="wrap page-head not-found">
      <h1>Página não encontrada</h1>
      <p>Esse endereço não existe por aqui. Volte para o início ou abra a lista de projetos.</p>
      <p className="not-found__links">
        <a className="button" href="#/">
          Ir para o início
        </a>
        <a className="text-button" href="#/projetos">
          Ver os projetos
        </a>
      </p>
    </div>
  );
}
