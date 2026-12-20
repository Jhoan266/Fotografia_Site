import { designByKey } from "./design";
import { studioEntries } from "./pages";
import type { Values } from "./schema";

/** Módulos con textos editables que se ven en la portada. */
export const textModules = ["hero", "services", "portfolio", "experience", "about", "process", "contact", "nav", "footer", "channels"] as const;
export type Lookup = Record<string, Values>;
export type Region = "nav" | "footer" | undefined;

/** Página del estudio desde la que se ajusta un elemento seleccionable de la portada. */
export function moduleOfElement(key: string): string | undefined {
  if (key === "header.icon") return "nav";
  const element = designByKey.get(key);
  return element ? studioEntries.find((entry) => entry.appearance?.includes(element.section))?.key : undefined;
}

const aliases: Record<string, string> = {
  "hero.eyebrow": "brand",
  "hero.title": "tagline",
  "hero.description": "subtitle",
  "services.item1": "items.weddings.title",
  "services.item2": "items.sessions.title",
  "services.item3": "items.book.title",
  "experience.label": "privateLabel",
  "experience.title": "privateTitle",
  "experience.body": "privateBody",
  "footer.note": "placeholder",
  "services.body1": "items.weddings.body",
  "services.body2": "items.sessions.body",
  "services.body3": "items.book.body",
  "experience.bullet1": "private",
  "experience.bullet2": "proofing",
  "experience.bullet3": "delivery",
  "experience.note": "private",
  "hero.cta": "ctaWhatsapp",
  "hero.ctaPortfolio": "ctaPortfolio",
};

/** Campo de texto que corresponde a un elemento de diseño dentro de los valores de su módulo. */
export function textFieldOf(key: string, values: Values): string | undefined {
  const path = aliases[key] ?? key.slice(key.indexOf(".") + 1);
  return Object.hasOwn(values, path) ? path : undefined;
}

const clean = (text: string) => text.replace(/\s+/g, " ").trim();

/**
 * Busca a qué campo de texto pertenece lo que se ha pulsado en la portada, entre todos los módulos.
 * Prefiere el módulo que corresponde a la zona pulsada (menú o pie), después la página actual,
 * primero por coincidencia exacta y después por contenido, eligiendo el texto más largo.
 */
export function findTextTarget(lookup: Lookup, needle: string, current: string, region?: Region): { module: string; field: string } | undefined {
  const wanted = clean(needle);
  if (!wanted) return undefined;
  const order = [...new Set([...(region === "nav" ? ["nav"] : region === "footer" ? ["footer"] : []), current, ...textModules])];
  for (const mode of ["exact", "contains"] as const) {
    for (const name of order) {
      let best: { field: string; length: number } | undefined;
      for (const [field, raw] of Object.entries(lookup[name] ?? {})) {
        if (typeof raw !== "string") continue;
        const value = clean(raw);
        const matches = mode === "exact" ? value === wanted && value.length > 0 : value.length > 3 && wanted.includes(value);
        if (matches && (!best || value.length > best.length)) best = { field, length: value.length };
      }
      if (best) return { module: name, field: best.field };
    }
  }
  return undefined;
}
