"use client";

import { useEffect, useState } from "react";
import { subscribeAction, unsubscribeAction } from "@/app/notifications/actions";
import { button } from "@/components/ui/styles";

type State = "checking" | "unsupported" | "off" | "on" | "blocked" | "failed";

const TEXT: Record<State, string> = {
  checking: "Checking this device…",
  unsupported: "This browser cannot receive push reminders. On an iPhone or iPad, add Planty to the Home Screen and open it from there.",
  off: "Push reminders are off on this device.",
  on: "Push reminders are on for this device.",
  blocked: "Notifications are blocked. Allow them for Planty in your browser settings.",
  failed: "Push could not be turned on. Try again.",
};

const keyBytes = (key: string) => Uint8Array.from(atob(key.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

export function PushToggle({ publicKey }: { publicKey: string }) {
  const [state, setState] = useState<State>("checking");

  useEffect(() => {
    const read = async () => {
      if (!("serviceWorker" in navigator) || !("PushManager" in window)) return "unsupported";
      const registration = await navigator.serviceWorker.register("/sw.js");
      return (await registration.pushManager.getSubscription()) ? "on" : "off";
    };
    read().then(setState, () => setState("failed"));
  }, []);

  async function turnOn() {
    try {
      if ((await Notification.requestPermission()) !== "granted") return setState("blocked");
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(publicKey) });
      const { endpoint, keys } = subscription.toJSON();
      setState((await subscribeAction({ endpoint: endpoint!, p256dh: keys!.p256dh, auth: keys!.auth })) ? "on" : "failed");
    } catch {
      setState("failed");
    }
  }

  async function turnOff() {
    const subscription = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
    if (subscription) {
      await unsubscribeAction(subscription.endpoint);
      await subscription.unsubscribe();
    }
    setState("off");
  }

  return (
    <div className="space-y-3">
      <p role="status">{TEXT[state]}</p>
      {state === "off" || state === "failed" ? <button type="button" onClick={turnOn} className={button.secondary}>Turn on push reminders</button> : null}
      {state === "on" ? <button type="button" onClick={turnOff} className={button.secondary}>Turn off push reminders</button> : null}
    </div>
  );
}
