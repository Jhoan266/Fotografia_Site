import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { requireEditor } from "@/modules/editorial/access";
import { readUploadForm } from "@/modules/photos/upload-body";
import { hasValidSameOrigin, sanitizeFilename } from "@/lib/security";
import { getStorageProvider } from "@/modules/storage";
import { prisma } from "@/lib/prisma";

let busy = false;
export async function POST(request: NextRequest) {
  if (!(await requireEditor()))
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (!request.headers.has("origin") || !hasValidSameOrigin(request))
    return NextResponse.json({ error: "origin" }, { status: 403 });
  if (busy) return NextResponse.json({ error: "busy" }, { status: 429 });
  busy = true;
  const storage = getStorageProvider();
  let key: string | undefined;
  try {
    const form = await readUploadForm(request, 10 * 1024 * 1024 + 65536);
    const file = form.get("file");
    if (!(file instanceof File) || file.size > 10 * 1024 * 1024) throw new Error("Invalid file");
    const bytes = Buffer.from(await file.arrayBuffer());
    const font = form.get("kind") === "font";
    let data: Buffer;
    if (font) {
      // WOFF2 header: signature, total length, tables, reserved and decoded size.
      if (
        bytes.length < 48 || bytes.length > 2 * 1024 * 1024 ||
        bytes.toString("ascii", 0, 4) !== "wOF2" ||
        bytes.readUInt32BE(8) !== bytes.length ||
        bytes.readUInt16BE(12) < 1 || bytes.readUInt16BE(14) !== 0 ||
        bytes.readUInt32BE(16) > 16 * 1024 * 1024
      ) throw new Error("Invalid font");
      data = bytes;
    } else {
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new Error("Invalid image");
      const image = sharp(bytes, { limitInputPixels: 64_000_000, failOn: "error" });
      const { format } = await image.metadata();
      if (!format || !["jpeg", "png", "webp"].includes(format)) throw new Error("Invalid format");
      data = await image
        .rotate()
        .resize({ width: 3000, withoutEnlargement: true })
        .webp({ quality: 90 })
        .timeout({ seconds: 20 })
        .toBuffer();
    }
    key = "editorial/" + randomUUID() + (font ? ".woff2" : ".webp");
    await storage.put(key, data);
    const asset = await prisma.editorialAsset.create({
      data: {
        storageKey: key,
        mime: font ? "font/woff2" : "image/webp",
        filename: sanitizeFilename(file.name),
      },
    });
    return NextResponse.json({ id: asset.id, filename: asset.filename, mime: asset.mime, url: "/api/editorial/assets/" + asset.id });
  } catch {
    if (key) await storage.delete(key).catch(() => undefined);
    return NextResponse.json({ error: "invalid_asset" }, { status: 400 });
  } finally {
    busy = false;
  }
}
