"use client";

import { useEffect, useState } from "react";
import { button } from "@/components/ui/styles";

const input = (name: string) => document.getElementById(`field-${name}`) as HTMLInputElement | HTMLSelectElement | null;

/** Fills the form from the browser: time zone on first setup, coordinates on request. */
export function LocationHelper({ detectTimezone }: { detectTimezone: boolean }) {
  const [status, setStatus] = useState("");

  useEffect(() => {
    const select = input("timezone") as HTMLSelectElement | null;
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (detectTimezone && select && [...select.options].some((o) => o.value === zone)) select.value = zone;
  }, [detectTimezone]);

  function locate() {
    if (!navigator.geolocation) return setStatus("This browser cannot share a location.");
    setStatus("Finding you…");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        // Two decimals (about 1 km) is plenty for weather and avoids storing a home address.
        input("latitude")!.value = coords.latitude.toFixed(2);
        input("longitude")!.value = coords.longitude.toFixed(2);
        setStatus("Location filled in. Save to keep it.");
      },
      () => setStatus("Location was not shared. You can type coordinates or leave them empty."),
    );
  }

  return (
    <div>
      <button type="button" className={button.secondary} onClick={locate}>Use my current location</button>
      <p role="status" className="mt-1 text-sm text-muted">{status}</p>
    </div>
  );
}
