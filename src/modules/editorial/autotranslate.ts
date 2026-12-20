import { prisma } from "@/lib/prisma";
import { defaults, normalizeValues, validateValues, type ModuleKey, type Values } from "./schema";
import { targetLocales, translateTexts, translationJobs, type TargetLocale } from "./translate";

export type TranslationStatus = "none" | "ok" | "nokey" | "failed";
type Published = { module: ModuleKey; before: Values; after: Values };

/**
 * Tras publicar en español, copia los símbolos y traduce los textos que cambiaron al inglés y al francés
 * (borrador y publicado). Nunca bloquea ni deshace la publicación: si algo falla, EN y FR quedan como estaban.
 */
export async function autoTranslate(items: Published[], actorId: string): Promise<TranslationStatus> {
  const jobs = items
    .map((item) => ({ module: item.module, ...translationJobs(item.module, item.before, item.after) }))
    .filter((job) => Object.keys(job.text).length || Object.keys(job.copy).length);
  if (!jobs.length) return "none";
  const needsTranslation = jobs.some((job) => Object.keys(job.text).length);
  if (needsTranslation && !process.env.DEEPL_API_KEY?.trim()) {
    for (const locale of targetLocales) for (const job of jobs) await write(locale, job.module, job.copy, actorId);
    return "nokey";
  }

  let status: TranslationStatus = "ok";
  for (const locale of targetLocales) {
    const flat = jobs.flatMap((job) => Object.entries(job.text).map(([field, text]) => ({ module: job.module, field, text })));
    const translated = await translateTexts(flat.map((entry) => entry.text), locale);
    if (!translated) status = "failed";
    for (const job of jobs) {
      const values: Values = { ...job.copy };
      if (translated) flat.forEach((entry, index) => { if (entry.module === job.module) values[entry.field] = translated[index]; });
      try {
        await write(locale, job.module, values, actorId);
      } catch {
        status = "failed";
      }
    }
  }
  return status;
}

async function write(locale: TargetLocale, module: ModuleKey, changes: Values, actorId: string) {
  if (!Object.keys(changes).length) return;
  const id = `${locale}/${module}`;
  await prisma.editorialModule.createMany({ data: [{ id, draft: {}, revision: 0 }], skipDuplicates: true });
  const row = await prisma.editorialModule.findUniqueOrThrow({ where: { id } });
  const base = (value: unknown): Values => {
    const normalized = normalizeValues(module, value);
    return validateValues(locale, module, normalized) ? (normalized as Values) : defaults(locale, module);
  };
  const published = { ...base(row.published), ...changes };
  const draft = { ...base(row.draft && Object.keys(row.draft as object).length ? row.draft : row.published), ...changes };
  if (!validateValues(locale, module, published) || !validateValues(locale, module, draft)) return;
  const updated = await prisma.editorialModule.updateMany({
    where: { id, revision: row.revision },
    data: { published, draft, revision: { increment: 1 } },
  });
  if (updated.count !== 1) throw new Error("conflict");
  await prisma.editorialRevision.create({
    data: { moduleId: id, revision: row.revision + 1, action: "auto-translate", actorId, content: published },
  });
}
