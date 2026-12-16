import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import { SiteHeader } from "@/components/marketing/SiteHeader";
import { Hero } from "@/components/marketing/Hero";
import { PortfolioMosaic } from "@/components/marketing/PortfolioMosaic";
import {
  AboutSection,
  ContactSection,
  ProcessSection,
  ServicesSection,
  SiteFooter,
} from "@/components/marketing/MarketingSections";
import { PreviewBridge } from "@/components/marketing/PreviewBridge";
import { applyTextOverrides, designCSS, imageSource, type SiteDoc } from "@/modules/site-design/design";
import { imageDefaults, locales, siteElements, type SiteLocale } from "@/modules/site-design/schema";

function lookup(messages: Record<string, unknown>, path: string): string {
  let cursor: unknown = messages;
  for (const part of path.split(".")) {
    if (typeof cursor !== "object" || cursor === null) return "";
    cursor = (cursor as Record<string, unknown>)[part];
  }
  return typeof cursor === "string" ? cursor : "";
}

/** Portada compartida: la web pública usa el diseño publicado y la vista previa el borrador. */
export async function HomeView({
  locale,
  doc,
  editing = false,
}: {
  locale: string;
  doc: SiteDoc;
  editing?: boolean;
}) {
  const messages = (await getMessages()) as Record<string, unknown>;
  const overrides = (locales as readonly string[]).includes(locale)
    ? doc.text[locale as SiteLocale]
    : undefined;
  const merged = applyTextOverrides(messages, overrides);
  const defaults = Object.fromEntries(
    siteElements.filter((e) => e.kind === "text").map((e) => [e.key, lookup(messages, e.key)]),
  );

  return (
    <NextIntlClientProvider messages={merged}>
      <main data-site-design>
        <style id="site-design-live" dangerouslySetInnerHTML={{ __html: designCSS(doc.layout) }} />
        <SiteHeader locale={locale} />
        <Hero image={imageSource(doc, "hero.image", imageDefaults["hero.image"])} />
        <ServicesSection />
        <PortfolioMosaic />
        <AboutSection image={imageSource(doc, "about.image", imageDefaults["about.image"])} />
        <ProcessSection />
        <ContactSection />
        <SiteFooter />
        {editing && <PreviewBridge doc={doc} locale={locale} defaults={defaults} />}
      </main>
    </NextIntlClientProvider>
  );
}
