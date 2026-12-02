import { useEffect, useRef } from "react";
import type { Sheet } from "../data/projects";
import { asset } from "../lib/format";

interface LightboxProps {
  sheets: Sheet[];
  index: number | null;
  onChange: (index: number | null) => void;
}

/** Folha em tamanho grande, com anterior e próxima pelas setas do teclado. */
export function Lightbox({ sheets, index, onChange }: LightboxProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const sheet = index === null ? null : sheets[index];

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (sheet && !element.open) element.showModal();
    if (!sheet && element.open) element.close();
  }, [sheet]);

  const go = (step: number) => {
    if (index === null) return;
    onChange((index + step + sheets.length) % sheets.length);
  };

  return (
    <dialog
      ref={dialog}
      className="lightbox"
      aria-label={sheet ? sheet.title : "Folha do projeto"}
      onClose={() => onChange(null)}
      onClick={(event) => {
        if (event.target === event.currentTarget) onChange(null);
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowRight") go(1);
        if (event.key === "ArrowLeft") go(-1);
      }}
    >
      {sheet && index !== null && (
        <div className="lightbox__inner">
          <div className="lightbox__bar">
            <p className="lightbox__title">
              {sheet.title}
              <span className="lightbox__count">
                Folha {index + 1} de {sheets.length}
              </span>
            </p>
            <div className="lightbox__actions">
              <a className="text-button" href={asset(`projetos/${sheet.id}.webp`)} target="_blank" rel="noreferrer">
                Abrir em tamanho original
              </a>
              <button type="button" className="lightbox__close" onClick={() => onChange(null)} aria-label="Fechar">
                ×
              </button>
            </div>
          </div>
          <div className="lightbox__stage">
            {sheets.length > 1 && (
              <button type="button" className="lightbox__nav lightbox__nav--prev" onClick={() => go(-1)} aria-label="Folha anterior">
                ‹
              </button>
            )}
            <img
              key={sheet.id}
              src={asset(`projetos/${sheet.id}.webp`)}
              width={sheet.width}
              height={sheet.height}
              alt={sheet.title}
            />
            {sheets.length > 1 && (
              <button type="button" className="lightbox__nav lightbox__nav--next" onClick={() => go(1)} aria-label="Próxima folha">
                ›
              </button>
            )}
          </div>
        </div>
      )}
    </dialog>
  );
}
