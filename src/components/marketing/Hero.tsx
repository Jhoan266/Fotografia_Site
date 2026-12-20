"use client";
import { useTranslations } from "next-intl";
import { photoValue } from "@/modules/editorial/design";
import { useEditorial } from "./EditorialContext";
export function Hero() {
 const t=useTranslations("hero"), s=useTranslations("services");
 const {media,channels,contactEnabled}=useEditorial();
 const wa=`https://wa.me/${channels.whatsapp}?text=${encodeURIComponent(channels.whatsappMessage)}`;
 return <section className="public-hero" aria-labelledby="public-hero-title">
  <div className="public-hero-copy">
   <p className="public-eyebrow" data-design-key="hero.eyebrow"><span />{t("brand")} · {t("location")}</p>
   <h1 id="public-hero-title" data-design-key="hero.title">{t("tagline")}</h1>
   <p className="public-hero-description" data-design-key="hero.description">{t("subtitle")}</p>
   <div className="public-actions">
    {contactEnabled&&<a className="public-button" data-design-key="hero.cta" href={wa} target="_blank" rel="noreferrer">{t("ctaWhatsapp")}<span aria-hidden data-design-key="hero.ctaWhatsappIcon">{t("ctaWhatsappIcon")}</span></a>}
    <a className="public-text-link" data-design-key="hero.ctaPortfolio" href="#portafolio">{t("ctaPortfolio")}<span aria-hidden data-design-key="hero.ctaPortfolioIcon">{t("ctaPortfolioIcon")}</span></a>
   </div>
  </div>
  <div className="public-hero-gallery">
   <figure className="public-hero-side" data-design-key="hero.imageLeft">
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={photoValue(media,"heroLeft","Image")||media.heroImage} alt={photoValue(media,"heroLeft","Alt")||media.heroAlt}/>
    <figcaption><span data-design-key="hero.leftNumber">{t("leftNumber")}</span>{s("items.weddings.title")}</figcaption>
   </figure>
   <figure className="public-hero-main" data-design-key="hero.image">
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={media.heroImage} alt={media.heroAlt} fetchPriority="high"/>
    <figcaption><span>{t("specialty")}</span><span>{t("brand")}</span></figcaption>
   </figure>
   <figure className="public-hero-side public-hero-last" data-design-key="hero.imageRight">
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={photoValue(media,"heroRight","Image")||media.aboutImage} alt={photoValue(media,"heroRight","Alt")||media.aboutAlt}/>
    <figcaption><span data-design-key="hero.rightNumber">{t("rightNumber")}</span>{s("items.book.title")}</figcaption>
   </figure>
  </div>
 </section>;
}
