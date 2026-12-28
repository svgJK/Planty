import sharp from "sharp";

export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
export class InvalidImage extends Error {}

/**
 * Decides the type from the bytes (not the file name), turns the picture upright,
 * shrinks it and re-encodes it. Re-encoding drops metadata such as GPS position.
 */
export async function processImage(input: Buffer) {
  if (input.length === 0) throw new InvalidImage("Choose a photo to upload");
  if (input.length > MAX_UPLOAD_BYTES) throw new InvalidImage("Photos can be at most 8 MB");
  const unreadable = "Use a JPEG, PNG or WebP photo";
  try {
    const image = sharp(input, { limitInputPixels: 50_000_000 });
    const { format } = await image.metadata();
    if (!["jpeg", "png", "webp"].includes(format ?? "")) throw new InvalidImage(unreadable);
    return await image.rotate().resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 }).toBuffer({ resolveWithObject: true });
  } catch (error) {
    throw error instanceof InvalidImage ? error : new InvalidImage(unreadable);
  }
}
