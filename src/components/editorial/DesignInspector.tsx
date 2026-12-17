"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  effective,
  limits,
  sectionLabels,
  type Device,
  type DesignElement,
  type FontId,
  type Layout,
  type Rule,
} from "@/modules/editorial/design";

type NumericProp = keyof typeof limits;
const deviceHint: Record<Device, string> = {
  desktop: "Los valores del computador se heredan en tablet y móvil.",
  tablet: "Tablet hereda del computador; un campo vacío mantiene ese valor.",
  mobile: "Móvil hereda de tablet; un campo vacío mantiene ese valor.",
};

function NumberField({
  label,
  prop,
  value,
  placeholder,
  onChange,
}: {
  label: string;
  prop: NumericProp;
  value: number | undefined;
  placeholder?: number;
  onChange: (value: number | undefined) => void;
}) {
  const [raw, setRaw] = useState(value === undefined ? "" : String(value));
  const [invalid, setInvalid] = useState(false);
  const [min, max] = limits[prop];
  useEffect(() => {
    setRaw(value === undefined ? "" : String(value));
    setInvalid(false);
  }, [value]);
  return (
    <label className="grid gap-1 text-xs text-sand">
      <span>{label}</span>
      <input
        className="input-field !py-2"
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        step={1}
        value={raw}
        placeholder={placeholder === undefined ? "—" : String(placeholder)}
        aria-invalid={invalid || undefined}
        onChange={(event) => {
          const next = event.target.value;
          setRaw(next);
          if (next.trim() === "") {
            setInvalid(false);
            onChange(undefined);
            return;
          }
          const number = Number(next);
          const ok = Number.isInteger(number) && number >= min && number <= max;
          setInvalid(!ok);
          if (ok) onChange(number);
        }}
        onBlur={() => {
          setRaw(value === undefined ? "" : String(value));
          setInvalid(false);
        }}
      />
      {invalid && <small className="text-red-300">Entre {min} y {max}.</small>}
    </label>
  );
}

const editModule: Record<string, string> = {
  hero: "hero",
  services: "services",
  portfolio: "portfolio",
  about: "about",
  process: "process",
  contact: "contact",
};

export function DesignInspector({
  element,
  layout,
  device,
  locale,
  onRule,
  onReset,
}: {
  element: DesignElement;
  layout: Layout;
  device: Device;
  locale: string;
  onRule: (patch: Partial<Record<keyof Rule, Rule[keyof Rule] | undefined>>) => void;
  onReset: () => void;
}) {
  const own = layout[element.key]?.[device] ?? {};
  const inherited = effective({ [element.key]: { ...layout[element.key], [device]: {} } }, element.key, device);
  const num = (prop: NumericProp, label: string) => (
    <NumberField
      label={label}
      prop={prop}
      value={own[prop]}
      placeholder={inherited[prop]}
      onChange={(value) => onRule({ [prop]: value })}
    />
  );
  const isText = element.kind === "text";
  const target = isText ? editModule[element.section] : "media";
  const pressed = "!border-sand !text-sand";
  return (
    <div className="grid gap-4" aria-label="Propiedades del elemento">
      <div>
        <p className="text-xs uppercase tracking-widest text-sand">{sectionLabels[element.section]}</p>
        <h3 className="mt-1 text-base">{element.label}</h3>
        <p className="mt-1 text-xs text-white/60">{deviceHint[device]}</p>
        {target && (
          <Link className="mt-1 inline-block text-xs text-sand underline" href={`/${locale}/studio?module=${target}`}>
            {isText ? "Editar el texto" : "Cambiar la fotografía"}
          </Link>
        )}
      </div>

      {isText && (
        <>
          <div className="grid grid-cols-2 gap-3">
            {num("fontSize", "Tamaño (px)")}
            {num("lineHeight", "Interlineado (%)")}
          </div>
          <fieldset className="grid gap-1 text-xs text-sand">
            <legend>Alineación</legend>
            <div className="flex gap-2">
              {(
                [
                  ["left", "Izquierda"],
                  ["center", "Centro"],
                  ["right", "Derecha"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={own.align === value}
                  className={`btn-ghost flex-1 !px-2 !py-2 text-xs ${own.align === value ? pressed : ""}`}
                  onClick={() => onRule({ align: own.align === value ? undefined : value })}
                >
                  {label}
                </button>
              ))}
            </div>
          </fieldset>
          <label className="grid gap-1 text-xs text-sand">
            <span>Fuente</span>
            <select
              className="input-field !py-2"
              value={own.font ?? ""}
              onChange={(event) => onRule({ font: (event.target.value || undefined) as FontId | undefined })}
            >
              <option className="bg-ink" value="">
                Original
              </option>
              {(
                [
                  ["sans", "Outfit (texto)"],
                  ["serif", "Instrument (cursiva)"],
                  ["georgia", "Georgia"],
                  ["arial", "Arial"],
                ] as const
              ).map(([id, label]) => (
                <option className="bg-ink" key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <div className="flex flex-wrap items-end gap-3">
            <label className="grid gap-1 text-xs text-sand">
              <span>Color</span>
              <input
                className="h-10 w-16 cursor-pointer border border-white/20 bg-transparent"
                type="color"
                value={own.color ?? "#ffffff"}
                onChange={(event) => onRule({ color: event.target.value })}
              />
            </label>
            <button type="button" className="btn-ghost !px-3 !py-2 text-xs" disabled={!own.color} onClick={() => onRule({ color: undefined })}>
              Quitar color
            </button>
            <button
              type="button"
              aria-pressed={own.fontStyle === "italic"}
              className={`btn-ghost !px-3 !py-2 text-xs italic ${own.fontStyle === "italic" ? pressed : ""}`}
              onClick={() => onRule({ fontStyle: own.fontStyle === "italic" ? undefined : "italic" })}
            >
              Cursiva
            </button>
          </div>
        </>
      )}

      {!isText && (
        <>
          <label className="grid gap-1 text-xs text-sand">
            <span>Ajuste de la fotografía</span>
            <select
              className="input-field !py-2"
              value={own.fit ?? ""}
              onChange={(event) => onRule({ fit: (event.target.value || undefined) as Rule["fit"] })}
            >
              <option className="bg-ink" value="">
                Original
              </option>
              <option className="bg-ink" value="cover">
                Llenar el recuadro (recorta)
              </option>
              <option className="bg-ink" value="contain">
                Mostrar completa
              </option>
            </select>
          </label>
          <div className="grid grid-cols-2 gap-3">
            {num("focalX", "Enfoque horizontal (%)")}
            {num("focalY", "Enfoque vertical (%)")}
          </div>
        </>
      )}

      <div className="grid grid-cols-2 gap-3">
        {num("width", "Ancho (px)")}
        {!isText && num("height", "Alto (px)")}
        {num("x", "Horizontal (px)")}
        {num("y", "Vertical (px)")}
      </div>
      {!isText && <p className="text-xs text-white/50">Cambiar el recuadro o el recorte conserva el archivo original; ampliar no añade detalle.</p>}

      <button type="button" className="btn-ghost !py-2 text-xs" onClick={onReset}>
        Restablecer diseño del elemento
      </button>
    </div>
  );
}
