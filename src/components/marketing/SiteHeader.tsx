"use client";
import Link from "next/link";
import {useState} from "react";
import {useTranslations} from "next-intl";
import {LocaleSwitcher} from "@/components/ui/LocaleSwitcher";
import {useEditorial} from "./EditorialContext";
export function SiteHeader({locale}:{locale:string}){
 const t=useTranslations("nav"), hero=useTranslations("hero"), ui=useTranslations("visualRefresh");
 const {media}=useEditorial();
 const [open,setOpen]=useState(false);
 const links=[["#servicios","services"],["#portafolio","portfolio"],["#sobre-mi","about"],["#proceso","process"],["#contacto","contact"]];
 return <header id="public-header" className="public-header" onKeyDown={e=>{if(e.key==="Escape")setOpen(false);}}>
  <div className="public-header-inner">
   <Link href={`/${locale}`} className="public-brand" aria-label={hero("brand")}>{media.logoImage?(
    // eslint-disable-next-line @next/next/no-img-element
    <img className="public-brand-logo" data-design-key="header.logo" src={media.logoImage} alt={media.logoAlt||hero("brand")}/>
   ):<><span data-content-key="hero.brand">{hero("brand")}</span><small data-content-key="hero.specialty">{hero("specialty")}</small></>}</Link>
   <nav className="public-desktop-nav" aria-label={ui("navigation")}>{links.map(([href,label])=><a key={href} href={href} data-content-key={`nav.${label}`}>{t(label)}</a>)}</nav>
   <div className="public-header-actions"><LocaleSwitcher current={locale} appearance="light"/>
    <Link href={`/${locale}/login`} data-content-key="nav.clientArea" className="public-client-link">{t("clientArea")}<span aria-hidden>↗</span></Link>
    <button type="button" className="public-menu-toggle" aria-controls="public-mobile-menu" aria-expanded={open} aria-label={open?ui("closeMenu"):ui("menu")} onClick={()=>setOpen(!open)}><span aria-hidden>{open?"×":"☰"}</span></button>
   </div>
  </div>
  {open&&<nav id="public-mobile-menu" className="public-mobile-nav" aria-label={ui("navigation")}>{links.map(([href,label])=><a key={href} href={href} data-content-key={`nav.${label}`} onClick={()=>setOpen(false)}>{t(label)}<span aria-hidden>↗</span></a>)}<Link href={`/${locale}/login`} data-content-key="nav.clientArea">{t("clientArea")}<span aria-hidden>↗</span></Link></nav>}
 </header>;
}
