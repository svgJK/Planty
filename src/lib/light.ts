/*
 * Light levels follow University of Maryland Extension, "Natural lighting for indoor plants":
 * low up to 100 foot-candles, medium to 500, high (bright, indirect) to 1000, direct sun above.
 * https://extension.umd.edu/resource/natural-lighting-indoor-plants
 */
export type Level = "low" | "medium" | "bright_indirect" | "direct";
const ORDER: Level[] = ["low", "medium", "bright_indirect", "direct"];
const LUX_PER_FOOTCANDLE = 10.764;

export function levelFromLux(lux: number): Level {
  const fc = lux / LUX_PER_FOOTCANDLE;
  return fc <= 100 ? "low" : fc <= 500 ? "medium" : fc <= 1000 ? "bright_indirect" : "direct";
}

export type Exposure = { fNumber: number; exposureTime: number; iso: number };

/*
 * A reflected-light reading: luminance = 12.5 * N² / (t * ISO), and white paper
 * reflecting about 80% of the light on it gives illuminance = π * luminance / 0.8.
 * It is rough: enough to pick a band, never shown as a lux figure.
 */
export const luxFromPaper = ({ fNumber, exposureTime, iso }: Exposure) =>
  ((Math.PI * 12.5) / 0.8) * (fNumber ** 2 / (exposureTime * iso));

/** Exposure settings from a JPEG's EXIF block, or null if it does not carry them. */
export function readExposure(buffer: ArrayBuffer): Exposure | null {
  try {
    const view = new DataView(buffer);
    if (view.getUint16(0) !== 0xffd8) return null;
    for (let at = 2; at + 10 < view.byteLength; at += 2 + view.getUint16(at + 2)) {
      if (view.getUint16(at) === 0xffe1 && view.getUint32(at + 4) === 0x45786966) return fromTiff(view, at + 10);
    }
    return null;
  } catch {
    return null; // A truncated or malformed block reads past the end.
  }
}

function fromTiff(view: DataView, start: number): Exposure | null {
  const little = view.getUint16(start) === 0x4949;
  const u16 = (at: number) => view.getUint16(start + at, little);
  const u32 = (at: number) => view.getUint32(start + at, little);
  const find = (directory: number, tag: number) => {
    for (let i = 0; i < u16(directory); i++) {
      const entry = directory + 2 + i * 12;
      if (u16(entry) === tag) return entry;
    }
    return null;
  };
  const pointer = find(u32(4), 0x8769);
  if (pointer === null) return null;
  const exif = u32(pointer + 8);
  const ratio = (tag: number) => {
    const entry = find(exif, tag);
    return entry === null ? 0 : u32(u32(entry + 8)) / u32(u32(entry + 8) + 4);
  };
  const isoEntry = find(exif, 0x8827);
  const found = { fNumber: ratio(0x829d), exposureTime: ratio(0x829a), iso: isoEntry === null ? 0 : u16(isoEntry + 8) };
  return Object.values(found).every((v) => Number.isFinite(v) && v > 0) ? found : null;
}

/** Whether a spot suits what a species needs. */
export function fit(level: Level | null, min: Level | null, max: Level | null): "fits" | "too_dim" | "too_bright" | "unknown" {
  if (!level || !min || !max) return "unknown";
  if (ORDER.indexOf(level) < ORDER.indexOf(min)) return "too_dim";
  return ORDER.indexOf(level) > ORDER.indexOf(max) ? "too_bright" : "fits";
}
