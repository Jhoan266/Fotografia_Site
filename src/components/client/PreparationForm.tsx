"use client";

import { useActionState, useState } from "react";
import { useTranslations } from "next-intl";
import type { PreparationState } from "@/modules/journey/preparation-actions";
import { preparationFields, type PreparationAnswers } from "@/modules/journey/preparation-policy";

export function PreparationForm({ action, initial, editable }: {
  action: (state: PreparationState, form: FormData) => Promise<PreparationState>;
  initial: PreparationAnswers & { version: number; updatedAt: string | null }; editable: boolean;
}) {
  const t = useTranslations("preparation");
  const [values, setValues] = useState(initial);
  const [state, submit, pending] = useActionState<PreparationState, FormData>(async (previous, form) => {
    const result = await action(previous, form);
    return { ...result, version: result.version ?? previous.version };
  }, { version: initial.version });
  return <details className="preparation-form"><summary><span>{t("title")}</span><small>{state.version ? t("shared") : t("start")}</small></summary>
    <p>{t("intro")}</p><p className="preparation-help">{editable ? t("sharingHelp") : t("closed")}</p>
    <form action={submit} aria-busy={pending}>
      <input type="hidden" name="version" value={state.version ?? initial.version} />
      <fieldset disabled={pending || !editable}>{preparationFields.map(field => <label key={field}><span>{t(`fields.${field}`)}{field === "expectations" && <span aria-hidden="true"> *</span>}</span><textarea name={field} rows={3} maxLength={1200} required={field === "expectations"} value={values[field]} onChange={event => setValues({...values, [field]: event.target.value})} /></label>)}</fieldset>
      {editable && <button className="portal-button ds-focus" disabled={pending} type="submit">{pending ? t("saving") : t("save")}</button>}
      <p role="status" aria-live="polite">{state.error ? t(`errors.${state.error}`) : state.ok ? t("saved") : initial.updatedAt ? t("previouslyShared") : ""}</p>
    </form>
  </details>;
}
