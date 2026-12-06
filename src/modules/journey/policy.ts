export const journeyPhases = ["PREPARATION", "SESSION", "EDITING"] as const;
export const journeySteps = [...journeyPhases, "GALLERY", "CONFIRMED"] as const;
export type JourneyPhase = typeof journeyPhases[number];

export function parseJourneyInput(form: FormData) {
  const phase = form.get("journeyPhase");
  const visible = form.get("journeyVisible");
  const preparation = form.get("preparationEnabled");
  const message = form.get("journeyMessage"), next = form.get("journeyNextStep"), date = form.get("journeyExpectedDate");
  if (typeof phase !== "string" || !journeyPhases.includes(phase as JourneyPhase) ||
      (visible !== null && visible !== "on") || (preparation !== null && preparation !== "on") || typeof message !== "string" ||
      typeof next !== "string" || typeof date !== "string" || message.length > 2000 || next.length > 600 ||
      /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(message + next)) return null;
  let expected: Date | null = null;
  if (date) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
    expected = new Date(date + "T12:00:00.000Z");
    if (!Number.isFinite(expected.getTime()) || expected.toISOString().slice(0, 10) !== date ||
        expected.getUTCFullYear() < 2000 || expected.getUTCFullYear() > 2100) return null;
  }
  return { journeyVisible: visible === "on", preparationEnabled: preparation === "on", journeyPhase: phase as JourneyPhase,
    journeyMessage: message.trim(), journeyNextStep: next.trim(), journeyExpectedDate: expected };
}

export function journeyState(project: {
  status: string; journeyPhase: string; selectionConfirmedAt: Date | null; expiresAt: Date | null;
}, now = new Date()) {
  const available = project.status === "DELIVERED" && (!project.expiresAt || project.expiresAt > now);
  const index = available ? project.selectionConfirmedAt ? 4 : 3 : Math.max(0, journeyPhases.indexOf(project.journeyPhase as JourneyPhase));
  return { index, step: journeySteps[index], galleryAvailable: available };
}
