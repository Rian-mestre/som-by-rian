import { useEffect, useRef, useState } from "react";

const SITE = "Som by Rian";

/** Título da aba do navegador para cada página. */
export function useTitle(title?: string) {
  useEffect(() => {
    document.title = title ? `${title} | ${SITE}` : `${SITE}: calculadora de caixas acústicas e projetos de som`;
  }, [title]);
}

/** Largura atual de um elemento, atualizada quando ele muda de tamanho. */
export function useElementWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    setWidth(element.clientWidth);
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}
