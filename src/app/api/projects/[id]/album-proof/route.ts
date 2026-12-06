import {NextResponse,type NextRequest} from "next/server";
import {requireRole} from "@/lib/session";
import {prisma} from "@/lib/prisma";
import {hasValidSameOrigin} from "@/lib/security";
import {readJsonBody,jsonBodyErrorStatus} from "@/lib/json-body";
import {rateLimit} from "@/lib/rate-limit";
import {parseProofPublication,proofPhotoIds} from "@/modules/projects/album-proof-policy";
import {revalidatePath} from "next/cache";

export async function POST(request:NextRequest,{params}:{params:Promise<{id:string}>}){
 const user=await requireRole("ADMIN");if(!user)return NextResponse.json({error:"unauthorized"},{status:401});
 if(!request.headers.has("origin")||!hasValidSameOrigin(request))return NextResponse.json({error:"origin"},{status:403});
 if(!(await rateLimit(`proof-publish:${user.id}`,30,60_000)).ok)return NextResponse.json({error:"busy"},{status:429});
 const {id}=await params;if(!id||id.length>128)return NextResponse.json({error:"invalid"},{status:400});
 let input;try{input=parseProofPublication(await readJsonBody(request,64*1024));}catch(e){return NextResponse.json({error:"invalid_body"},{status:jsonBodyErrorStatus(e)});}
 if(!input)return NextResponse.json({error:"invalid"},{status:400});
 try{
 const result=await prisma.$transaction(async tx=>{
  const rows=await tx.$queryRaw<{id:string}[]>`SELECT "id" FROM "Project" WHERE "id" = ${id} FOR UPDATE`;if(!rows.length)return {status:404,error:"not_found"};
  const latest=await tx.albumProof.findFirst({where:{projectId:id},orderBy:{version:"desc"},select:{version:true}});
  if((latest?.version??0)!==input.version)return {status:409,error:"conflict"};
  const ids=proofPhotoIds(input.pages);if(await tx.photo.count({where:{projectId:id,id:{in:ids},trashedAt:null}})!==ids.length)return {status:400,error:"invalid_photos"};
  const proof=await tx.albumProof.create({data:{projectId:id,title:input.title,pages:input.pages,version:input.version+1},select:{id:true,version:true}});
  return {status:200,proof};
 });
 if(result.status===200)for(const locale of ["es","en","fr"]){revalidatePath(`/${locale}/admin/projects/${id}`);revalidatePath(`/${locale}/app/projects/${id}`);}
 return NextResponse.json(result,{status:result.status});
 }catch{return NextResponse.json({error:"unavailable"},{status:503});}
}
