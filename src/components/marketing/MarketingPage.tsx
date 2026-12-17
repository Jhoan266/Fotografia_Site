import { NextIntlClientProvider, type AbstractIntlMessages } from "next-intl";
import { getMessages } from "next-intl/server";
import { SiteHeader } from "./SiteHeader";
import { Hero } from "./Hero";
import { PortfolioMosaic } from "./PortfolioMosaic";
import {
  AboutSection,
  ContactSection,
  ProcessSection,
  ServicesSection,
  SiteFooter,
  GalleryExperience,
} from "./MarketingSections";
import { EditorialPreview } from "@/components/editorial/EditorialPreview";
import { readEditorialPage } from "@/modules/editorial/queries";
import { EditorialProvider } from "./EditorialContext";
import { fontFamily, globalTypographyCSS } from "@/modules/editorial/fonts";
import { designCSS } from "@/modules/editorial/design";

export async function MarketingPage({
  locale,
  draft = false,
  designMode = false,
}: {
  locale: string;
  draft?: boolean;
  designMode?: boolean;
}) {
  const content = await readEditorialPage(locale, draft);
  const baseMessages = await getMessages({ locale });
  if (!draft && content.launch.publicMode === "coming-soon") {
    return (
      <main className="flex min-h-screen items-center justify-center p-8">
        <h1 className="font-display text-5xl">{content.launch.comingSoon}</h1>
      </main>
    );
  }
  const messages = { ...content.messages, visualRefresh: baseMessages.visualRefresh } as AbstractIntlMessages;
  const contactEnabled = content.launch.contactEnabled === "true";
  const page = (
    <div id="editorial-page">
      <style id="site-design-live" dangerouslySetInnerHTML={{ __html: designCSS(content.layout) }} />
      <SiteHeader locale={locale} />
      <Hero />
      <ServicesSection />
      <PortfolioMosaic />
      <GalleryExperience />
      <AboutSection />
      <ProcessSection />
      <ContactSection />
      <SiteFooter />
    </div>
  );
  if (designMode) {
    return (
      <EditorialPreview locale={locale} messages={messages} media={content.media} channels={content.channels}
        contactEnabled={contactEnabled} design={content.design} layout={content.layout}>
        {page}
      </EditorialPreview>
    );
  }
  return (
    <NextIntlClientProvider messages={messages}>
      <EditorialProvider media={content.media} channels={content.channels} contactEnabled={contactEnabled}>
        <main className="marketing-site" style={{ fontFamily: fontFamily(content.design.bodyFont) }}>
          <style>{globalTypographyCSS(content.design)}</style>
          {page}
        </main>
      </EditorialProvider>
    </NextIntlClientProvider>
  );
}
