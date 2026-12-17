import { getTranslations } from "next-intl/server";
import { preparationFields, type PreparationAnswers } from "@/modules/journey/preparation-policy";

export async function PreparationReview({ locale, preparation }: { locale: string; preparation: (PreparationAnswers & { version: number; updatedAt: Date }) | null }) {
  const t = await getTranslations("preparation");
  return <section className="ds-card preparation-review mt-8 p-5 md:p-6" aria-label={t("reviewTitle")}>
    <p className="section-label">{t("eyebrow")}</p><h2>{t("reviewTitle")}</h2>
    {preparation ? <><p className="preparation-help">{t("updated", { date: new Intl.DateTimeFormat(locale, {dateStyle:"medium",timeStyle:"short",timeZone:"Europe/Madrid"}).format(preparation.updatedAt), version: preparation.version })}</p><dl>{preparationFields.map(field => <div key={field}><dt>{t(`fields.${field}`)}</dt><dd>{preparation[field] || t("notProvided")}</dd></div>)}</dl></> : <p>{t("empty")}</p>}
  </section>;
}
