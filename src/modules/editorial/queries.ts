import { prisma } from "@/lib/prisma";
import { layoutFromValue } from "./design";
import { paletteCSS } from "../palette/palette";
import type { PaletteValues } from "../palette/palette";
import {
  dataLocale,
  defaults,
  expand,
  modules,
  type ModuleKey,
  normalizeValues,
  type Values,
  validateValues,
} from "./schema";

export async function readEditorialModule(
  locale: string,
  module: ModuleKey,
  draft = false,
) {
  locale = dataLocale(locale, module);
  const fallback = defaults(locale, module);
  let row;
  try {
    row = await prisma.editorialModule.findUnique({
      where: { id: locale + "/" + module },
    });
  } catch (error) {
    if (draft) throw error;
    console.error("Published editorial content unavailable");
    return { values: fallback, revision: 0 };
  }
  const content = normalizeValues(module, draft ? row?.draft : row?.published);
  return {
    values: validateValues(locale, module, content) ? content : fallback,
    revision: row?.revision ?? 0,
  };
}

export async function readEditorialPage(locale: string, draft = false) {
  const entries = await Promise.all(
    modules.map(
      async ([key]) =>
        [key, await readEditorialModule(locale, key, draft)] as const,
    ),
  );
  const records = Object.fromEntries(entries);
  const messages = Object.fromEntries(
    entries
      .filter(
        ([key]) => !["media", "channels", "design", "launch", "layout", "palette"].includes(key),
      )
      .map(([key, row]) => [key, expand(row.values)]),
  );
  return {
    messages,
    media: records.media.values as Values,
    channels: records.channels.values as Values,
    launch: records.launch.values as Values,
    design: records.design.values as Values,
    layout: layoutFromValue(records.layout.values.layout) ?? {},
  };
}

/** La paleta es global: se guarda siempre bajo el idioma "es". */
export const paletteLocale = "es";
export async function readPaletteCSS(draft = false): Promise<string> {
  try {
    const { values } = await readEditorialModule(paletteLocale, "palette", draft);
    return paletteCSS(values as unknown as PaletteValues);
  } catch {
    return "";
  }
}
