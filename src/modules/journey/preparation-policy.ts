export const preparationFields = ["expectations", "moments", "styleNotes", "questions"] as const;
export type PreparationAnswers = Record<typeof preparationFields[number], string>;

export function parsePreparation(form: FormData) {
  const answers = {} as PreparationAnswers;
  for (const field of preparationFields) {
    const value = form.get(field);
    if (typeof value !== "string" || value.length > 1200 || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value)) return null;
    answers[field] = value.trim();
  }
  const version = form.get("version");
  if (!answers.expectations || typeof version !== "string" || !/^(0|[1-9]\d{0,8})$/.test(version)) return null;
  return { answers, version: Number(version) };
}

export function preparationEditable(project: { journeyVisible: boolean; preparationEnabled: boolean; status: string; journeyPhase: string; expiresAt: Date | null }, now = new Date()) {
  return project.journeyVisible && project.preparationEnabled && project.status === "DRAFT" &&
    ["PREPARATION", "SESSION"].includes(project.journeyPhase) && (!project.expiresAt || project.expiresAt > now);
}
