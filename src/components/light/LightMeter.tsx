"use client";

import { useEffect, useState } from "react";
import { measuredAction } from "@/app/light/actions";
import { button } from "@/components/ui/styles";
import { LABELS } from "@/lib/labels";
import { levelFromLux, luxFromPaper, readExposure, type Level } from "@/lib/light";

type Sensor = { illuminance: number; start(): void; stop(): void; onreading: (() => void) | null; onerror: (() => void) | null };
type Result = { source: "sensor"; lux: number; level: Level } | { source: "camera_estimate"; level: Level };

export function LightMeter({ roomId }: { roomId: string }) {
  const [hasSensor, setHasSensor] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [message, setMessage] = useState("");

  // Only known in the browser, so it cannot be decided while rendering on the server.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setHasSensor("AmbientLightSensor" in window), []);

  function readSensor() {
    setMessage("Reading…");
    const failed = () => setMessage("The light sensor could not be read on this device.");
    try {
      const Ambient = (window as unknown as { AmbientLightSensor: new () => Sensor }).AmbientLightSensor;
      const sensor = new Ambient();
      sensor.onreading = () => {
        const lux = Math.round(sensor.illuminance);
        setResult({ source: "sensor", lux, level: levelFromLux(lux) });
        setMessage("");
        sensor.stop();
      };
      sensor.onerror = failed;
      sensor.start();
    } catch {
      failed();
    }
  }

  async function readPhoto(file: File | undefined) {
    if (!file) return;
    setResult(null);
    const exposure = readExposure(await file.arrayBuffer());
    if (!exposure) {
      return setMessage("This photo carries no exposure information, so it cannot be used. Take a new one with the camera, or choose the level yourself below.");
    }
    setResult({ source: "camera_estimate", level: levelFromLux(luxFromPaper(exposure)) });
    setMessage("");
  }

  async function save() {
    if (!result) return;
    const saved = await measuredAction(roomId, result.source === "sensor" ? { source: "sensor", lux: result.lux } : result);
    setMessage(saved ? "Saved." : "That could not be saved.");
    if (saved) setResult(null);
  }

  return (
    <div className="space-y-4">
      {hasSensor ? <button type="button" onClick={readSensor} className={button.secondary}>Read the light sensor</button> : null}
      <div>
        <label htmlFor="paper" className="mb-1 block font-medium">Estimate with the camera</label>
        <p id="paper-hint" className="mb-2 text-sm text-muted">
          Put a sheet of white paper where the plant stands, facing the light. Photograph it so the paper fills the frame, without flash and without casting your shadow on it. The photo stays on your device.
        </p>
        <input id="paper" type="file" accept="image/jpeg" capture="environment" aria-describedby="paper-hint"
          onChange={(e) => readPhoto(e.target.files?.[0])} className="w-full rounded-control border border-line bg-surface px-3 py-2.5" />
      </div>
      {result ? (
        <div className="rounded-control bg-sprout px-3 py-2">
          <p role="status" className="font-medium">
            {result.source === "sensor" ? `Sensor: ${result.lux} lux. ` : "Camera estimate (rough): "}{LABELS.light[result.level]}
          </p>
          <button type="button" onClick={save} className={`${button.secondary} mt-2`}>Save for this room</button>
        </div>
      ) : null}
      {message ? <p role="status">{message}</p> : null}
    </div>
  );
}
