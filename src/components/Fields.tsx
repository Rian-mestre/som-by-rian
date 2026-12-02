import { useEffect, useId, useState, type ReactNode } from "react";
import { fmt, parseNumber } from "../lib/format";

interface NumberFieldProps {
  label: ReactNode;
  value: number;
  onChange: (value: number) => void;
  unit?: string;
  hint?: ReactNode;
  /** Casas decimais ao mostrar um valor que veio de fora (preset, sugestão) */
  digits?: number;
  min?: number;
  disabled?: boolean;
}

/**
 * Campo numérico que aceita vírgula ou ponto. Guarda o texto digitado para não
 * atrapalhar quem está no meio da digitação ("0," ainda não é número).
 */
export function NumberField({ label, value, onChange, unit, hint, digits = 2, min = 0, disabled }: NumberFieldProps) {
  const id = useId();
  const [text, setText] = useState(() => format(value, digits));
  const parsed = parseNumber(text);
  const invalid = parsed === null || parsed < min;

  useEffect(() => {
    // valor mudou por fora (preset, sugestão): reescreve o campo
    if (parsed === null || Math.abs(parsed - value) > 1e-9) setText(format(value, digits));
  }, [value]);

  return (
    <div className={`field ${invalid ? "field--invalid" : ""}`}>
      <label htmlFor={id}>{label}</label>
      <div className="field__control">
        <input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          value={text}
          disabled={disabled}
          aria-invalid={invalid}
          aria-describedby={hint ? `${id}-hint` : undefined}
          onChange={(event) => {
            setText(event.target.value);
            const next = parseNumber(event.target.value);
            if (next !== null && next >= min) onChange(next);
          }}
          onBlur={() => {
            if (parseNumber(text) === null) setText(format(value, digits));
          }}
        />
        {unit && <span className="field__unit">{unit}</span>}
      </div>
      {hint && (
        <p className="field__hint" id={`${id}-hint`}>
          {hint}
        </p>
      )}
    </div>
  );
}

function format(value: number, digits: number): string {
  if (!Number.isFinite(value)) return "";
  // sem zeros sobrando: 0,40 vira "0,4"; 60 fica "60"
  const fixed = fmt(value, digits);
  return fixed.includes(",") ? fixed.replace(/0+$/, "").replace(/,$/, "") : fixed;
}

interface Option<T extends string> {
  value: T;
  label: ReactNode;
}

interface SegmentedProps<T extends string> {
  legend: ReactNode;
  name: string;
  value: T;
  options: Option<T>[];
  onChange: (value: T) => void;
}

/** Grupo de opções exclusivas, desenhado como as teclas de um aparelho. */
export function Segmented<T extends string>({ legend, name, value, options, onChange }: SegmentedProps<T>) {
  const id = useId();
  return (
    <fieldset className="segmented">
      <legend>{legend}</legend>
      <div className="segmented__keys">
        {options.map((option) => (
          <label key={option.value} className="segmented__key">
            <input
              type="radio"
              name={`${name}-${id}`}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

interface SelectFieldProps<T extends string> {
  label: ReactNode;
  value: T;
  options: Option<T>[];
  onChange: (value: T) => void;
  hint?: ReactNode;
}

export function SelectField<T extends string>({ label, value, options, onChange, hint }: SelectFieldProps<T>) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="field__control">
        <select id={id} value={value} onChange={(event) => onChange(event.target.value as T)}>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
      {hint && <p className="field__hint">{hint}</p>}
    </div>
  );
}
