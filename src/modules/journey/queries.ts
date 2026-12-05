import { requireRole } from "@/lib/session";
import { prisma } from "@/lib/prisma";

export async function getClientJourneys(userId: string) {
  const user = await requireRole("CLIENT");
  if (!user || user.id !== userId) throw new Error("Unauthorized");
  // Deliberately separate from gallery queries: sharing a journey grants no photo access.
  return prisma.project.findMany({
    where: { client: { userId }, journeyVisible: true, status: { not: "ARCHIVED" },
      OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }] },
    orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
    select: { id: true, title: true, sessionDate: true, status: true, expiresAt: true,
      selectionConfirmedAt: true, journeyPhase: true, journeyMessage: true,
      journeyNextStep: true, journeyExpectedDate: true },
  });
}
