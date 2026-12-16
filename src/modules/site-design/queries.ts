import { prisma } from "@/lib/prisma";
import { emptyDoc, parseDoc, type SiteDoc } from "./design";

export const homeId = "home";
export const historyLimit = 20;

/** La portada pública nunca falla por el panel: sin base de datos usa el diseño original. */
export async function getPublishedDoc(): Promise<SiteDoc> {
  try {
    const row = await prisma.siteDocument.findUnique({
      where: { id: homeId },
      select: { published: true },
    });
    return parseDoc(row?.published) ?? emptyDoc();
  } catch {
    return emptyDoc();
  }
}

export type EditorState = {
  revision: number;
  draft: SiteDoc;
  published: SiteDoc | null;
  publishedAt: string | null;
  versions: { id: string; createdAt: string }[];
};

export async function getEditorState(): Promise<EditorState> {
  const row = await prisma.siteDocument.upsert({
    where: { id: homeId },
    create: { id: homeId, draft: emptyDoc() },
    update: {},
    select: { revision: true, draft: true, published: true, publishedAt: true },
  });
  const versions = await prisma.siteDocumentVersion.findMany({
    where: { documentId: homeId },
    orderBy: { createdAt: "desc" },
    take: historyLimit,
    select: { id: true, createdAt: true },
  });
  return {
    revision: row.revision,
    draft: parseDoc(row.draft) ?? emptyDoc(),
    published: row.published ? parseDoc(row.published) : null,
    publishedAt: row.publishedAt?.toISOString() ?? null,
    versions: versions.map((v) => ({ id: v.id, createdAt: v.createdAt.toISOString() })),
  };
}
