"use client";

import Image from "next/image";
import { useState } from "react";
import { useTranslations } from "next-intl";

export function GalleryStory({title,intro,photos}:{title:string;intro:string;photos:{id:string;src:string;caption:string;filename:string}[]}){
  const t=useTranslations("story"),[index,setIndex]=useState(0);
  const photo=photos[index];if(!photo)return null;
  return <section className="gallery-story" aria-label={t("presentation")}>
    <div className="story-letter"><p className="portal-eyebrow">{t("eyebrow")}</p><h2>{title||t("defaultTitle")}</h2><p className="story-intro">{intro}</p><p className="story-signature">{t("fromPhotographer")}</p><a className="portal-button ds-focus" href="#gallery-photos">{t("allPhotos")} <span aria-hidden="true">↗</span></a></div>
    <div className="story-frame"><figure><div className="story-image"><Image src={photo.src} alt={photo.caption||photo.filename} fill sizes="(max-width:760px) 100vw, 65vw" unoptimized /></div><figcaption>{photo.caption||t("imageNumber",{number:index+1})}</figcaption></figure><div className="story-playback"><button type="button" disabled={index===0} onClick={()=>setIndex(index-1)} aria-label={t("previous")}>←</button><p aria-live="polite" aria-atomic="true">{t("position",{current:index+1,total:photos.length})}</p><button type="button" disabled={index===photos.length-1} onClick={()=>setIndex(index+1)} aria-label={t("next")}>→</button></div></div>
  </section>;
}
