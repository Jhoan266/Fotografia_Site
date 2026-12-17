import sharp from "sharp";

/** Lado largo máximo de las imágenes del estudio; ampliar no añade detalle y pesa más. */
export const maxImageSide = 2400;

/** Valida un JPEG, PNG o WebP y lo devuelve como WebP (conserva la transparencia) de hasta 2400 px de lado largo. */
export async function normalizeEditorialImage(bytes: Buffer): Promise<Buffer> {
  const image = sharp(bytes, { limitInputPixels: 64_000_000, failOn: "error" });
  const { format } = await image.metadata();
  if (!format || !["jpeg", "png", "webp"].includes(format)) throw new Error("Invalid format");
  return image
    .rotate()
    .resize({ width: maxImageSide, height: maxImageSide, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 85 })
    .timeout({ seconds: 20 })
    .toBuffer();
}
