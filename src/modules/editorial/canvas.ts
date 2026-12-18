import { designByKey, designElements } from "./design";
import { defaults, isModule, type ModuleKey } from "./schema";

type ContentField = { module: ModuleKey; field: string };
export type CanvasSelection = { module: ModuleKey; key?: string; content?: ContentField };

const aliases: Record<string, ContentField> = {
  "hero.eyebrow": { module: "hero", field: "brand" },
  "hero.title": { module: "hero", field: "tagline" },
  "hero.description": { module: "hero", field: "subtitle" },
  "hero.cta": { module: "hero", field: "ctaWhatsapp" },
  "experience.label": { module: "experience", field: "privateLabel" },
  "experience.title": { module: "experience", field: "privateTitle" },
  "experience.body": { module: "experience", field: "privateBody" },
  "experience.cta": { module: "nav", field: "clientArea" },
  "services.item1": { module: "services", field: "items.weddings.title" },
  "services.item2": { module: "services", field: "items.sessions.title" },
  "services.item3": { module: "services", field: "items.book.title" },
  "footer.note": { module: "footer", field: "placeholder" },
};

export function canvasSelection(locale: string, key: unknown, path: unknown): CanvasSelection | undefined {
  const element = typeof key === "string" ? designByKey.get(key) : undefined;
  if (element) {
    const field = aliases[element.key] ?? { module: element.section, field: element.key.slice(element.key.indexOf(".") + 1) };
    const content = element.kind !== "image" && Object.hasOwn(defaults(locale, field.module), field.field) ? field : undefined;
    return { module: element.section, key: element.key, content };
  }
  if (typeof path !== "string") return;
  const dot = path.indexOf(".");
  const moduleKey = path.slice(0, dot);
  const field = path.slice(dot + 1);
  if (dot > 0 && isModule(moduleKey) && Object.hasOwn(defaults(locale, moduleKey), field)) {
    return { module: moduleKey, content: { module: moduleKey, field } };
  }
}

export function selectionPath(selection: CanvasSelection) {
  return selection.content && `${selection.content.module}.${selection.content.field}`;
}

export function selectionId(selection: CanvasSelection) {
  return selection.key ?? selectionPath(selection) ?? selection.module;
}

export function moduleElements(locale: string, module: ModuleKey): CanvasSelection[] {
  const elements = designElements.filter((element) => element.section === module);
  const selections = elements.map((element) => canvasSelection(locale, element.key, undefined)!);
  const repeatedContent = ["hero.brand", "experience.privateLabel"];
  const fields = Object.keys(defaults(locale, module))
    .filter((field) => module !== "media" || field.endsWith("Image"))
    .filter((field) => repeatedContent.includes(`${module}.${field}`) || !selections.some((selection) => selectionPath(selection) === `${module}.${field}`))
    .map((field) => ({ module, content: { module, field } }));
  return [...selections, ...fields];
}
