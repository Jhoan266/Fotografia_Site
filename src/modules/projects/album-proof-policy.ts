export type ProofPage = { photoIds: string[]; caption: string };
export const MAX_PROOF_PAGES = 20;
const text=(value:unknown,max:number):value is string=>typeof value==="string"&&value.length<=max&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value);
export function readProofPages(value:unknown):ProofPage[]|null {
  if(!Array.isArray(value)||!value.length||value.length>MAX_PROOF_PAGES)return null;
  const pages:ProofPage[]=[];
  for(const page of value){if(!page||!Array.isArray(page.photoIds)||!page.photoIds.length||page.photoIds.length>2||!page.photoIds.every((id:unknown)=>text(id,128)&&id.length>0)||new Set(page.photoIds).size!==page.photoIds.length||!text(page.caption,500))return null;pages.push({photoIds:page.photoIds,caption:page.caption.trim()});}
  return pages;
}
export function parseProofPublication(value:unknown){
  if(!value||typeof value!=="object")return null;const p=value as Record<string,unknown>,pages=readProofPages(p.pages);
  if(!text(p.title,140)||!p.title.trim()||!Number.isSafeInteger(p.version)||Number(p.version)<0||Number(p.version)>999999999||!pages)return null;
  return {title:p.title.trim(),version:Number(p.version),pages};
}
export function parseProofReview(value:unknown){
  if(!value||typeof value!=="object")return null;const p=value as Record<string,unknown>;
  if(!text(p.proofId,128)||!p.proofId)return null;
  if(p.action==="approve")return p.reviewed===true?{action:"approve" as const,proofId:p.proofId}:null;
  if(p.action!=="comment"||!Number.isInteger(p.page)||Number(p.page)<0||Number(p.page)>=MAX_PROOF_PAGES||!text(p.text,1000)||!p.text.trim())return null;
  return {action:"comment" as const,proofId:p.proofId,page:Number(p.page),text:p.text.trim()};
}
export function proofPhotoIds(pages:ProofPage[]){return [...new Set(pages.flatMap(page=>page.photoIds))];}
