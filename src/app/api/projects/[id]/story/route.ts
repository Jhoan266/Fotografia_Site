import { NextResponse, type NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { hasValidSameOrigin } from "@/lib/security";
import { parseStoryInput } from "@/modules/projects/story-policy";
import { readJsonBody, jsonBodyErrorStatus } from "@/lib/json-body";
import { rateLimit } from "@/lib/rate-limit";

export async function POST(request: NextRequest, { params }: { params: Promise<{id:string}> }) {
  const user = await requireRole("ADMIN");
  if (!user) return NextResponse.json({error:"unauthorized"},{status:401});
  if (!request.headers.has("origin") || !hasValidSameOrigin(request)) return NextResponse.json({error:"invalid_origin"},{status:403});
  if (!(await rateLimit(`story:${user.id}`,60,60_000)).ok) return NextResponse.json({error:"busy"},{status:429});
  const {id} = await params;
  if (!id || id.length > 128) return NextResponse.json({error:"invalid"},{status:400});
  let input;
  try { input = parseStoryInput(await readJsonBody(request,24*1024)); }
  catch(error) { return NextResponse.json({error:"invalid_body"},{status:jsonBodyErrorStatus(error)}); }
  if (!input) return NextResponse.json({error:"invalid"},{status:400});
  let result;
  try { result = await prisma.$transaction(async tx => {
    await tx.$queryRaw`SELECT "id" FROM "Project" WHERE "id" = ${id} FOR UPDATE`;
    const project = await tx.project.findUnique({where:{id},select:{storyVersion:true}});
    if (!project) return {status:404,error:"not_found"};
    if (project.storyVersion !== input.version) return {status:409,error:"conflict"};
    const photos = await tx.photo.count({where:{id:{in:input.items.map(item=>item.photoId)},projectId:id,trashedAt:null}});
    if (photos !== input.items.length) return {status:400,error:"invalid_photos"};
    const saved = await tx.project.update({where:{id},data:{storyEnabled:input.storyEnabled,storyTitle:input.storyTitle,storyIntro:input.storyIntro,storyItems:input.items,storyVersion:{increment:1}},select:{storyVersion:true}});
    return {status:200,version:saved.storyVersion};
  }); } catch {
    return NextResponse.json({error:"unavailable"},{status:503});
  }
  if (result.status===200) for (const locale of ["es","en","fr"]) {
    revalidatePath(`/${locale}/admin/projects/${id}`);
    revalidatePath(`/${locale}/app/projects/${id}`);
  }
  return NextResponse.json(result,{status:result.status});
}
