import { gallery } from "@/lib/content";
import { fontFaces, fontFamily, isFont, type FontId } from "./fonts";

/**
 * Diseño visual por elemento. El diseño es un campo estructurado más del estudio
 * (módulo "layout"): sin CSS, HTML ni selectores libres. Solo claves declaradas aquí.
 */
export type Device = "desktop" | "tablet" | "mobile";
export const devices: readonly Device[] = ["desktop", "tablet", "mobile"];
export const deviceWidth: Record<Device, number> = { desktop: 1440, tablet: 820, mobile: 390 };
export type ElementKind = "text" | "image" | "button";
export type Section = "hero" | "services" | "portfolio" | "experience" | "about" | "process" | "contact" | "footer";

export type Rule = Partial<
  Record<"fontSize" | "lineHeight" | "width" | "height" | "x" | "y" | "focalX" | "focalY", number>
> & {
  font?: FontId;
  weight?: "normal" | "bold";
  color?: string;
  background?: string;
  fontStyle?: "normal" | "italic";
  align?: "left" | "center" | "right";
  fit?: "cover" | "contain";
};
export type Layout = Record<string, Partial<Record<Device, Rule>>>;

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

export type DesignElement = { key: string; kind: ElementKind; section: Section; label: string };
const text = (section: Section, key: string, label: string): DesignElement => ({ key, kind: "text", section, label });
const button = (section: Section, key: string, label: string): DesignElement => ({ key, kind: "button", section, label });
const image = (section: Section, key: string, label: string): DesignElement => ({ key, kind: "image", section, label });

export const designElements: DesignElement[] = [
  text("hero", "hero.eyebrow", "Marca y ubicación"),
  text("hero", "hero.title", "Título principal"),
  text("hero", "hero.description", "Texto de presentación"),
  image("hero", "header.logo", "Logo (encabezado y pie)"),
  button("hero", "hero.cta", "Botón de WhatsApp"),
  text("hero", "hero.ctaPortfolio", "Enlace Ver portafolio"),
  image("hero", "hero.imageLeft", "Fotografía izquierda"),
  image("hero", "hero.image", "Fotografía principal"),
  image("hero", "hero.imageRight", "Fotografía derecha"),
  text("services", "services.label", "Etiqueta de Servicios"),
  text("services", "services.title", "Título de Servicios"),
  image("services", "services.image1", "Servicio 1 · fotografía"),
  text("services", "services.item1", "Servicio 1 · título"),
  text("services", "services.body1", "Servicio 1 · descripción"),
  image("services", "services.image2", "Servicio 2 · fotografía"),
  text("services", "services.item2", "Servicio 2 · título"),
  text("services", "services.body2", "Servicio 2 · descripción"),
  image("services", "services.image3", "Servicio 3 · fotografía"),
  text("services", "services.item3", "Servicio 3 · título"),
  text("services", "services.body3", "Servicio 3 · descripción"),
  text("portfolio", "portfolio.label", "Etiqueta de Portafolio"),
  text("portfolio", "portfolio.title", "Título de Portafolio"),
  ...gallery.map((item, index) => image("portfolio", `portfolio.${item.id}`, `Foto ${index + 1} del Portafolio`)),
  text("experience", "experience.label", "Etiqueta de Galería privada"),
  text("experience", "experience.title", "Título de Galería privada"),
  text("experience", "experience.body", "Texto de Galería privada"),
  text("experience", "experience.yourStory", "Título de la vista previa"),
  ...["1", "2", "3"].map((n) => text("experience", `experience.bullet${n}`, `Punto ${n} de la lista`)),
  button("experience", "experience.cta", "Botón de acceso de clientes"),
  image("experience", "experience.cover", "Vista previa · foto grande"),
  ...["1", "2", "3"].map((n) => image("experience", `experience.photo${n}`, `Vista previa · foto ${n}`)),
  text("experience", "experience.note", "Etiqueta flotante de la vista previa"),
  image("about", "about.image", "Fotografía de Sobre mí"),
  text("about", "about.label", "Etiqueta de Sobre mí"),
  text("about", "about.title", "Título de Sobre mí"),
  text("about", "about.body", "Texto de Sobre mí"),
  text("process", "process.label", "Etiqueta de Proceso"),
  text("process", "process.title", "Título de Proceso"),
  text("contact", "contact.label", "Etiqueta de Contacto"),
  text("contact", "contact.title", "Título de Contacto"),
  text("contact", "contact.body", "Texto de Contacto"),
  image("contact", "contact.image", "Fotografía de Contacto"),
  button("contact", "contact.cta", "Botón de WhatsApp de Contacto"),
  image("footer", "footer.logo", "Logo del pie"),
  text("footer", "footer.rights", "Derechos de autor"),
  text("footer", "footer.note", "Texto adicional del pie"),
  text("hero", "hero.ctaWhatsappIcon", "Símbolo del botón de WhatsApp"),
  text("hero", "hero.ctaPortfolioIcon", "Símbolo de Ver portafolio"),
  text("hero", "hero.leftNumber", "Número de la foto izquierda"),
  text("hero", "hero.rightNumber", "Número de la foto derecha"),
  text("hero", "header.icon", "Flecha de Área de clientes (menú)"),
  text("services", "services.icon", "Flecha de los servicios"),
  ...["1", "2", "3"].map((n) => text("services", `services.number${n}`, `Servicio ${n} · número`)),
  text("portfolio", "portfolio.icon", "Flecha de las fotos del portafolio"),
  text("experience", "experience.browserDots", "Puntos de la ventana"),
  text("experience", "experience.browserIcon", "Icono de la ventana"),
  ...["1", "2", "3"].map((n) => text("experience", `experience.heart${n}`, `Corazón de la foto ${n}`)),
  text("experience", "experience.noteIcon", "Símbolo de la etiqueta flotante"),
  ...["1", "2", "3"].map((n) => text("experience", `experience.number${n}`, `Punto ${n} · número`)),
  text("experience", "experience.ctaIcon", "Flecha del botón de acceso"),
  text("about", "about.monogram", "Iniciales sobre la foto"),
  text("contact", "contact.ctaIcon", "Flecha del botón de WhatsApp de Contacto"),
  text("footer", "footer.icon", "Flecha de Área de clientes (pie)"),
  ...["1", "2", "3", "4"].map((n) => text("process", `process.steps.${n}.number`, `Paso ${n} · número`)),
  ...["1", "2", "3", "4"].flatMap((step) => [
    text("process", `process.steps.${step}.title`, `Paso ${step} · título`),
    text("process", `process.steps.${step}.body`, `Paso ${step} · descripción`),
  ]),
];
export const independentPhotos = {
  heroLeft: "g1",
  heroRight: "g5",
  service1: "g1",
  service2: "g3",
  service3: "g5",
  contact: "g4",
  experienceCover: "g1",
  experience1: "g3",
  experience2: "g5",
  experience3: "g4",
} as const;

export const imageFields: Readonly<Record<string, string>> = {
  "header.logo": "logo",
  "footer.logo": "logo",
  "hero.imageLeft": "heroLeft",
  "hero.image": "hero",
  "hero.imageRight": "heroRight",
  "services.image1": "service1",
  "services.image2": "service2",
  "services.image3": "service3",
  "about.image": "about",
  "contact.image": "contact",
  "experience.cover": "experienceCover",
  "experience.photo1": "experience1",
  "experience.photo2": "experience2",
  "experience.photo3": "experience3",
  ...Object.fromEntries(gallery.map(({ id }) => [`portfolio.${id}`, id])),
};

export function photoValue(media: Record<string, string>, photo: string, field: "Image" | "Alt") {
  const fallback = independentPhotos[photo as keyof typeof independentPhotos];
  return media[photo + field] || (fallback ? media[fallback + field] : "");
}

/** Traducciones de los textos alternativos originales; solo se usan si el texto en español no se ha cambiado. */
export const altTranslations: Readonly<Record<string, { en: string; fr: string }>> = {
  "Pareja en boda al atardecer": { en: "Couple at a wedding at sunset", fr: "Couple lors d'un mariage au coucher du soleil" },
  "Retrato editorial en estudio": { en: "Editorial portrait in the studio", fr: "Portrait éditorial en studio" },
  "Sesión de pareja en la ciudad": { en: "Couple session in the city", fr: "Séance de couple en ville" },
  "Detalle de anillos": { en: "Detail of wedding rings", fr: "Détail des alliances" },
  "Book profesional lifestyle": { en: "Professional lifestyle portfolio", fr: "Book professionnel lifestyle" },
  "Sesión outdoor con luz natural": { en: "Outdoor session in natural light", fr: "Séance en extérieur à la lumière naturelle" },
  "Novios bailando": { en: "Newlyweds dancing", fr: "Jeunes mariés qui dansent" },
  "Retrato lifestyle": { en: "Lifestyle portrait", fr: "Portrait lifestyle" },
  "Fotografía de portada": { en: "Cover photograph", fr: "Photographie de couverture" },
  "Retrato de la fotógrafa": { en: "Portrait of the photographer", fr: "Portrait de la photographe" },
};

/** Cada foto tiene un texto alternativo base (español) y variantes opcionales en inglés (…AltEn) y francés (…AltFr). */
export function localizeMedia(media: Record<string, string>, locale: string): Record<string, string> {
  const suffix = locale === "en" ? "En" : locale === "fr" ? "Fr" : "";
  if (!suffix) return media;
  const out = { ...media };
  for (const key of Object.keys(media)) {
    if (!key.endsWith("Alt")) continue;
    const own = media[key + suffix];
    const builtIn = altTranslations[media[key]];
    if (own) out[key] = own;
    else if (builtIn) out[key] = locale === "en" ? builtIn.en : builtIn.fr;
  }
  return out;
}

export const designByKey: ReadonlyMap<string, DesignElement> = new Map(designElements.map((e) => [e.key, e]));
export const sectionLabels: Record<Section, string> = {
  hero: "Inicio",
  services: "Servicios",
  portfolio: "Portafolio",
  experience: "Galería privada",
  about: "Sobre mí",
  process: "Proceso",
  contact: "Contacto",
  footer: "Pie de página",
};

export const maxLayoutLength = 32000;
const allowed = {
  text: ["width", "x", "y", "fontSize", "lineHeight", "align", "font", "color", "fontStyle", "weight"],
  button: ["width", "x", "y", "fontSize", "font", "color", "background", "fontStyle", "weight"],
  image: ["width", "height", "x", "y", "fit", "focalX", "focalY"],
} as const;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** Valida y normaliza. Devuelve null si algo no es válido. */
export function parseLayout(input: unknown): Layout | null {
  if (!isRecord(input) || JSON.stringify(input).length > maxLayoutLength) return null;
  const layout: Layout = {};
  for (const [key, byDevice] of Object.entries(input)) {
    const element = designByKey.get(key);
    if (!element || !isRecord(byDevice)) return null;
    const parsed: Partial<Record<Device, Rule>> = {};
    for (const [device, rule] of Object.entries(byDevice)) {
      if (!(devices as readonly string[]).includes(device) || !isRecord(rule)) return null;
      const clean: Record<string, unknown> = {};
      for (const [property, setting] of Object.entries(rule)) {
        if (!(allowed[element.kind] as readonly string[]).includes(property)) return null;
        if (property === "color" || property === "background") {
          if (typeof setting !== "string" || !/^#[0-9a-f]{6}$/i.test(setting)) return null;
        } else if (property === "fontStyle") {
          if (setting !== "normal" && setting !== "italic") return null;
        } else if (property === "weight") {
          if (setting !== "normal" && setting !== "bold") return null;
        } else if (property === "font") {
          if (!isFont(setting)) return null;
        } else if (property === "fit") {
          if (setting !== "cover" && setting !== "contain") return null;
        } else if (property === "align") {
          if (setting !== "left" && setting !== "center" && setting !== "right") return null;
        } else {
          const range = limits[property as keyof typeof limits];
          if (typeof setting !== "number" || !Number.isInteger(setting)) return null;
          if (setting < range[0] || setting > range[1]) return null;
        }
        clean[property] = setting;
      }
      if (Object.keys(clean).length) parsed[device as Device] = clean as Rule;
    }
    if (Object.keys(parsed).length) layout[key] = parsed;
  }
  return layout;
}

/** El valor guardado en el módulo es un texto JSON. */
export function layoutFromValue(value: string | undefined): Layout | null {
  if (typeof value !== "string" || value.length > maxLayoutLength) return null;
  try {
    return parseLayout(JSON.parse(value));
  } catch {
    return null;
  }
}

/** Los campos vacíos heredan: tablet del computador y móvil de tablet. */
export function effective(layout: Layout, key: string, device: Device): Rule {
  return {
    ...layout[key]?.desktop,
    ...(device !== "desktop" ? layout[key]?.tablet : {}),
    ...(device === "mobile" ? layout[key]?.mobile : {}),
  };
}

function declarations(kind: ElementKind, r: Rule): string[] {
  const d: string[] = [];
  if (r.width !== undefined) d.push(`width:${r.width}px`, "max-width:100%");
  if (r.height !== undefined) d.push(`height:${r.height}px`, "min-height:0");
  if (kind === "image" && r.width !== undefined) d.push(`--design-width:${r.width}px`);
  if (r.x !== undefined || r.y !== undefined) d.push(`translate:${r.x ?? 0}px ${r.y ?? 0}px`);
  if (kind !== "image") {
    if (r.background) d.push(`background-color:${r.background}`);
    if (r.fontSize !== undefined) d.push(`font-size:${r.fontSize}px`);
    if (r.lineHeight !== undefined) d.push(`line-height:${r.lineHeight / 100}`);
    if (r.font) d.push(`font-family:${fontFamily(r.font)}`);
    if (r.weight) d.push(`font-weight:${r.weight}`);
    if (r.color) d.push(`color:${r.color}`);
    if (r.fontStyle) d.push(`font-style:${r.fontStyle}`);
    if (r.align) d.push(`text-align:${r.align}`);
  }
  return d;
}

/** Tablet hasta 1100 px y móvil hasta 700 px; cada nivel hereda del anterior. */
export function designCSS(layout: Layout): string {
  const chunks: Record<Device, string[]> = { desktop: [], tablet: [], mobile: [] };
  for (const [key, byDevice] of Object.entries(layout)) {
    const element = designByKey.get(key);
    if (!element) continue;
    const selector = `#editorial-page [data-design-key="${key}"]`;
    for (const device of devices) {
      if (!byDevice[device]) continue;
      const rule = effective(layout, key, device);
      const list = declarations(element.kind, rule);
      if (list.length) chunks[device].push(`${selector}{${list.map((x) => `${x}!important`).join(";")}}`);
      if (element.kind === "image" && (rule.fit || rule.focalX !== undefined || rule.focalY !== undefined))
        chunks[device].push(
          `${selector}:is(img),${selector} img{${rule.fit ? `object-fit:${rule.fit}!important;` : ""}${
            rule.focalX !== undefined || rule.focalY !== undefined
              ? `object-position:${rule.focalX ?? 50}% ${rule.focalY ?? 50}%!important;`
              : ""
          }}`,
        );
    }
  }
  const faces = fontFaces(Object.values(layout).flatMap((rules) => Object.values(rules).map((rule) => rule.font ?? "")));
  return (
    faces + chunks.desktop.join("") +
    `@media(max-width:1100px){${chunks.tablet.join("")}}@media(max-width:700px){${chunks.mobile.join("")}}`
  );
}

export function sectionsOf(elements: readonly DesignElement[], sections: readonly Section[]): DesignElement[] {
  return elements.filter((e) => sections.includes(e.section));
}
