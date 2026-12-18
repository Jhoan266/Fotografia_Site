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
   <p className="public-eyebrow" data-design-key="hero.eyebrow"><span /><span>{t("brand")} · <span data-content-key="hero.location">{t("location")}</span></span></p>
   <h1 id="public-hero-title" data-design-key="hero.title">{t("tagline")}</h1>
   <p className="public-hero-description" data-design-key="hero.description">{t("subtitle")}</p>
   <div className="public-actions">
    {contactEnabled&&<a className="public-button" data-design-key="hero.cta" href={wa} target="_blank" rel="noreferrer">{t("ctaWhatsapp")}<span aria-hidden>↗</span></a>}
    <a className="public-text-link" data-design-key="hero.ctaPortfolio" href="#portafolio">{t("ctaPortfolio")}<span aria-hidden>↓</span></a>
   </div>
  </div>
  <div className="public-hero-gallery">
   <figure className="public-hero-side" data-design-key="hero.imageLeft">
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={photoValue(media,"heroLeft","Image")||media.heroImage} alt={photoValue(media,"heroLeft","Alt")||media.heroAlt}/>
    <figcaption><span>01</span>{s("items.weddings.title")}</figcaption>
   </figure>
   <figure className="public-hero-main" data-design-key="hero.image">
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={media.heroImage} alt={media.heroAlt} fetchPriority="high"/>
    <figcaption><span data-content-key="hero.specialty">{t("specialty")}</span><span data-content-key="hero.brand">{t("brand")}</span></figcaption>
   </figure>
   <figure className="public-hero-side public-hero-last" data-design-key="hero.imageRight">
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={photoValue(media,"heroRight","Image")||media.aboutImage} alt={photoValue(media,"heroRight","Alt")||media.aboutAlt}/>
    <figcaption><span>02</span>{s("items.book.title")}</figcaption>
   </figure>
  </div>
 </section>;
}
