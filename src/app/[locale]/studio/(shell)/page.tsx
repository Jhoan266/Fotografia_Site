import { notFound, redirect } from "next/navigation";
import { requireEditor } from "@/modules/editorial/access";
import { dataLocale, modules } from "@/modules/editorial/schema";
import { entryByKey } from "@/modules/editorial/pages";
import { readEditorialModule } from "@/modules/editorial/queries";
import { prisma } from "@/lib/prisma";
import { PageEditor } from "@/components/editorial/PageEditor";
import { setDesignerAccess } from "@/modules/editorial/team";

async function historyOf(locale: string, module: (typeof modules)[number][0]) {
  const rows = await prisma.editorialRevision.findMany({
    where: { moduleId: dataLocale(locale, module) + "/" + module },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: { id: true, revision: true, action: true, createdAt: true },
  });
  return rows.map(({ id, revision, action, createdAt }) => ({ id, revision, action, date: createdAt.toLocaleString(locale) }));
}

export default async function Studio({ params, searchParams }: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ module?: string; tab?: string }>;
}) {
  const { locale } = await params;
  const user = await requireEditor();
  if (!user) notFound();
  const { module, tab } = await searchParams;
  if (module === "layout") redirect(`/${locale}/studio?module=hero&tab=appearance`);
  const entry = entryByKey.get(module ?? "hero");
  if (!entry) notFound();
  const owner = user.role === "ADMIN";
  const [rows, history, publishedLayout, publishedMedia, assets] = await Promise.all([
    Promise.all(modules.map(async ([key]) => [key, await readEditorialModule(locale, key, true)] as const)),
    Promise.all(modules.map(async ([key]) => [key, await historyOf(locale, key)] as const)),
    readEditorialModule(locale, "layout"),
    readEditorialModule(locale, "media"),
    prisma.editorialAsset.findMany({ orderBy: { createdAt: "desc" }, take: 100, select: { id: true, filename: true, mime: true } }),
  ]);

  return (
    <PageEditor
      key={locale}
      locale={locale}
      owner={owner}
      initialModule={entry.key}
      initialTab={tab === "history" ? "history" : tab === "appearance" ? "appearance" : "content"}
      rows={Object.fromEntries(rows)}
      history={Object.fromEntries(history)}
      publishedLayout={publishedLayout.values.layout}
      publishedMedia={publishedMedia.values}
      assets={assets}
      team={owner && (
        <details className="st-team">
          <summary>Acceso de diseñadores</summary>
          <p>Usa una cuenta existente. El permiso permite editar borradores y medios.</p>
          <form action={setDesignerAccess} className="st-form">
            <label>Correo<input name="email" type="email" className="st-input" required /></label>
            <label><span><input name="enabled" type="checkbox" /> Habilitar como diseñador</span></label>
            <button type="submit" className="st-btn ghost small">Guardar permiso</button>
          </form>
        </details>
      )}
    />
  );
}
