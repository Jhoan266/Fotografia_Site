import es from "../../../messages/es.json";
import en from "../../../messages/en.json";
import fr from "../../../messages/fr.json";
import { brand, heroImage, aboutImage, gallery } from "@/lib/content";
import { independentPhotos, layoutFromValue, maxLayoutLength } from "./design";
import { isGlobalFont } from "./fonts";
import { isPalette, paletteIssues } from "../palette/palette";
import { roleDefaults } from "../palette/roles";

export const locales = ["es", "en", "fr"] as const;
export const modules = [
  ["hero", "Inicio"],
  ["services", "Servicios"],
  ["portfolio", "Portafolio"],
  ["about", "Sobre mí"],
  ["process", "Proceso"],
  ["experience", "Galería privada"],
  ["contact", "Contacto"],
  ["nav", "Navegación"],
  ["footer", "Pie de página"],
  ["meta", "SEO"],
  ["media", "Imágenes"],
  ["channels", "Canales"],
  ["design", "Tipografía"],
  ["layout", "Diseño visual"],
  ["palette", "Paleta de colores"],
  ["launch", "Publicación del sitio"],
] as const;
export type ModuleKey = (typeof modules)[number][0];
export const portfolioTemplates = [
  ["masonry", "Mosaico clásico", "Columnas con fotos de distinta altura."],
  ["grid", "Cuadrícula", "Todas las fotos del mismo tamaño."],
  ["editorial", "Editorial", "Una foto grande y dos pequeñas, en repetición."],
  ["wall", "Muro compacto", "Composición compacta con fotos altas y anchas."],
  ["feature", "Destacada", "Una portada ancha y debajo las miniaturas."],
  ["strip", "Cinta", "Una fila que se desliza horizontalmente."],
] as const;
export const experienceFields = ["privateLabel", "privateTitle", "privateBody", "yourStory", "private", "proofing", "delivery"] as const;
export const whatsappMessages = {
  es: brand.whatsappMessage,
  en: "Hello Vera, I would like to book a session.",
  fr: "Bonjour Vera, j'aimerais réserver une séance.",
} as const;
export const photoShapes = [["normal", "Normal"], ["tall", "Alta"], ["wide", "Ancha"]] as const;
export type Values = Record<string, string>;
const inheritedPhotoBase = Object.fromEntries(
  [...Object.keys(independentPhotos), "logo"].flatMap((key) => [[key + "Image", ""], [key + "Alt", ""]]),
);
const altVariants = Object.fromEntries(
  [...Object.keys(independentPhotos), "logo", "hero", "about", ...gallery.map(({ id }) => id)].flatMap((key) => [[key + "AltEn", ""], [key + "AltFr", ""]]),
);
const inheritedPhotoDefaults: Record<string, string> = { ...inheritedPhotoBase, ...altVariants };

function flatten(value: unknown, prefix = ""): Values {
  if (typeof value === "string") return { [prefix]: value };
  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>).flatMap(([key, child]) =>
      Object.entries(flatten(child, prefix ? prefix + "." + key : key)),
    ),
  );
}

/**
 * Símbolos y números decorativos (flechas, corazones, numeración…). Son texto editable como cualquier otro
 * y pueden quedar vacíos para ocultarlos. Los documentos guardados antes de existir se completan solos.
 */
export const glyphDefaults: Partial<Record<ModuleKey, Values>> = {
  hero: { ctaWhatsappIcon: "↗", ctaPortfolioIcon: "↓", leftNumber: "01", rightNumber: "02" },
  nav: { icon: "↗" },
  services: { icon: "↗", number1: "01", number2: "02", number3: "03" },
  portfolio: { icon: "↗" },
  experience: {
    browserDots: "●●●", browserIcon: "⌁", heart1: "♡", heart2: "♥", heart3: "♡", noteIcon: "✓",
    number1: "01", number2: "02", number3: "03", ctaIcon: "↗",
  },
  process: { "steps.1.number": "01", "steps.2.number": "02", "steps.3.number": "03", "steps.4.number": "04" },
  contact: { ctaIcon: "↗" },
  about: { monogram: "VS" },
  footer: { icon: "↗" },
};
const isGlyph = (module: ModuleKey, key: string) => Object.hasOwn(glyphDefaults[module] ?? {}, key);

export function defaults(locale: string, module: ModuleKey): Values {
  return { ...baseDefaults(locale, module), ...glyphDefaults[module] };
}

function baseDefaults(locale: string, module: ModuleKey): Values {
  if (module === "launch")
    return {
      publicMode: "live",
      comingSoon: "Próximamente",
      contactEnabled: "true",
    };
  if (module === "media")
    return {
      ...inheritedPhotoDefaults,
      heroImage,
      heroAlt: "Fotografía de portada",
      aboutImage,
      aboutAlt: "Retrato de la fotógrafa",
      ...Object.fromEntries(
        gallery.flatMap((item) => [
          [item.id + "Image", item.src],
          [item.id + "Alt", item.alt],
          [item.id + "Span", item.span],
        ]),
      ),
    };
  if (module === "channels")
    return {
      email: brand.email,
      whatsapp: brand.whatsapp,
      whatsappMessage: whatsappMessages[locale as keyof typeof whatsappMessages] ?? brand.whatsappMessage,
    };
  if (module === "design")
    return { displayFont: "inherit", bodyFont: "inherit" };
  if (module === "layout") return { layout: "{}" };
  if (module === "palette") return { ...roleDefaults };
  const messages = locale === "en" ? en : locale === "fr" ? fr : es;
  if (module === "nav") return Object.fromEntries(
    ["services", "portfolio", "about", "process", "contact", "clientArea", "whatsapp"].map(key =>
      [key, messages.nav[key as keyof typeof messages.nav]]));
  if (module === "portfolio") return { ...flatten(messages.portfolio), template: "masonry" };
  if (module === "experience") return Object.fromEntries(
    experienceFields.map(key => [key, messages.visualRefresh[key as keyof typeof messages.visualRefresh]]));
  return flatten(messages[module]);
}

/** Completa con valores originales los campos añadidos después de guardar un documento. */
export function normalizeValues(module: ModuleKey, input: unknown, previous?: unknown): unknown {
  const result = normalizeBase(module, input, previous);
  const glyphs = glyphDefaults[module];
  if (!glyphs || !result || typeof result !== "object" || Array.isArray(result)) return result;
  return { ...glyphs, ...(result as Values) };
}

function normalizeBase(module: ModuleKey, input: unknown, previous?: unknown): unknown {
  if (!input || typeof input !== "object" || Array.isArray(input)) return input;
  const values = input as Values;
  const existing = previous && typeof previous === "object" && !Array.isArray(previous) ? previous as Values : {};
  if (module === "portfolio" && !Object.hasOwn(values, "template")) {
    return { ...values, template: existing.template ?? "masonry" };
  }
  if (module === "media") {
    const defaultsByPhoto = Object.fromEntries(gallery.map((item) => [item.id + "Span", item.span]));
    const additions = { ...inheritedPhotoDefaults, ...defaultsByPhoto };
    for (const key of Object.keys(additions)) {
      if (Object.hasOwn(existing, key)) additions[key] = existing[key];
    }
    return { ...additions, ...values };
  }
  return input;
}

/** Fotos, logo, diseño visual, tipografía y paleta son iguales en todos los idiomas: se guardan bajo "es". */
export const globalModules: readonly ModuleKey[] = ["media", "layout", "design", "palette"];
export const globalLocale = "es";
export function dataLocale(locale: string, module: ModuleKey): string {
  return globalModules.includes(module) ? globalLocale : locale;
}

export function isModule(value: string): value is ModuleKey {
  return modules.some(([key]) => key === value);
}

export function validateValues(
  locale: string,
  module: ModuleKey,
  input: unknown,
): input is Values {
  if (!input || typeof input !== "object" || Array.isArray(input)) return false;
  const values = input as Values;
  const expected = Object.keys(defaults(locale, module));
  if (Object.keys(values).length !== expected.length) return false;
  return expected.every((key) => {
    const value = values[key];
    if (module === "media" && Object.hasOwn(inheritedPhotoDefaults, key) && value === "") return true;
    if (module === "footer" && key === "placeholder" && typeof value === "string" && value.length <= 4000) return true;
    if (isGlyph(module, key) && typeof value === "string" && value.length <= 40) return true;
    if (
      typeof value !== "string" ||
      !value.trim() ||
      value.length > (module === "layout" ? maxLayoutLength : 4000)
    )
      return false;
    if (module === "layout") return layoutFromValue(value) !== null;
    if (module === "palette")
      return isPalette(values) && !paletteIssues(values as never).some((i) => i.blocking);
    if (module === "launch" && key === "publicMode")
      return ["live", "coming-soon"].includes(value);
    if (module === "launch" && key === "contactEnabled")
      return ["true", "false"].includes(value);
    if (module === "design") return isGlobalFont(value);
    if (module === "portfolio" && key === "template")
      return portfolioTemplates.some(([id]) => id === value);
    if (module === "media" && /^g[0-9]+Span$/.test(key))
      return photoShapes.some(([id]) => id === value);
    if (module === "media" && key.endsWith("Image")) {
      if (/^\/api\/editorial\/assets\/[a-z0-9-]+$/i.test(value)) return true;
      try {
        return new URL(value).protocol === "https:";
      } catch {
        return false;
      }
    }
    if (module === "channels" && key === "email")
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
    if (module === "channels" && key === "whatsapp")
      return /^[0-9]{8,15}$/.test(value);
    if (!["media", "channels", "launch"].includes(module) && /[{}]/.test(value))
      return false;
    return true;
  });
}

export function expand(values: Values): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [path, value] of Object.entries(values)) {
    const parts = path.split(".");
    let target = result;
    for (const part of parts.slice(0, -1)) {
      target[part] ??= {};
      target = target[part] as Record<string, unknown>;
    }
    target[parts.at(-1)!] = value;
  }
  return result;
}

const fieldNames: Record<string, string> = {
  location: "Ubicación",
  brand: "Nombre de la marca",
  specialty: "Especialidad",
  tagline: "Frase principal",
  subtitle: "Texto de presentación",
  title: "Título",
  label: "Texto de sección",
  body: "Descripción",
  cta: "Texto del botón",
  ctaWhatsapp: "Botón de contacto",
  ctaPortfolio: "Botón de portafolio",
  services: "Servicios",
  portfolio: "Portafolio",
  about: "Sobre mí",
  process: "Proceso",
  contact: "Contacto",
  clientArea: "Acceso de clientes",
  whatsapp: "WhatsApp",
  sessions: "Sesiones",
  logout: "Salir",
  admin: "Administración",
  clients: "Clientes",
  projects: "Proyectos",
  panel: "Panel",
  all: "Todas",
  weddings: "Bodas",
  book: "Book",
  rights: "Derechos",
  placeholder: "Texto adicional",
  description: "Descripción para buscadores",
  email: "Correo de contacto",
  whatsappMessage: "Mensaje inicial de WhatsApp",
  ctaWhatsappIcon: "Símbolo del botón de WhatsApp",
  ctaPortfolioIcon: "Símbolo de Ver portafolio",
  leftNumber: "Número de la foto izquierda",
  rightNumber: "Número de la foto derecha",
  icon: "Símbolo (flecha)",
  number1: "Número 1",
  number2: "Número 2",
  number3: "Número 3",
  number: "Número",
  browserDots: "Puntos de la ventana",
  browserIcon: "Icono de la ventana",
  heart1: "Corazón de la foto 1",
  heart2: "Corazón de la foto 2",
  heart3: "Corazón de la foto 3",
  noteIcon: "Símbolo de la etiqueta flotante",
  ctaIcon: "Símbolo del botón",
  monogram: "Iniciales sobre la foto",
  privateLabel: "Etiqueta de la sección",
  privateTitle: "Título de la sección",
  privateBody: "Descripción de la sección",
  yourStory: "Frase sobre la foto",
  private: "Punto 1 (también en la nota de la galería)",
  proofing: "Punto 2",
  delivery: "Punto 3",
  logoImage: "Logo",
  logoAlt: "Texto alternativo del logo",
  heroImage: "Imagen de portada",
  template: "Disposición de las fotos",
  heroAlt: "Texto alternativo de portada",
  aboutImage: "Imagen de Sobre mí",
  aboutAlt: "Texto alternativo de Sobre mí",
  displayFont: "Tipografía de títulos",
  bodyFont: "Tipografía del texto",
  publicMode: "Modo público",
  comingSoon: "Mensaje de Próximamente",
  contactEnabled: "Contacto habilitado",
};
export function fieldLabel(key: string) {
  return key
    .split(".")
    .map(
      (part) =>
        fieldNames[part] ??
        (/^g[0-9]+Span$/.test(part)
          ? "Forma de la foto " + part.match(/[0-9]+/)?.[0]
          : /^g[0-9]+Image$/.test(part)
          ? "Imagen " + part.match(/[0-9]+/)?.[0]
          : /^g[0-9]+Alt$/.test(part)
            ? "Texto alternativo " + part.match(/[0-9]+/)?.[0]
            : part === "items"
              ? "Servicios"
              : part === "steps"
                ? "Pasos"
                : part),
    )
    .join(" · ");
}
