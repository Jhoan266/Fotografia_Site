import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { canPublishEditorial, requireEditor } from "@/modules/editorial/access";
import { dataLocale, globalLocale, globalModules, isModule } from "@/modules/editorial/schema";
import { entryByKey, studioEntries } from "@/modules/editorial/pages";
import { textModules } from "@/modules/editorial/navigation";
import { readEditorialModule } from "@/modules/editorial/queries";
import { prisma } from "@/lib/prisma";
import { PageEditor } from "@/components/editorial/PageEditor";
import { setDesignerAccess } from "@/modules/editorial/team";

async function historyOf(locale: string, module: string) {
  const rows = await prisma.editorialRevision.findMany({
    where: { moduleId: (isModule(module) ? dataLocale(locale, module) : locale) + "/" + module },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: { id: true, revision: true, action: true, createdAt: true },
  });
  return rows.map((item) => ({ id: item.id, revision: item.revision, action: item.action, date: item.createdAt.toLocaleString(locale) }));
}

export default async function Studio({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ module?: string; tab?: string; field?: string; select?: string }>;
}) {
  const { locale } = await params;
  const user = await requireEditor();
  if (!user) notFound();
  const { module: moduleKey, tab, field: initialField, select: initialSelect } = await searchParams;
  const owner = canPublishEditorial(user);

  if (!moduleKey) {
    const rows = await prisma.editorialModule.findMany({
      where: { OR: [{ id: { startsWith: locale + "/" } }, ...globalModules.map((key) => ({ id: globalLocale + "/" + key }))] },
      select: { id: true, revision: true, published: true },
    });
    const state = new Map(
      rows.flatMap((r) => {
        const [rowLocale, key] = r.id.split("/");
        const own = isModule(key) && dataLocale(locale, key) === rowLocale;
        return own ? [[key, r] as const] : [];
      }),
    );
    return (
      <>
        <div className="st-banner">
          <span>Estudio de contenido · escribe en español: al publicar se traduce solo al inglés y al francés; fotos, logo, diseño y símbolos son comunes</span>
        </div>
        <div className="st-content">
          <p className="st-eyebrow">Estudio</p>
          <h1 className="st-title">
            Tu contenido, <em>a tu ritmo.</em>
          </h1>
          <p className="st-lead">Cuida los textos, las fotografías y cada detalle de la web antes de publicar. Verás los cambios en directo mientras editas.</p>
          <div className="st-quick">
            <Link href={`/${locale}/studio?module=hero`}><strong>Cambiar textos o fotos</strong><span>Empieza por la página de inicio</span></Link>
            <Link href={`/${locale}/studio?module=hero&tab=appearance`}><strong>Ajustar la apariencia</strong><span>Tamaños, fuentes, posición y recorte</span></Link>
            <Link href={`/${locale}/studio?module=channels`}><strong>Cambiar contacto</strong><span>Correo y WhatsApp</span></Link>
          </div>
          {(["pages", "settings"] as const).map((group) => (
            <section key={group}>
              <h2 className="st-section-h">{group === "pages" ? "Páginas de la web" : "Marca y ajustes"}</h2>
              <div className="st-cards">
                {studioEntries.filter((e) => e.group === group).map((e) => {
                  const row = state.get(e.key);
                  return (
                    <article className="st-card" key={e.key}>
                      <span className="st-badge" style={{ justifySelf: "start" }}>{row?.published ? "Publicado" : row && row.revision > 0 ? "Borrador guardado" : "Sin cambios"}</span>
                      <h3>{e.label}</h3>
                      <p>{e.description}</p>
                      <Link className="st-btn ghost small" href={`/${locale}/studio?module=${e.key}`}>Editar</Link>
                    </article>
                  );
                })}
              </div>
            </section>
          ))}
          {user.role === "ADMIN" && (
            <details className="st-panel st-panel-pad" style={{ marginTop: 32 }}>
              <summary>Acceso de diseñadores</summary>
              <p style={{ color: "var(--st-muted)", fontSize: 14 }}>Usa una cuenta individual existente. El permiso permite editar borradores y medios.</p>
              <form action={setDesignerAccess} className="st-form" style={{ position: "static", maxHeight: "none" }}>
                <label>Correo<input name="email" type="email" required /></label>
                <label style={{ display: "flex", gap: 8, alignItems: "center" }}><input name="enabled" type="checkbox" />Habilitar como diseñador</label>
                <button className="st-btn ghost" style={{ marginTop: 14 }}>Guardar permiso</button>
              </form>
            </details>
          )}
        </div>
      </>
    );
  }

  if (moduleKey === "layout") redirect(`/${locale}/studio?module=hero&tab=appearance`);
  if (!isModule(moduleKey)) notFound();
  const entry = entryByKey.get(moduleKey);
  if (!entry) notFound();
  const hasAppearance = Boolean(entry.appearance?.length);
  const textLocale = dataLocale(locale, moduleKey);
  const lookupRows = await Promise.all(textModules.map(async (key) => [key, (await readEditorialModule(locale, key, true)).values] as const));
  const [row, layoutRow, mediaRow, liveLayout, liveMedia, textHistory, layoutHistory, mediaHistory, assets] = await Promise.all([
    readEditorialModule(textLocale, moduleKey, true),
    hasAppearance ? readEditorialModule(locale, "layout", true) : null,
    hasAppearance ? readEditorialModule(locale, "media", true) : null,
    hasAppearance ? readEditorialModule(locale, "layout") : null,
    hasAppearance ? readEditorialModule(locale, "media") : null,
    historyOf(textLocale, moduleKey),
    hasAppearance ? historyOf(locale, "layout") : [],
    hasAppearance ? historyOf(locale, "media") : [],
    hasAppearance || moduleKey === "media" || moduleKey === "design"
      ? prisma.editorialAsset.findMany({ orderBy: { createdAt: "desc" }, take: 100, select: { id: true, filename: true, mime: true } })
      : [],
  ]);
  return (
    <>
      <div className="st-banner">
        <span>Estudio de contenido · {entry.label}</span>
        <span>{owner ? "Propietario" : "Diseñador"}</span>
      </div>
      <PageEditor
        key={locale + moduleKey}
        locale={locale}
        entry={{ key: entry.key, label: entry.label, description: entry.description, appearance: entry.appearance, global: entry.global }}
        values={row.values}
        revision={row.revision}
        layoutValue={layoutRow ? (layoutRow.values.layout ?? "{}") : null}
        layoutRevision={layoutRow?.revision ?? 0}
        owner={owner}
        history={{ text: textHistory, layout: layoutHistory, media: mediaHistory }}
        media={mediaRow}
        publishedMedia={liveMedia?.values}
        publishedLayout={liveLayout?.values.layout}
        assets={assets}
        initialTab={tab === "appearance" || tab === "history" ? tab : "text"}
        lookup={Object.fromEntries(lookupRows)}
        initialField={typeof initialField === "string" ? initialField.slice(0, 200) : undefined}
        initialSelect={typeof initialSelect === "string" ? initialSelect.slice(0, 200) : undefined}
      />
    </>
  );
}
