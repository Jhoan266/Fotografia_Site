"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { effective, fonts, limits, type Device, type FontId, type Layout, type Rule } from "@/modules/site-design/design";
import type { SiteElement } from "@/modules/site-design/schema";

type NumericProp = keyof typeof limits;

function NumberField({
  label,
  value,
  placeholder,
  prop,
  onChange,
}: {
  label: string;
  value: number | undefined;
  placeholder?: number;
  prop: NumericProp;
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
    <label className="grid gap-1 text-xs text-white/60">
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
    </label>
  );
}

export function Inspector({
  element,
  layout,
  device,
  text,
  originalText,
  imageUrl,
  originalImage,
  onRule,
  onText,
  onImage,
  onReset,
}: {
  element: SiteElement;
  layout: Layout;
  device: Device;
  text: string;
  originalText: string;
  imageUrl: string;
  originalImage: string;
  onRule: (patch: Partial<Record<keyof Rule, Rule[keyof Rule] | undefined>>) => void;
  onText: (value: string) => void;
  onImage: (value: string) => void;
  onReset: () => void;
}) {
  const t = useTranslations("admin.site");
  const own = layout[element.key]?.[device] ?? {};
  const inherited = effective(
    { [element.key]: { ...layout[element.key], [device]: {} } },
    element.key,
    device,
  );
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
  const hasImage = element.kind !== "text";

  return (
    <div className="grid gap-4" aria-label={t("inspector")}>
      <div>
        <p className="section-label">{t(`sections.${element.section}`)}</p>
        <h2 className="mt-1 text-base font-medium">
          {isText ? originalText.slice(0, 60) : t(`images.${element.key}`)}
        </h2>
        <p className="mt-1 text-xs text-white/50">{t(`devicesHint.${device}`)}</p>
      </div>

      {isText && (
        <label className="grid gap-1 text-xs text-white/60">
          <span>{t("text")}</span>
          <textarea
            className="input-field min-h-24 resize-y"
            maxLength={1200}
            value={text}
            placeholder={originalText}
            onChange={(event) => onText(event.target.value)}
          />
        </label>
      )}

      {hasImage && (
        <label className="grid gap-1 text-xs text-white/60">
          <span>{t("imageUrl")}</span>
          <input
            className="input-field !py-2"
            type="url"
            inputMode="url"
            maxLength={600}
            value={imageUrl}
            placeholder={originalImage}
            onChange={(event) => onImage(event.target.value)}
          />
          <small className="text-white/40">{t("imageUrlHelp")}</small>
        </label>
      )}

      {isText && (
        <>
          <div className="grid grid-cols-2 gap-3">
            {num("fontSize", t("fontSize"))}
            {num("lineHeight", t("lineHeight"))}
          </div>
          <fieldset className="grid gap-1 text-xs text-white/60">
            <legend>{t("align")}</legend>
            <div className="flex gap-2">
              {(["left", "center", "right"] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={own.align === value}
                  className={`ds-button-secondary ds-focus flex-1 !px-2 !py-2 text-xs ${own.align === value ? "!border-sand !text-sand" : ""}`}
                  onClick={() => onRule({ align: own.align === value ? undefined : value })}
                >
                  {t(`aligns.${value}`)}
                </button>
              ))}
            </div>
          </fieldset>
          <label className="grid gap-1 text-xs text-white/60">
            <span>{t("font")}</span>
            <select
              className="input-field !py-2"
              value={own.font ?? ""}
              onChange={(event) => onRule({ font: (event.target.value || undefined) as FontId | undefined })}
            >
              <option value="">{t("original")}</option>
              {(Object.keys(fonts) as FontId[]).map((id) => (
                <option key={id} value={id}>
                  {t(`fonts.${id}`)}
                </option>
              ))}
            </select>
          </label>
          <div className="flex items-end gap-3">
            <label className="grid gap-1 text-xs text-white/60">
              <span>{t("color")}</span>
              <input
                className="h-10 w-16 cursor-pointer border border-white/15 bg-transparent"
                type="color"
                value={own.color ?? "#ffffff"}
                onChange={(event) => onRule({ color: event.target.value })}
              />
            </label>
            <button
              type="button"
              className="ds-button-secondary ds-focus !px-3 !py-2 text-xs"
              disabled={!own.color}
              onClick={() => onRule({ color: undefined })}
            >
              {t("clearColor")}
            </button>
            <button
              type="button"
              aria-pressed={own.fontStyle === "italic"}
              className={`ds-button-secondary ds-focus !px-3 !py-2 text-xs italic ${own.fontStyle === "italic" ? "!border-sand !text-sand" : ""}`}
              onClick={() => onRule({ fontStyle: own.fontStyle === "italic" ? undefined : "italic" })}
            >
              {t("italic")}
            </button>
          </div>
        </>
      )}

      {hasImage && (
        <>
          <label className="grid gap-1 text-xs text-white/60">
            <span>{t("fit")}</span>
            <select
              className="input-field !py-2"
              value={own.fit ?? ""}
              onChange={(event) => onRule({ fit: (event.target.value || undefined) as Rule["fit"] })}
            >
              <option value="">{t("original")}</option>
              <option value="cover">{t("fits.cover")}</option>
              <option value="contain">{t("fits.contain")}</option>
            </select>
          </label>
          <div className="grid grid-cols-2 gap-3">
            {num("focalX", t("focalX"))}
            {num("focalY", t("focalY"))}
          </div>
        </>
      )}

      {element.kind !== "background" && (
        <div className="grid grid-cols-2 gap-3">
          {num("width", t("width"))}
          {element.kind === "image" && num("height", t("height"))}
          {num("x", t("x"))}
          {num("y", t("y"))}
        </div>
      )}

      <button type="button" className="ds-button-secondary ds-focus !py-2 text-xs" onClick={onReset}>
        {t("resetElement")}
      </button>
    </div>
  );
}
