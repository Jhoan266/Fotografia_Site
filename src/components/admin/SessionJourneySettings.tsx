import { getTranslations } from "next-intl/server";
import { ActionForm } from "./ActionForm";
import { Button } from "@/components/ui/design-system";
import { updateJourney } from "@/modules/journey/actions";
import { journeyPhases } from "@/modules/journey/policy";

export async function SessionJourneySettings({ locale, project }: { locale: string; project: {
  id: string; journeyVisible: boolean; journeyPhase: string; journeyMessage: string;
  journeyNextStep: string; journeyExpectedDate: Date | null;
  preparationEnabled: boolean;
} }) {
  const t = await getTranslations("journey");
  const p = await getTranslations("preparation");
  return <ActionForm id="session-journey" action={updateJourney.bind(null, locale, project.id)} className="ds-card journey-settings mt-8 p-5 md:p-6">
    <div><p className="section-label">{t("eyebrow")}</p><h2>{t("settingsTitle")}</h2><p className="journey-help">{t("settingsHelp")}</p></div>
    <label className="journey-toggle"><input type="checkbox" name="journeyVisible" defaultChecked={project.journeyVisible} /><span>{t("share")}</span></label>
    <label className="journey-toggle"><input type="checkbox" name="preparationEnabled" defaultChecked={project.preparationEnabled} /><span>{p("enable")}</span></label>
    <p className="journey-help">{p("enableHelp")}</p>
    <div className="journey-settings-grid">
      <label><span>{t("phaseLabel")}</span><select className="input-field" name="journeyPhase" defaultValue={project.journeyPhase}>{journeyPhases.map(phase => <option key={phase} value={phase}>{t(`steps.${phase}`)}</option>)}</select></label>
      <label><span>{t("expectedDate")}</span><input className="input-field" type="date" min="2000-01-01" max="2100-12-31" name="journeyExpectedDate" defaultValue={project.journeyExpectedDate?.toISOString().slice(0, 10) ?? ""} /><small>{t("dateHelp")}</small></label>
    </div>
    <p className="journey-help">{t("automaticHelp")}</p>
    <label><span>{t("messageLabel")}</span><textarea className="input-field" name="journeyMessage" maxLength={2000} rows={4} defaultValue={project.journeyMessage} /><small>{t("publicTextHelp")}</small></label>
    <label><span>{t("nextLabel")}</span><textarea className="input-field" name="journeyNextStep" maxLength={600} rows={3} defaultValue={project.journeyNextStep} /></label>
    <Button type="submit">{t("save")}</Button>
  </ActionForm>;
}
