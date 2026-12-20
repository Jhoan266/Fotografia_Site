"use client";
import Link from "next/link";
import {useLocale,useTranslations} from "next-intl";
import { photoValue } from "@/modules/editorial/design";
import {useEditorial} from "./EditorialContext";
export function ServicesSection(){
 const t=useTranslations("services"),{media}=useEditorial();
 const items=["weddings","sessions","book"] as const;
 return <section id="servicios" className="public-section public-services">
  <div className="public-section-heading"><p className="public-eyebrow" data-design-key="services.label">{t("label")}</p><h2 data-design-key="services.title">{t("title")}</h2></div>
  <div className="public-service-grid">{items.map((key,i)=><a href="#contacto" className="public-service" key={key}>
   <div className="public-service-image" data-design-key={`services.image${i+1}`}>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={photoValue(media,`service${i+1}`,"Image")} alt={photoValue(media,`service${i+1}`,"Alt")} loading="lazy"/><span className="public-service-index" data-design-key={`services.number${i+1}`}>{t(`number${i+1}`)}</span>
   </div><div className="public-service-copy"><h3 data-design-key={`services.item${i+1}`}>{t(`items.${key}.title`)}</h3><span aria-hidden data-design-key="services.icon">{t("icon")}</span><p data-design-key={`services.body${i+1}`}>{t(`items.${key}.body`)}</p></div>
  </a>)}</div>
 </section>;
}
export function GalleryExperience(){
 const t=useTranslations("experience"),nav=useTranslations("nav"),locale=useLocale(),{media}=useEditorial();
 return <section id="galeria-privada" className="public-experience"><div className="public-section public-experience-inner">
  <div className="public-experience-copy"><p className="public-eyebrow" data-design-key="experience.label">{t("privateLabel")}</p><h2 data-design-key="experience.title">{t("privateTitle")}</h2><p data-design-key="experience.body">{t("privateBody")}</p>
   <ul>{["private","proofing","delivery"].map((key,i)=><li key={key} data-design-key={`experience.bullet${i+1}`}><span aria-hidden data-design-key={`experience.number${i+1}`}>{t(`number${i+1}`)}</span>{t(key)}</li>)}</ul>
   <Link className="public-button" data-design-key="experience.cta" href={`/${locale}/login`}>{nav("clientArea")}<span aria-hidden data-design-key="experience.ctaIcon">{t("ctaIcon")}</span></Link>
  </div>
  <div className="public-gallery-illustration" aria-hidden="true">
   <div className="public-gallery-browser"><span data-design-key="experience.browserDots">{t("browserDots")}</span><small>{t("privateLabel")}</small><span data-design-key="experience.browserIcon">{t("browserIcon")}</span></div>
   <div className="public-gallery-illustration-cover" data-design-key="experience.cover">
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={photoValue(media,"experienceCover","Image")||media.heroImage} alt="" loading="lazy"/><div><span>{t("privateLabel")}</span><strong data-design-key="experience.yourStory">{t("yourStory")}</strong></div>
   </div>
   <div className="public-gallery-illustration-grid">{["experience1","experience2","experience3"].map((photo,i)=><div key={photo} data-design-key={`experience.photo${i+1}`}>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={photoValue(media,photo,"Image")||media.heroImage} alt="" loading="lazy"/><span data-design-key={`experience.heart${i+1}`}>{t(`heart${i+1}`)}</span>
   </div>)}</div>
   <div className="public-gallery-note" data-design-key="experience.note"><span data-design-key="experience.noteIcon">{t("noteIcon")}</span>{t("private")}</div>
  </div>
 </div></section>;
}
export function AboutSection(){
 const t=useTranslations("about"),hero=useTranslations("hero"),{media}=useEditorial();
 return <section id="sobre-mi" className="public-section public-about">
  <div className="public-about-photo" data-design-key="about.image">
   {/* eslint-disable-next-line @next/next/no-img-element */}
   <img src={media.aboutImage} alt={media.aboutAlt} loading="lazy"/><span className="public-about-monogram" aria-hidden data-design-key="about.monogram">{t("monogram")}</span>
  </div><div className="public-about-copy"><p className="public-eyebrow" data-design-key="about.label">{t("label")}</p><h2 data-design-key="about.title">{t("title")}</h2><p data-design-key="about.body">{t("body")}</p>
   <div className="public-signature">{hero("brand")}<small>{hero("specialty")} · {hero("location")}</small></div>
  </div>
 </section>;
}
export function ProcessSection(){
 const t=useTranslations("process");
 return <section id="proceso" className="public-section public-process"><div className="public-section-heading"><p className="public-eyebrow" data-design-key="process.label">{t("label")}</p><h2 data-design-key="process.title">{t("title")}</h2></div>
  <ol className="public-process-grid">{["1","2","3","4"].map(step=><li key={step}><span className="public-process-number" data-design-key={`process.steps.${step}.number`}>{t(`steps.${step}.number`)}</span><h3 data-design-key={`process.steps.${step}.title`}>{t(`steps.${step}.title`)}</h3><p data-design-key={`process.steps.${step}.body`}>{t(`steps.${step}.body`)}</p></li>)}</ol>
 </section>;
}
export function ContactSection(){
 const t=useTranslations("contact"),{media,channels,contactEnabled}=useEditorial();
 const wa=`https://wa.me/${channels.whatsapp}?text=${encodeURIComponent(channels.whatsappMessage)}`;
 return <section id="contacto" className="public-contact">
  {/* eslint-disable-next-line @next/next/no-img-element */}
  <img data-design-key="contact.image" className="public-contact-image" src={photoValue(media,"contact","Image")||media.heroImage} alt="" loading="lazy"/><div className="public-contact-shade"/>
  <div className="public-section public-contact-inner"><p className="public-eyebrow" data-design-key="contact.label">{t("label")}</p><h2 data-design-key="contact.title">{t("title")}</h2><p data-design-key="contact.body">{t("body")}</p>
   {contactEnabled&&<div className="public-actions"><a className="public-button" data-design-key="contact.cta" href={wa} target="_blank" rel="noreferrer">{t("cta")}<span aria-hidden data-design-key="contact.ctaIcon">{t("ctaIcon")}</span></a><a className="public-contact-email" href={`mailto:${channels.email}`}>{channels.email}</a></div>}
  </div>
 </section>;
}
export function SiteFooter(){
 const t=useTranslations("footer"),nav=useTranslations("nav"),hero=useTranslations("hero"),locale=useLocale(),{media}=useEditorial();
 return <footer id="pie-de-pagina" className="public-footer"><div className="public-section">
  <div className="public-footer-top"><Link className="public-brand" href={`/${locale}`}>{media.logoImage?(
    // eslint-disable-next-line @next/next/no-img-element
    <img className="public-brand-logo" data-design-key="footer.logo" src={media.logoImage} alt={media.logoAlt||hero("brand")}/>
   ):<><span>{hero("brand")}</span><small>{hero("specialty")}</small></>}</Link><nav aria-label={hero("brand")}><a href="#portafolio">{nav("portfolio")}</a><a href="#contacto">{nav("contact")}</a><Link href={`/${locale}/login`}>{nav("clientArea")} <span aria-hidden data-design-key="footer.icon">{t("icon")}</span></Link></nav></div>
  <div className="public-footer-bottom"><p data-design-key="footer.rights">© {new Date().getFullYear()} {hero("brand")}. {t("rights")}</p>{t("placeholder")&&<p data-design-key="footer.note">{t("placeholder")}</p>}</div>
 </div></footer>;
}
