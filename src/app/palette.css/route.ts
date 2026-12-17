import { createHash } from "node:crypto";
import { readPaletteCSS } from "@/modules/editorial/queries";

export const dynamic = "force-dynamic";

/** Paleta publicada. Sin paleta personalizada devuelve un archivo vacío. */
export async function GET(request: Request) {
  const css = await readPaletteCSS(false);
  const etag = `"${createHash("sha1").update(css).digest("hex").slice(0, 16)}"`;
  const headers = {
    "Content-Type": "text/css; charset=utf-8",
    "Cache-Control": "public, max-age=0, must-revalidate",
    ETag: etag,
  };
  if (request.headers.get("if-none-match") === etag) return new Response(null, { status: 304, headers });
  return new Response(css, { headers });
}
