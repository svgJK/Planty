"use client";
/* Signing in or out reloads the page on purpose, so no cached private screen survives. */
/* eslint-disable @next/next/no-location-assign-relative-destination */

import { authClient } from "@/lib/auth-client";
import { button } from "@/components/ui/styles";

export function LogoutButton() {
  return (
    <button type="button" className={button.secondary} onClick={async () => { await authClient.signOut(); window.location.assign("/"); }}>
      Log out
    </button>
  );
}
