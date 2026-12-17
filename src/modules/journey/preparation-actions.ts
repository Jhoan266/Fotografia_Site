"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";
import { parsePreparation, preparationEditable } from "./preparation-policy";

export type PreparationState = { ok?: boolean; error?: "unauthorized" | "invalid" | "closed" | "conflict" | "rate"; version?: number; updatedAt?: string };

export async function savePreparation(locale: string, projectId: string, _previous: PreparationState, form: FormData): Promise<PreparationState> {
  const user = await requireRole("CLIENT");
  const origin = (await headers()).get("origin"), configured = process.env.NEXT_PUBLIC_APP_URL;
  if (!user || !origin || !configured || origin !== new URL(configured).origin) return { error: "unauthorized" };
  if (!["es", "en", "fr"].includes(locale) || !projectId || projectId.length > 128) return { error: "invalid" };
  const data = parsePreparation(form);
  if (!data) return { error: "invalid" };
  if (!(await rateLimit(`preparation:${user.id}`, 20, 60_000)).ok) return { error: "rate" };
  const result = await prisma.$transaction(async tx => {
    // Same row lock as publishing/visibility updates: no lost update across tabs.
    await tx.$queryRaw`SELECT "id" FROM "Project" WHERE "id" = ${projectId} FOR UPDATE`;
    const project = await tx.project.findUnique({ where: { id: projectId }, include: { client: true, preparation: true } });
    if (!project || project.client.userId !== user.id) return { error: "unauthorized" as const };
    if (!preparationEditable(project)) return { error: "closed" as const };
    if ((project.preparation?.version ?? 0) !== data.version) return { error: "conflict" as const };
    const saved = await tx.sessionPreparation.upsert({ where: { projectId },
      create: { projectId, ...data.answers }, update: { ...data.answers, version: { increment: 1 } },
      select: { version: true, updatedAt: true } });
    return { ok: true, version: saved.version, updatedAt: saved.updatedAt.toISOString() };
  });
  if (result.ok) {
    revalidatePath(`/${locale}/app`, "layout");
    revalidatePath(`/${locale}/admin/projects/${projectId}`);
  }
  return result;
}
