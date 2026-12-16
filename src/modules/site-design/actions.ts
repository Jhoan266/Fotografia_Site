"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";
import { locales } from "./schema";
import { emptyDoc, parseDoc } from "./design";
import { getEditorState, historyLimit, homeId, type EditorState } from "./queries";

type Result =
  | { ok: true; state: EditorState }
  | { ok: false; error: "unauthorized" | "invalid_input" | "conflict" | "not_found" | "error" };

async function ensureRow() {
  await prisma.siteDocument.upsert({
    where: { id: homeId },
    create: { id: homeId, draft: emptyDoc() },
    update: {},
  });
}

function revisionOk(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0;
}

/** Guardar un borrador no publica nada. */
export async function saveSiteDraft(revision: number, raw: unknown): Promise<Result> {
  const admin = await requireRole("ADMIN");
  if (!admin) return { ok: false, error: "unauthorized" };
  const doc = parseDoc(raw);
  if (!doc || !revisionOk(revision)) return { ok: false, error: "invalid_input" };
  try {
    await ensureRow();
    const updated = await prisma.siteDocument.updateMany({
      where: { id: homeId, revision },
      data: { draft: doc, revision: { increment: 1 } },
    });
    if (updated.count !== 1) return { ok: false, error: "conflict" };
    return { ok: true, state: await getEditorState() };
  } catch {
    return { ok: false, error: "error" };
  }
}

/** Publica exactamente la revisión del borrador que el administrador está viendo. */
export async function publishSiteDraft(revision: number): Promise<Result> {
  const admin = await requireRole("ADMIN");
  if (!admin) return { ok: false, error: "unauthorized" };
  if (!revisionOk(revision)) return { ok: false, error: "invalid_input" };
  try {
    await ensureRow();
    const outcome = await prisma.$transaction(async (tx) => {
      const row = await tx.siteDocument.findUnique({ where: { id: homeId } });
      if (!row || row.revision !== revision) return "conflict" as const;
      const doc = parseDoc(row.draft);
      if (!doc) return "invalid_input" as const;
      const claimed = await tx.siteDocument.updateMany({
        where: { id: homeId, revision },
        data: { published: doc, publishedAt: new Date(), revision: { increment: 1 } },
      });
      if (claimed.count !== 1) return "conflict" as const;
      await tx.siteDocumentVersion.create({
        data: { documentId: homeId, content: doc, actorId: admin.id },
      });
      const stale = await tx.siteDocumentVersion.findMany({
        where: { documentId: homeId },
        orderBy: { createdAt: "desc" },
        skip: historyLimit,
        select: { id: true },
      });
      if (stale.length)
        await tx.siteDocumentVersion.deleteMany({ where: { id: { in: stale.map((v) => v.id) } } });
      return "ok" as const;
    });
    if (outcome !== "ok") return { ok: false, error: outcome };
    for (const locale of locales) revalidatePath(`/${locale}`);
    return { ok: true, state: await getEditorState() };
  } catch {
    return { ok: false, error: "error" };
  }
}

/** Recupera una publicación anterior como borrador; no cambia la web pública. */
export async function restoreSiteVersion(revision: number, versionId: string): Promise<Result> {
  const admin = await requireRole("ADMIN");
  if (!admin) return { ok: false, error: "unauthorized" };
  if (!revisionOk(revision) || typeof versionId !== "string" || versionId.length > 64)
    return { ok: false, error: "invalid_input" };
  try {
    await ensureRow();
    const version = await prisma.siteDocumentVersion.findFirst({
      where: { id: versionId, documentId: homeId },
    });
    const doc = parseDoc(version?.content);
    if (!doc) return { ok: false, error: "not_found" };
    const updated = await prisma.siteDocument.updateMany({
      where: { id: homeId, revision },
      data: { draft: doc, revision: { increment: 1 } },
    });
    if (updated.count !== 1) return { ok: false, error: "conflict" };
    return { ok: true, state: await getEditorState() };
  } catch {
    return { ok: false, error: "error" };
  }
}
