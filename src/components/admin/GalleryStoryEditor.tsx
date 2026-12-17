"use client";

import Image from "next/image";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { availableStoryItems, MAX_STORY_ITEMS, type StoryItem } from "@/modules/projects/story-policy";

export function GalleryStoryEditor({projectId,photos,initial}:{projectId:string;photos:{id:string;filename:string;thumbUrl:string}[];initial:{enabled:boolean;title:string;intro:string;items:unknown;version:number}}) {
  const t=useTranslations("story"), [enabled,setEnabled]=useState(initial.enabled), [title,setTitle]=useState(initial.title), [intro,setIntro]=useState(initial.intro);
  const [items,setItems]=useState<StoryItem[]>(()=>availableStoryItems(initial.items,new Set(photos.map(p=>p.id))));
  const [version,setVersion]=useState(initial.version),[busy,setBusy]=useState(false),[status,setStatus]=useState("");
  function move(index:number,direction:number){const target=index+direction;if(target<0||target>=items.length)return;const next=[...items];[next[index],next[target]]=[next[target],next[index]];setItems(next);}
  async function save(event:React.FormEvent){event.preventDefault();if(busy)return;setBusy(true);setStatus("");try{const r=await fetch(`/api/projects/${projectId}/story`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({enabled,title,intro,items,version})});const result=await r.json();if(!r.ok){setStatus(result.error==="conflict"?"conflict":"error");return;}setVersion(result.version);setStatus("saved");}catch{setStatus("error");}finally{setBusy(false);}}
  return <section id="session-story" className="ds-card story-editor mt-8 p-5 md:p-6"><p className="section-label">{t("eyebrow")}</p><h2>{t("editorTitle")}</h2><p>{t("editorHelp")}</p>
    <form onSubmit={save} aria-busy={busy}><fieldset disabled={busy}>
      <label className="story-toggle"><input type="checkbox" checked={enabled} onChange={event=>setEnabled(event.target.checked)} /><span>{t("enable")}</span></label>
      <label><span>{t("heading")}</span><input className="input-field" maxLength={140} value={title} onChange={event=>setTitle(event.target.value)} /></label>
      <label><span>{t("introLabel")}</span><textarea className="input-field" rows={4} maxLength={2000} required={enabled} value={intro} onChange={event=>setIntro(event.target.value)} /></label>
      <p className="story-help">{t("choose",{max:MAX_STORY_ITEMS})}</p>
      <label><span>{t("addPhoto")}</span><select className="input-field" value="" disabled={items.length>=MAX_STORY_ITEMS} onChange={event=>{if(event.target.value&&items.length<MAX_STORY_ITEMS)setItems([...items,{photoId:event.target.value,caption:""}]);}}><option value="">{t("choosePhoto")}</option>{photos.filter(photo=>!items.some(item=>item.photoId===photo.id)).map(photo=><option value={photo.id} key={photo.id}>{photo.filename}</option>)}</select></label>
      <ol className="story-editor-items">{items.map((item,index)=>{const photo=photos.find(p=>p.id===item.photoId)!;return <li key={item.photoId}><Image src={photo.thumbUrl} alt={photo.filename} width={90} height={90} unoptimized /><div><p>{photo.filename}</p><label><span>{t("caption")}</span><input className="input-field" maxLength={240} value={item.caption} onChange={event=>setItems(items.map((entry,i)=>i===index?{...entry,caption:event.target.value}:entry))} /></label><div className="story-order"><button type="button" className="btn-ghost" disabled={index===0} onClick={()=>move(index,-1)} aria-label={t("moveUp",{name:photo.filename})}>↑</button><button type="button" className="btn-ghost" disabled={index===items.length-1} onClick={()=>move(index,1)} aria-label={t("moveDown",{name:photo.filename})}>↓</button><button type="button" className="btn-ghost" onClick={()=>setItems(items.filter(entry=>entry.photoId!==item.photoId))}>{t("remove")}</button></div></div></li>;})}</ol>
      <button className="ds-button" type="submit" disabled={enabled&&(!intro.trim()||!items.length)}>{busy?t("saving"):t("save")}</button>
    </fieldset><p role="status" aria-live="polite">{status?t(status):""}</p></form>
  </section>;
}
