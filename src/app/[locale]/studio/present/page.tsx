import { redirect } from "next/navigation";
import { requireEditor } from "@/modules/editorial/access";
import { MarketingPage } from "@/components/marketing/MarketingPage";
import { PresentationGuard } from "@/components/editorial/PresentationGuard";
import { DemoGallery } from "@/components/editorial/DemoGallery";
import { readPaletteCSS } from "@/modules/editorial/queries";
export const metadata = { robots: { index: false, follow: false } };
export default async function Present({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ frame?: string; design?: string }>;
}) {
  const { locale } = await params;
  if (!(await requireEditor())) redirect(`/${locale}/login`);
  const { frame, design } = await searchParams;
  const palette = await readPaletteCSS(true);
  return (
    <>
      <style id="palette-draft" dangerouslySetInnerHTML={{ __html: palette }} />
      <MarketingPage locale={locale} draft designMode={frame === "1" && design === "1"} />
      {frame !== "1" && <DemoGallery />}
      <PresentationGuard locale={locale} framed={frame === "1"} />
    </>
  );
}
