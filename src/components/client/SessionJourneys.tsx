import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { journeyState, journeySteps } from "@/modules/journey/policy";
import type { getClientJourneys } from "@/modules/journey/queries";
import { PreparationForm } from "./PreparationForm";
import { savePreparation } from "@/modules/journey/preparation-actions";
import { preparationEditable } from "@/modules/journey/preparation-policy";

export async function SessionJourneys({ locale, journeys }: { locale: string; journeys: Awaited<ReturnType<typeof getClientJourneys>> }) {
  const t = await getTranslations("journey");
  const date = (d: Date) => new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Madrid" }).format(d);
  return <section id="portal-journeys" tabIndex={-1} className="session-journeys" aria-labelledby="journeys-title">
    <div className="journey-heading"><div><p className="portal-eyebrow">{t("eyebrow")}</p><h2 id="journeys-title">{t("title")}</h2></div><p>{t("intro")}</p></div>
    {!journeys.length && <p className="journey-empty">{t("empty")}</p>}
    <div className="journey-list">{journeys.map(project => {
      const state = journeyState(project);
      const overdue = project.journeyExpectedDate && project.journeyExpectedDate.toISOString().slice(0, 10) < new Date().toISOString().slice(0, 10);
      return <article className="journey-card" key={project.id}>
        <header><div><h3>{project.title}</h3>{project.sessionDate && <p>{t("sessionDate", { date: date(project.sessionDate) })}</p>}</div><span className="journey-stage">{t(`steps.${state.step}`)}</span></header>
        <ol className="journey-timeline" aria-label={t("timeline")}>{journeySteps.map((step, index) => <li key={step} className={index < state.index ? "is-done" : index === state.index ? "is-current" : ""} aria-current={index === state.index ? "step" : undefined}><span aria-hidden="true">{index < state.index ? "✓" : String(index + 1).padStart(2, "0")}</span><span>{t(`steps.${step}`)}{index === state.index && <small>{t("current")}</small>}{index < state.index && <span className="sr-only"> — {t("completed")}</span>}</span></li>)}</ol>
        <div className="journey-card-content"><div>{project.journeyMessage && <div className="journey-personal-note"><p className="journey-label">{t("fromPhotographer")}</p><p>{project.journeyMessage}</p></div>}<p className="journey-step-description">{t(`description.${state.step}`)}</p></div><aside className="journey-next"><p className="journey-label">{t("nextLabel")}</p><p>{project.journeyNextStep || t(`next.${state.step}`)}</p>{project.journeyExpectedDate && !state.galleryAvailable && <p className="journey-estimate">{t("expectedDate")}: <strong>{date(project.journeyExpectedDate)}</strong>{overdue && <small>{t("dateUpdate")}</small>}</p>}{state.galleryAvailable && <Link className="portal-button ds-focus" href={`/${locale}/app/projects/${project.id}`}>{t("openGallery")} <span aria-hidden="true">↗</span></Link>}</aside></div>
        {project.preparationEnabled && <PreparationForm action={savePreparation.bind(null, locale, project.id)} editable={preparationEditable({ ...project, journeyVisible: true })} initial={{ expectations: project.preparation?.expectations ?? "", moments: project.preparation?.moments ?? "", styleNotes: project.preparation?.styleNotes ?? "", questions: project.preparation?.questions ?? "", version: project.preparation?.version ?? 0, updatedAt: project.preparation?.updatedAt.toISOString() ?? null }} />}
      </article>;
    })}</div>
  </section>;
}
