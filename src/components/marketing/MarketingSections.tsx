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
    <img src={photoValue(media,`service${i+1}`,"Image")} alt={photoValue(media,`service${i+1}`,"Alt")} loading="lazy"/><span className="public-service-index">0{i+1}</span>
   </div><div className="public-service-copy"><h3 data-design-key={`services.item${i+1}`}>{t(`items.${key}.title`)}</h3><span aria-hidden>↗</span><p data-content-key={`services.items.${key}.body`}>{t(`items.${key}.body`)}</p></div>
  </a>)}</div>
 </section>;
}
export function GalleryExperience(){
 const t=useTranslations("experience"),nav=useTranslations("nav"),locale=useLocale(),{media}=useEditorial();
 return <section id="galeria-privada" className="public-experience"><div className="public-section public-experience-inner">
  <div className="public-experience-copy"><p className="public-eyebrow" data-design-key="experience.label">{t("privateLabel")}</p><h2 data-design-key="experience.title">{t("privateTitle")}</h2><p data-design-key="experience.body">{t("privateBody")}</p>
   <ul>{["private","proofing","delivery"].map((key,i)=><li key={key} data-content-key={`experience.${key}`}><span aria-hidden>0{i+1}</span>{t(key)}</li>)}</ul>
   <Link className="public-button" data-design-key="experience.cta" href={`/${locale}/login`}>{nav("clientArea")}<span aria-hidden>↗</span></Link>
  </div>
  <div className="public-gallery-illustration" aria-hidden="true">
   <div className="public-gallery-browser"><span/><span/><span/><small data-content-key="experience.privateLabel">{t("privateLabel")}</small><span>⌁</span></div>
   <div className="public-gallery-illustration-cover">
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img data-content-key="media.g1Image" src={media.g1Image||media.heroImage} alt="" loading="lazy"/><div><span data-content-key="experience.privateLabel">{t("privateLabel")}</span><strong data-content-key="experience.yourStory">{t("yourStory")}</strong></div>
   </div>
   <div className="public-gallery-illustration-grid">{["g3","g5","g4"].map((id,i)=><div key={id}>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img data-content-key={`media.${id}Image`} src={media[id+"Image"]||media.heroImage} alt="" loading="lazy"/><span>{i===1?"♥":"♡"}</span>
   </div>)}</div>
   <div className="public-gallery-note" data-content-key="experience.private"><span>✓</span>{t("private")}</div>
  </div>
 </div></section>;
}
export function AboutSection(){
 const t=useTranslations("about"),hero=useTranslations("hero"),{media}=useEditorial();
 return <section id="sobre-mi" className="public-section public-about">
  <div className="public-about-photo" data-design-key="about.image">
   {/* eslint-disable-next-line @next/next/no-img-element */}
   <img src={media.aboutImage} alt={media.aboutAlt} loading="lazy"/><span className="public-about-monogram" aria-hidden>{hero("brand").split(" ").map(w=>w[0]).slice(0,2).join("")}</span>
  </div><div className="public-about-copy"><p className="public-eyebrow" data-design-key="about.label">{t("label")}</p><h2 data-design-key="about.title">{t("title")}</h2><p data-design-key="about.body">{t("body")}</p>
   <div className="public-signature">{hero("brand")}<small>{hero("specialty")} · {hero("location")}</small></div>
  </div>
 </section>;
}
export function ProcessSection(){
 const t=useTranslations("process");
 return <section id="proceso" className="public-section public-process"><div className="public-section-heading"><p className="public-eyebrow" data-design-key="process.label">{t("label")}</p><h2 data-design-key="process.title">{t("title")}</h2></div>
  <ol className="public-process-grid">{["1","2","3","4"].map(step=><li key={step}><span className="public-process-number">{step.padStart(2,"0")}</span><h3 data-design-key={`process.steps.${step}.title`}>{t(`steps.${step}.title`)}</h3><p data-design-key={`process.steps.${step}.body`}>{t(`steps.${step}.body`)}</p></li>)}</ol>
 </section>;
}
export function ContactSection(){
 const t=useTranslations("contact"),{media,channels,contactEnabled}=useEditorial();
 const wa=`https://wa.me/${channels.whatsapp}?text=${encodeURIComponent(channels.whatsappMessage)}`;
 return <section id="contacto" className="public-contact">
  {/* eslint-disable-next-line @next/next/no-img-element */}
  <img data-design-key="contact.image" className="public-contact-image" src={photoValue(media,"contact","Image")||media.heroImage} alt="" loading="lazy"/><div className="public-contact-shade"/>
  <div className="public-section public-contact-inner"><p className="public-eyebrow" data-design-key="contact.label">{t("label")}</p><h2 data-design-key="contact.title">{t("title")}</h2><p data-design-key="contact.body">{t("body")}</p>
   {contactEnabled&&<div className="public-actions"><a className="public-button" data-design-key="contact.cta" href={wa} target="_blank" rel="noreferrer">{t("cta")}<span aria-hidden>↗</span></a><a className="public-contact-email" data-content-key="channels.email" href={`mailto:${channels.email}`}>{channels.email}</a></div>}
  </div>
 </section>;
}
export function SiteFooter(){
 const t=useTranslations("footer"),nav=useTranslations("nav"),hero=useTranslations("hero"),locale=useLocale(),{media}=useEditorial();
 return <footer id="pie-de-pagina" className="public-footer"><div className="public-section">
  <div className="public-footer-top"><Link className="public-brand" href={`/${locale}`}>{media.logoImage?(
    // eslint-disable-next-line @next/next/no-img-element
    <img className="public-brand-logo" data-design-key="footer.logo" src={media.logoImage} alt={media.logoAlt||hero("brand")}/>
   ):<><span data-content-key="hero.brand">{hero("brand")}</span><small data-content-key="hero.specialty">{hero("specialty")}</small></>}</Link><nav aria-label={hero("brand")}><a data-content-key="nav.portfolio" href="#portafolio">{nav("portfolio")}</a><a data-content-key="nav.contact" href="#contacto">{nav("contact")}</a><Link data-content-key="nav.clientArea" href={`/${locale}/login`}>{nav("clientArea")} ↗</Link></nav></div>
  <div className="public-footer-bottom"><p data-design-key="footer.rights">© {new Date().getFullYear()} {hero("brand")}. {t("rights")}</p>{t("placeholder")&&<p data-design-key="footer.note">{t("placeholder")}</p>}</div>
 </div></footer>;
}
