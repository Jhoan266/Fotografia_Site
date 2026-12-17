import { redirect } from "next/navigation";
import { Suspense } from "react";
import { requireEditor } from "@/modules/editorial/access";
import { studioEntries } from "@/modules/editorial/pages";
import { StudioNav } from "@/components/editorial/StudioNav";
import { readPaletteCSS } from "@/modules/editorial/queries";
export const dynamic = "force-dynamic";
export default async function StudioLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const user = await requireEditor();
  if (!user) redirect(`/${locale}/login`);
  const palette = await readPaletteCSS(true);
  return (
    <div className="st-root">
      <style id="palette-draft" dangerouslySetInnerHTML={{ __html: palette }} />
      <a className="st-skip" href="#st-main">
        Saltar al contenido
      </a>
      <aside className="st-side">
        <div className="st-brand">
          <strong>Estudio de contenido</strong>
          <small>Vera Solís · Fotografía</small>
        </div>
        <Suspense fallback={null}>
          <StudioNav
            locale={locale}
            entries={studioEntries.map(({ key, label, group }) => ({ key, label, group }))}
            back={`/${locale}/${user.role === "ADMIN" ? "admin" : "app"}`}
            backLabel="Volver al panel"
          />
        </Suspense>
      </aside>
      <main id="st-main" className="st-main">
        {children}
      </main>
    </div>
  );
}
