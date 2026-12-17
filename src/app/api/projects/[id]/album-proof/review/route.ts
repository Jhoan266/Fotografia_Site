import {NextResponse,type NextRequest} from "next/server";
import {requireRole} from "@/lib/session";
import {prisma} from "@/lib/prisma";
import {hasValidSameOrigin} from "@/lib/security";
import {readJsonBody,jsonBodyErrorStatus} from "@/lib/json-body";
import {rateLimit} from "@/lib/rate-limit";
import {parseProofReview,readProofPages,proofPhotoIds} from "@/modules/projects/album-proof-policy";
import {isGalleryAvailable} from "@/modules/projects/delivery-policy";
import {revalidatePath} from "next/cache";

export async function POST(request:NextRequest,{params}:{params:Promise<{id:string}>}){
 const user=await requireRole("CLIENT");if(!user)return NextResponse.json({error:"unauthorized"},{status:401});
 if(!request.headers.has("origin")||!hasValidSameOrigin(request))return NextResponse.json({error:"origin"},{status:403});
 if(!(await rateLimit(`proof-review:${user.id}`,30,60_000)).ok)return NextResponse.json({error:"busy"},{status:429});
 const {id}=await params;if(!id||id.length>128)return NextResponse.json({error:"invalid"},{status:400});
 let input;try{input=parseProofReview(await readJsonBody(request,8*1024));}catch(e){return NextResponse.json({error:"invalid_body"},{status:jsonBodyErrorStatus(e)});}
 if(!input)return NextResponse.json({error:"invalid"},{status:400});
 try{
 const result=await prisma.$transaction(async tx=>{
  await tx.$queryRaw`SELECT "id" FROM "Project" WHERE "id" = ${id} FOR UPDATE`;
  const project=await tx.project.findUnique({where:{id},include:{client:true}});
  if(!project||project.client.userId!==user.id||!isGalleryAvailable(project))return {status:403,error:"forbidden"};
  const proof=await tx.albumProof.findFirst({where:{projectId:id},orderBy:{version:"desc"}});
  if(!proof||proof.id!==input.proofId)return {status:409,error:"stale"};
  const pages=readProofPages(proof.pages);if(!pages)return {status:409,error:"incomplete"};
  const ids=proofPhotoIds(pages);if(await tx.photo.count({where:{projectId:id,id:{in:ids},trashedAt:null}})!==ids.length)return {status:409,error:"incomplete"};
  if(input.action==="approve"){
   if(!proof.approvedAt)await tx.albumProof.update({where:{id:proof.id},data:{approvedAt:new Date(),approvedById:user.id}});
  }else{
   if(proof.approvedAt)return {status:409,error:"approved"};
   if(input.page>=pages.length)return {status:400,error:"invalid_page"};
   if(await tx.albumProofComment.count({where:{proofId:proof.id}})>=200)return {status:409,error:"comment_limit"};
   await tx.albumProofComment.create({data:{proofId:proof.id,page:input.page,text:input.text}});
  }
  return {status:200,ok:true};
 });
 if(result.status===200)for(const locale of ["es","en","fr"]){revalidatePath(`/${locale}/admin/projects/${id}`);revalidatePath(`/${locale}/app/projects/${id}`);}
 return NextResponse.json(result,{status:result.status});
 }catch{return NextResponse.json({error:"unavailable"},{status:503});}
}
