"use server";

import { rateLimit } from "@/lib/rate-limit";
import { prisma } from "@/lib/prisma";
import { canPublishEditorial, requireEditor } from "./access";
import { dataLocale, defaults, isModule, locales, normalizeValues, validateValues, type ModuleKey, type Values } from "./schema";
import { designElements, imageFields, layoutFromValue, sectionsOf } from "./design";
import { entryByKey } from "./pages";
import { autoTranslate, type TranslationStatus } from "./autotranslate";
import { translatableModules } from "./translate";

type Change = {
  module: string;
  revision: number;
  values?: unknown;
  historyId?: string;
};
type Request = { locale: string; action: string; scope?: string; changes: Change[] };
type Result = { ok: true; revisions: Record<string, number>; translation?: TranslationStatus } | { ok: false; error: string };
class RevisionConflict extends Error {}

function scopedPublish(module: ModuleKey, draft: Values, published: Values, page: string): Values {
  const elements = sectionsOf(designElements, entryByKey.get(page)?.appearance ?? []);
  if (module === "layout") {
    const next = layoutFromValue(published.layout) ?? {};
    const source = layoutFromValue(draft.layout) ?? {};
    for (const { key } of elements) {
      if (source[key]) next[key] = source[key];
      else delete next[key];
    }
    return { layout: JSON.stringify(next) };
  }
  if (module === "media") {
    const next = { ...published };
    for (const { key } of elements) {
      const photo = imageFields[key];
      if (!photo) continue;
      for (const suffix of ["Image", "Alt", "AltEn", "AltFr", "Span"]) {
        const field = photo + suffix;
        if (Object.hasOwn(draft, field)) next[field] = draft[field];
      }
    }
    return next;
  }
  return draft;
}

export async function changeEditorialBatch(input: Request): Promise<Result> {
  const user = await requireEditor();
  if (!user) return { ok: false, error: "Tu sesión caducó. Conserva o descarga tus cambios e inicia sesión." };
  if (
    !input || !locales.includes(input.locale as (typeof locales)[number]) ||
    !["save", "publish", "restore"].includes(input.action) ||
    !Array.isArray(input.changes) || input.changes.length < 1 || input.changes.length > 3 ||
    new Set(input.changes.map((item) => item?.module)).size !== input.changes.length ||
    input.changes.some((item) => !item || !isModule(item.module) || !Number.isSafeInteger(item.revision) || item.revision < 0) ||
    (input.scope !== undefined && !entryByKey.get(input.scope)?.appearance?.length)
  ) return { ok: false, error: "Solicitud inválida." };
  if (input.action !== "save" && !canPublishEditorial(user)) {
    return { ok: false, error: "Solo el propietario o un publicador autorizado puede publicar o recuperar versiones." };
  }
  if (!(await rateLimit("editorial-write:" + user.id, 60, 60_000)).ok) {
    return { ok: false, error: "Espera un minuto antes de volver a guardar." };
  }

  const changes: (Change & { module: ModuleKey; id: string; loc: string })[] = [];
  for (const item of input.changes) {
    const moduleKey = item.module as ModuleKey;
    const loc = dataLocale(input.locale, moduleKey);
    const id = loc + "/" + moduleKey;
    let values = item.values;
    if (input.action === "restore") {
      if (typeof item.historyId !== "string" || !item.historyId || item.historyId.length > 128) {
        return { ok: false, error: "Selecciona una revisión del historial." };
      }
      const historical = await prisma.editorialRevision.findFirst({ where: { id: item.historyId, moduleId: id } });
      values = normalizeValues(moduleKey, historical?.content);
    }
    if (input.action !== "publish" && !validateValues(loc, moduleKey, normalizeValues(moduleKey, values))) {
      return { ok: false, error: "Revisa los campos, las direcciones y los tamaños permitidos." };
    }
    changes.push({ ...item, module: moduleKey, id, loc, values });
  }

  const spanishPublished: { module: ModuleKey; before: Values; after: Values }[] = [];
  try {
    const revisions = await prisma.$transaction(async (tx) => {
      const result: Record<string, number> = {};
      // Acquire locks in the same order across editors.
      for (const item of changes.sort((a, b) => a.id.localeCompare(b.id))) {
        await tx.editorialModule.createMany({ data: [{ id: item.id, draft: {}, revision: 0 }], skipDuplicates: true });
        const row = await tx.editorialModule.findUniqueOrThrow({ where: { id: item.id } });
        if (row.revision !== item.revision) throw new RevisionConflict();
        let content = input.action === "publish"
          ? normalizeValues(item.module, row.draft)
          : normalizeValues(item.module, item.values, input.action === "save" ? row.draft : undefined);
        if (!validateValues(item.loc, item.module, content)) throw new RevisionConflict();
        if (input.action === "publish" && input.scope) {
          const old = normalizeValues(item.module, row.published);
          content = scopedPublish(item.module, content, validateValues(item.loc, item.module, old) ? old : defaults(item.loc, item.module), input.scope);
          if (!validateValues(item.loc, item.module, content)) throw new RevisionConflict();
        }
        if (input.action === "publish" && input.locale === "es" && translatableModules.includes(item.module)) {
          const previous = normalizeValues(item.module, row.published);
          spanishPublished.push({
            module: item.module,
            before: validateValues(item.loc, item.module, previous) ? previous : defaults(item.loc, item.module),
            after: content as Values,
          });
        }
        const update = await tx.editorialModule.updateMany({
          where: { id: item.id, revision: item.revision },
          data: { revision: { increment: 1 }, ...(input.action === "publish" ? { published: content } : { draft: content }) },
        });
        if (update.count !== 1) throw new RevisionConflict();
        const revision = item.revision + 1;
        await tx.editorialRevision.create({
          data: { moduleId: item.id, revision, action: input.action, actorId: user.id, content },
        });
        result[item.module] = revision;
      }
      return result;
    });
    // Español → inglés y francés. Fuera de la transacción: nunca bloquea ni deshace la publicación.
    let translation: TranslationStatus | undefined;
    if (spanishPublished.length) {
      try {
        translation = await autoTranslate(spanishPublished, user.id);
      } catch {
        translation = "failed";
      }
    }
    return { ok: true, revisions, translation };
  } catch (error) {
    if (!(error instanceof RevisionConflict)) throw error;
    return { ok: false, error: "Otra persona actualizó este módulo. Tus cambios siguen aquí. Descárgalos antes de recargar." };
  }
}

export async function changeEditorial(input: Change & { locale: string; action: string }) {
  // Keep the single-module API used by existing clients.
  const result = await changeEditorialBatch({ locale: input?.locale, action: input?.action, changes: [input] });
  return result.ok ? { ok: true, revision: result.revisions[input.module], error: undefined } : result;
}
