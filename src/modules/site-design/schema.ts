/** Elementos de la portada que el fotógrafo puede editar. Sin CSS, HTML ni selectores libres. */
export const locales = ["es", "en", "fr"] as const;
export type SiteLocale = (typeof locales)[number];
export type ElementKind = "text" | "image" | "background";
export type SectionId =
  | "hero"
  | "services"
  | "portfolio"
  | "about"
  | "process"
  | "contact";

export type SiteElement = {
  key: string;
  kind: ElementKind;
  section: SectionId;
  /** Texto: ruta en messages/*.json. Imagen: valor predeterminado (URL). */
  source: string;
};

const text = (section: SectionId, key: string): SiteElement => ({
  key,
  kind: "text",
  section,
  source: key,
});

export const siteElements: SiteElement[] = [
  text("hero", "hero.location"),
  text("hero", "hero.brand"),
  text("hero", "hero.specialty"),
  text("hero", "hero.tagline"),
  text("hero", "hero.subtitle"),
  {
    key: "hero.image",
    kind: "background",
    section: "hero",
    source:
      "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=2400&q=80",
  },
  text("services", "services.label"),
  text("services", "services.title"),
  ...(["weddings", "sessions", "book"] as const).flatMap((item) => [
    text("services", `services.items.${item}.title`),
    text("services", `services.items.${item}.body`),
  ]),
  text("portfolio", "portfolio.label"),
  text("portfolio", "portfolio.title"),
  text("about", "about.label"),
  text("about", "about.title"),
  text("about", "about.body"),
  {
    key: "about.image",
    kind: "image",
    section: "about",
    source:
      "https://images.unsplash.com/photo-1554048612-b6a482bc67e5?auto=format&fit=crop&w=1400&q=80",
  },
  text("process", "process.label"),
  text("process", "process.title"),
  ...(["1", "2", "3", "4"] as const).flatMap((step) => [
    text("process", `process.steps.${step}.title`),
    text("process", `process.steps.${step}.body`),
  ]),
  text("contact", "contact.label"),
  text("contact", "contact.title"),
  text("contact", "contact.body"),
];

export const elementByKey: ReadonlyMap<string, SiteElement> = new Map(
  siteElements.map((element) => [element.key, element]),
);

export const sections: SectionId[] = [
  "hero",
  "services",
  "portfolio",
  "about",
  "process",
  "contact",
];

export const imageDefaults: Record<string, string> = Object.fromEntries(
  siteElements.filter((e) => e.kind !== "text").map((e) => [e.key, e.source]),
);
