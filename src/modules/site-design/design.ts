import { elementByKey, locales, type SiteLocale } from "./schema";

export type Device = "desktop" | "tablet" | "mobile";
export const devices: readonly Device[] = ["desktop", "tablet", "mobile"];
export const deviceWidth: Record<Device, number> = { desktop: 1440, tablet: 820, mobile: 390 };

export type Rule = Partial<
  Record<"fontSize" | "lineHeight" | "width" | "height" | "x" | "y" | "focalX" | "focalY", number>
> & {
  font?: FontId;
  color?: string;
  fontStyle?: "normal" | "italic";
  align?: "left" | "center" | "right";
  fit?: "cover" | "contain";
};
export type Layout = Record<string, Partial<Record<Device, Rule>>>;

export type SiteDoc = {
  v: 1;
  layout: Layout;
  text: Partial<Record<SiteLocale, Record<string, string>>>;
  images: Record<string, string>;
};

export const emptyDoc = (): SiteDoc => ({ v: 1, layout: {}, text: {}, images: {} });

export const fonts = {
  display: "var(--font-syne),sans-serif",
  sans: "var(--font-outfit),sans-serif",
  serif: "var(--font-instrument),serif",
  georgia: "Georgia,serif",
  arial: "Arial,sans-serif",
} as const;
export type FontId = keyof typeof fonts;

export const limits = {
  fontSize: [10, 160],
  lineHeight: [80, 240],
  width: [48, 2400],
  height: [48, 1400],
  x: [-1600, 1600],
  y: [-1600, 1600],
  focalX: [0, 100],
  focalY: [0, 100],
} as const;

export const maxTextLength = 1200;
export const maxDocBytes = 65536;

const allowedProps = {
  text: ["width", "x", "y", "fontSize", "lineHeight", "align", "font", "color", "fontStyle"],
  image: ["width", "height", "x", "y", "fit", "focalX", "focalY"],
  background: ["fit", "focalX", "focalY"],
} as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isSafeImageUrl(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 600) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch {
    return false;
  }
}

function parseRule(kind: keyof typeof allowedProps, input: unknown): Rule | null {
  if (!isRecord(input)) return null;
  const rule: Record<string, unknown> = {};
  for (const [property, setting] of Object.entries(input)) {
    if (!(allowedProps[kind] as readonly string[]).includes(property)) return null;
    if (property === "color") {
      if (typeof setting !== "string" || !/^#[0-9a-f]{6}$/i.test(setting)) return null;
    } else if (property === "fontStyle") {
      if (setting !== "normal" && setting !== "italic") return null;
    } else if (property === "font") {
      if (typeof setting !== "string" || !Object.hasOwn(fonts, setting)) return null;
    } else if (property === "fit") {
      if (setting !== "cover" && setting !== "contain") return null;
    } else if (property === "align") {
      if (setting !== "left" && setting !== "center" && setting !== "right") return null;
    } else {
      const range = limits[property as keyof typeof limits];
      if (typeof setting !== "number" || !Number.isInteger(setting)) return null;
      if (setting < range[0] || setting > range[1]) return null;
    }
    rule[property] = setting;
  }
  return rule as Rule;
}

/** Valida y normaliza un documento. Devuelve null si algo no es válido. */
export function parseDoc(input: unknown): SiteDoc | null {
  if (!isRecord(input) || input.v !== 1) return null;
  if (JSON.stringify(input).length > maxDocBytes) return null;

  const layout: Layout = {};
  if (!isRecord(input.layout)) return null;
  for (const [key, byDevice] of Object.entries(input.layout)) {
    const element = elementByKey.get(key);
    if (!element || !isRecord(byDevice)) return null;
    const parsed: Partial<Record<Device, Rule>> = {};
    for (const [device, rule] of Object.entries(byDevice)) {
      if (!(devices as readonly string[]).includes(device)) return null;
      const clean = parseRule(element.kind, rule);
      if (!clean) return null;
      if (Object.keys(clean).length) parsed[device as Device] = clean;
    }
    if (Object.keys(parsed).length) layout[key] = parsed;
  }

  const text: SiteDoc["text"] = {};
  if (!isRecord(input.text)) return null;
  for (const [locale, entries] of Object.entries(input.text)) {
    if (!(locales as readonly string[]).includes(locale) || !isRecord(entries)) return null;
    const clean: Record<string, string> = {};
    for (const [key, value] of Object.entries(entries)) {
      if (elementByKey.get(key)?.kind !== "text" || typeof value !== "string") return null;
      if (value.length > maxTextLength) return null;
      if (value.trim()) clean[key] = value;
    }
    if (Object.keys(clean).length) text[locale as SiteLocale] = clean;
  }

  const images: Record<string, string> = {};
  if (!isRecord(input.images)) return null;
  for (const [key, value] of Object.entries(input.images)) {
    if (elementByKey.get(key)?.kind === "text" || !elementByKey.has(key)) return null;
    if (value === "") continue;
    if (!isSafeImageUrl(value)) return null;
    images[key] = value;
  }

  return { v: 1, layout, text, images };
}

/** Los valores vacíos heredan: tablet del computador y móvil de tablet. */
export function effective(layout: Layout, key: string, device: Device): Rule {
  return {
    ...layout[key]?.desktop,
    ...(device !== "desktop" ? layout[key]?.tablet : {}),
    ...(device === "mobile" ? layout[key]?.mobile : {}),
  };
}

function declarationsFor(kind: string, r: Rule): string[] {
  const d: string[] = [];
  if (kind === "background") {
    if (r.fit) d.push(`background-size:${r.fit}`, "background-repeat:no-repeat");
    if (r.focalX !== undefined || r.focalY !== undefined)
      d.push(`background-position:${r.focalX ?? 50}% ${r.focalY ?? 50}%`);
    return d;
  }
  if (r.width !== undefined) d.push(`width:${r.width}px`, "max-width:100%");
  if (r.height !== undefined) d.push(`height:${r.height}px`, "min-height:0");
  if (r.x !== undefined || r.y !== undefined) d.push(`translate:${r.x ?? 0}px ${r.y ?? 0}px`);
  if (kind === "text") {
    if (r.fontSize !== undefined) d.push(`font-size:${r.fontSize}px`);
    if (r.lineHeight !== undefined) d.push(`line-height:${r.lineHeight / 100}`);
    if (r.font) d.push(`font-family:${fonts[r.font]}`);
    if (r.color) d.push(`color:${r.color}`);
    if (r.fontStyle) d.push(`font-style:${r.fontStyle}`);
    if (r.align) d.push(`text-align:${r.align}`);
  }
  return d;
}

/**
 * CSS generado únicamente para claves declaradas. Las reglas de tablet se activan
 * hasta 1100 px y las de móvil hasta 700 px; cada nivel hereda del anterior.
 */
export function designCSS(layout: Layout): string {
  const chunks: Record<Device, string[]> = { desktop: [], tablet: [], mobile: [] };
  for (const [key, byDevice] of Object.entries(layout)) {
    const element = elementByKey.get(key);
    if (!element || !/^[a-z0-9.]+$/.test(key)) continue;
    const selector = `[data-site-design] [data-design-key="${key}"]`;
    for (const device of devices) {
      if (!byDevice[device]) continue;
      const declarations = declarationsFor(element.kind, effective(layout, key, device));
      if (declarations.length)
        chunks[device].push(`${selector}{${declarations.map((x) => `${x}!important`).join(";")}}`);
      if (element.kind === "image") {
        const r = effective(layout, key, device);
        if (r.fit || r.focalX !== undefined || r.focalY !== undefined)
          chunks[device].push(
            `${selector} img{${r.fit ? `object-fit:${r.fit}!important;` : ""}${
              r.focalX !== undefined || r.focalY !== undefined
                ? `object-position:${r.focalX ?? 50}% ${r.focalY ?? 50}%!important;`
                : ""
            }}`,
          );
      }
    }
  }
  return (
    chunks.desktop.join("") +
    `@media(max-width:1100px){${chunks.tablet.join("")}}@media(max-width:700px){${chunks.mobile.join("")}}`
  );
}

type Messages = Record<string, unknown>;

/** Devuelve una copia de los mensajes con los textos propios aplicados. */
export function applyTextOverrides(messages: Messages, overrides: Record<string, string> | undefined): Messages {
  if (!overrides || !Object.keys(overrides).length) return messages;
  const root: Messages = { ...messages };
  for (const [path, value] of Object.entries(overrides)) {
    const parts = path.split(".");
    const parents: Messages[] = [];
    let cursor = root;
    for (const part of parts.slice(0, -1)) {
      const next = cursor[part];
      if (!isRecord(next)) break;
      cursor[part] = { ...next };
      cursor = cursor[part] as Messages;
      parents.push(cursor);
    }
    if (parents.length === parts.length - 1) cursor[parts[parts.length - 1]] = value;
  }
  return root;
}

export function imageSource(doc: SiteDoc, key: string, fallback: string): string {
  return doc.images[key] ?? fallback;
}
