import type { ReactNode } from "react";

interface PlateProps {
  children: ReactNode;
  className?: string;
  as?: "section" | "div" | "article";
  labelledBy?: string;
}

/** Painel de alumínio escovado com quatro parafusos, como a frente de um receiver. */
export function Plate({ children, className = "", as: Tag = "section", labelledBy }: PlateProps) {
  return (
    <Tag className={`plate ${className}`} aria-labelledby={labelledBy}>
      <span className="screw screw--tl" aria-hidden="true" />
      <span className="screw screw--tr" aria-hidden="true" />
      <span className="screw screw--bl" aria-hidden="true" />
      <span className="screw screw--br" aria-hidden="true" />
      {children}
    </Tag>
  );
}
