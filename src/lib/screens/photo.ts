/** Shrinks a page photo in the browser. Redrawing also drops the location and other data phones add. */
const LONG_SIDE = 1600;
/** Pages of one lesson. */
export const MAX_PAGES = 4;

export function fitWithin(width: number, height: number, max = LONG_SIDE) {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

/** The photo as base64 JPEG, without the data-URL prefix. */
export async function shrinkPhoto(file: Blob): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  Object.assign(canvas, fitWithin(bitmap.width, bitmap.height));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas_unavailable");
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.8).split(",")[1];
}
