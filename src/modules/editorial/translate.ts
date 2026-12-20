import { glyphDefaults, type ModuleKey, type Values } from "./schema";

/** Páginas con textos que se escriben en español y se traducen solos al inglés y al francés. */
export const translatableModules: readonly ModuleKey[] = [
  "hero", "services", "portfolio", "experience", "about", "process", "contact", "nav", "footer", "meta",
];
export const targetLocales = ["en", "fr"] as const;
export type TargetLocale = (typeof targetLocales)[number];

const never = new Set(["brand", "template"]);

/** Campos de texto que cambiaron en español y hay que traducir (los símbolos se copian, no se traducen). */
export function translationJobs(module: ModuleKey, before: Values, after: Values): { text: Values; copy: Values } {
  const text: Values = {};
  const copy: Values = {};
  if (!translatableModules.includes(module)) return { text, copy };
  const glyphs = glyphDefaults[module] ?? {};
  for (const [key, value] of Object.entries(after)) {
    if (typeof value !== "string" || before[key] === value) continue;
    if (Object.hasOwn(glyphs, key)) copy[key] = value;
    else if (!never.has(key) && /\p{L}/u.test(value)) text[key] = value;
  }
  return { text, copy };
}

const context =
  "Sitio web de una fotógrafa de bodas, sesiones y books profesionales en Barcelona. Tono cercano, cuidado y elegante; sin frases hechas.";

/** Traduce del español con DeepL. Devuelve null si no hay clave o falla (nunca lanza ni registra el texto). */
export async function translateTexts(texts: string[], target: TargetLocale, fetcher: typeof fetch = fetch): Promise<string[] | null> {
  const key = process.env.DEEPL_API_KEY?.trim();
  if (!key) return null;
  if (!texts.length) return [];
  const host = key.endsWith(":fx") ? "api-free.deepl.com" : "api.deepl.com";
  const out: string[] = [];
  try {
    for (let start = 0; start < texts.length; start += 40) {
      const chunk = texts.slice(start, start + 40);
      const response = await fetcher(`https://${host}/v2/translate`, {
        method: "POST",
        headers: { Authorization: `DeepL-Auth-Key ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          text: chunk,
          source_lang: "ES",
          target_lang: target === "en" ? "EN-GB" : "FR",
          context,
          ...(target === "fr" ? { formality: "prefer_less" } : {}),
        }),
        signal: AbortSignal.timeout(20_000),
      });
      if (!response.ok) return null;
      const data = (await response.json()) as { translations?: { text?: unknown }[] };
      const got = data.translations?.map((item) => item.text);
      if (!got || got.length !== chunk.length || got.some((value) => typeof value !== "string" || !value.trim())) return null;
      out.push(...(got as string[]));
    }
  } catch {
    return null;
  }
  return out;
}
