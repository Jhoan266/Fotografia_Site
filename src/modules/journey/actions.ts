"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { parseJourneyInput } from "./policy";

export async function updateJourney(locale: string, projectId: string, form: FormData) {
  if (!(await requireRole("ADMIN"))) return { ok: false, error: "unauthorized" };
  const origin = (await headers()).get("origin"), configured = process.env.NEXT_PUBLIC_APP_URL;
  if (!origin || !configured || origin !== new URL(configured).origin) return { ok: false, error: "unauthorized" };
  if (!["es", "en", "fr"].includes(locale) || !projectId || projectId.length > 128) return { ok: false, error: "invalid_input" };
  const data = parseJourneyInput(form);
  if (!data) return { ok: false, error: "invalid_input" };
  const result = await prisma.project.updateMany({ where: { id: projectId }, data });
  if (!result.count) return { ok: false, error: "not_found" };
  revalidatePath(`/${locale}/admin/projects/${projectId}`);
  revalidatePath(`/${locale}/app`, "layout");
  return { ok: true };
}
