import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { fit, levelFromLux, luxFromPaper, readExposure } from "@/lib/light";

const jpeg = (exif?: Record<string, string>) => {
  const image = sharp({ create: { width: 8, height: 8, channels: 3, background: "#fff" } }).jpeg();
  return (exif ? image.withExif({ IFD2: exif }) : image).toBuffer();
};

describe("light", () => {
  it("uses the University of Maryland bands, in lux", () => {
    expect([200, 1000, 2000, 6000, 20000].map(levelFromLux)).toEqual(["low", "low", "medium", "bright_indirect", "direct"]);
  });

  it("estimates the light on white paper from the camera's exposure", () => {
    // f/2, 1/100 s, ISO 100: 49.09 * 4 / (0.01 * 100) = 196 lux
    expect(Math.round(luxFromPaper({ fNumber: 2, exposureTime: 0.01, iso: 100 }))).toBe(196);
  });

  it("reads exposure data from a photo, and says nothing when there is none", async () => {
    const photo = await jpeg({ FNumber: "18/10", ExposureTime: "1/50", ISOSpeedRatings: "200" });
    expect(readExposure(new Uint8Array(photo).buffer)).toEqual({ fNumber: 1.8, exposureTime: 0.02, iso: 200 });
    expect(readExposure(new Uint8Array(await jpeg()).buffer)).toBeNull();
    expect(readExposure(new Uint8Array([1, 2, 3]).buffer)).toBeNull();
  });

  it("compares a spot with what a species needs", () => {
    expect(fit("medium", "medium", "bright_indirect")).toBe("fits");
    expect(fit("low", "medium", "direct")).toBe("too_dim");
    expect(fit("direct", "low", "medium")).toBe("too_bright");
    expect(fit(null, "low", "medium")).toBe("unknown");
    expect(fit("low", null, null)).toBe("unknown");
  });
});
