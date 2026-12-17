import { NextResponse } from "next/server";
import { layoutFromValue } from "@/modules/editorial/design";
import { prisma } from "@/lib/prisma";
import { requireEditor } from "@/modules/editorial/access";
import { getStorageProvider } from "@/modules/storage";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  if (!/^[a-z0-9-]{1,100}$/i.test(id))
    return new NextResponse(null, { status: 404 });
  const asset = await prisma.editorialAsset.findUnique({ where: { id } });
  if (!asset) return new NextResponse(null, { status: 404 });
  const font = asset.mime === "font/woff2";
  const modules = await prisma.editorialModule.findMany({
    where: { OR: (font ? ["/layout", "/design"] : ["/media"]).map((suffix) => ({ id: { endsWith: suffix } })) },
    select: { published: true },
  });
  const visible = modules.some(({ published }) => {
    if (!published || typeof published !== "object" || Array.isArray(published)) return false;
    if (!font) return Object.values(published).includes("/api/editorial/assets/" + id);
    const reference = "asset-" + id;
    if (published.bodyFont === reference || published.displayFont === reference) return true;
    const layout = layoutFromValue(typeof published.layout === "string" ? published.layout : undefined);
    return Object.values(layout ?? {}).some((rules) => Object.values(rules).some((rule) => rule.font === reference));
  });
  if (!visible && !(await requireEditor())) return new NextResponse(null, { status: 404 });
  try {
    const data = await getStorageProvider().get(asset.storageKey);
    return new NextResponse(new Uint8Array(data), {
      headers: {
        "Content-Type": asset.mime,
        "Cache-Control": visible ? "public, max-age=86400" : "private, no-store",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; sandbox",
      },
    });
  } catch {
    return new NextResponse(null, { status: 404 });
  }
}
