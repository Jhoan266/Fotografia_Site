import { redirect } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { SiteDesigner } from "@/components/admin/site-designer/SiteDesigner";
import { requireRole } from "@/lib/session";
import { getEditorState } from "@/modules/site-design/queries";
import { elementByKey, locales, siteElements, type SiteLocale } from "@/modules/site-design/schema";

export default async function SiteDesignPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (!(await requireRole("ADMIN"))) redirect(`/${locale}/login`);
  const t = await getTranslations("admin.site");
  const initial = await getEditorState();

  const defaults = {} as Record<SiteLocale, Record<string, string>>;
  for (const code of locales) {
    const messages = (await import(`../../../../../messages/${code}.json`)).default as Record<string, unknown>;
    defaults[code] = {};
    for (const element of siteElements) {
      if (element.kind !== "text" || !elementByKey.has(element.key)) continue;
      let cursor: unknown = messages;
      for (const part of element.key.split(".")) {
        cursor = typeof cursor === "object" && cursor ? (cursor as Record<string, unknown>)[part] : undefined;
      }
      defaults[code][element.key] = typeof cursor === "string" ? cursor : "";
    }
  }

  return (
    <div className="grid gap-5 px-4 py-6 md:px-8">
      <header>
        <h1 className="font-display text-3xl font-semibold">{t("title")}</h1>
        <p className="mt-2 max-w-3xl text-sm text-white/60">{t("description")}</p>
      </header>
      <SiteDesigner initial={initial} locale={locale} defaults={defaults} />
    </div>
  );
}
