/* Runs in the browser. Phone photos are often larger than the server accepts,
   so big pictures are scaled down before they are sent. */

export const UPLOAD_LIMIT_BYTES = 8 * 1024 * 1024;
const SHRINK_ABOVE_BYTES = 2 * 1024 * 1024;
const LONGEST_SIDE = 2000;

async function shrink(file: File): Promise<File> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, LONGEST_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const context = canvas.getContext("2d")!;
    context.fillStyle = "#fff"; // JPEG has no transparency
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.85));
    return blob && blob.size < file.size ? new File([blob], "photo.jpg", { type: "image/jpeg" }) : file;
  } catch {
    return file; // Not a picture this browser can read; the size check below still applies.
  }
}

/** Shrinks large pictures in the form. Returns the name of a field that is still too big. */
export async function shrinkPhotos(data: FormData): Promise<string | null> {
  for (const [name, value] of Array.from(data.entries())) {
    if (!(value instanceof File) || value.size <= SHRINK_ABOVE_BYTES) continue;
    const smaller = await shrink(value);
    if (smaller.size > UPLOAD_LIMIT_BYTES) return name;
    data.set(name, smaller);
  }
  return null;
}
