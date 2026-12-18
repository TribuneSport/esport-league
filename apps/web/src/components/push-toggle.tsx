"use client";

import { useEffect, useState } from "react";
import {
  removePushSubscription,
  savePushSubscription,
} from "@/app/notifications/push-actions";

type State = "loading" | "unsupported" | "denied" | "off" | "on";

function urlBase64ToUint8Array(base64: string) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

export function PushToggle({ publicKey }: { publicKey: string }) {
  const [state, setState] = useState<State>("loading");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function init() {
      if (
        !publicKey ||
        !("serviceWorker" in navigator) ||
        !("PushManager" in window) ||
        !("Notification" in window)
      ) {
        setState("unsupported");
        return;
      }
      if (Notification.permission === "denied") {
        setState("denied");
        return;
      }
      await navigator.serviceWorker.register("/sw.js");
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      setState(sub ? "on" : "off");
    }
    init().catch(() => setState("unsupported"));
  }, [publicKey]);

  async function enable() {
    setBusy(true);
    setError("");
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setState(permission === "denied" ? "denied" : "off");
        return;
      }
      await navigator.serviceWorker.register("/sw.js");
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey),
      });
      const json = sub.toJSON();
      if (!json.endpoint || !json.keys?.p256dh || !json.keys.auth) {
        throw new Error("Abonnement incomplet");
      }
      await savePushSubscription({
        endpoint: json.endpoint,
        p256dh: json.keys.p256dh,
        auth: json.keys.auth,
      });
      setState("on");
    } catch {
      setError("Impossible d’activer les notifications sur cet appareil.");
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    setBusy(true);
    setError("");
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        await removePushSubscription(sub.endpoint);
        await sub.unsubscribe();
      }
      setState("off");
    } catch {
      setError("Impossible de désactiver les notifications.");
    } finally {
      setBusy(false);
    }
  }

  if (state === "loading") return null;

  return (
    <div className="mb-5 rounded-xl border border-blue-500/20 bg-[color:var(--el-surface-2)] p-4 text-sm">
      {state === "unsupported" && (
        <p className="text-gray-400">
          Les notifications hors du site ne sont pas disponibles sur cet appareil. Sur
          iPhone, ajoute d’abord le site à ton écran d’accueil.
        </p>
      )}
      {state === "denied" && (
        <p className="text-gray-400">
          Les notifications sont bloquées pour ce site : autorise-les dans les réglages de
          ton navigateur, puis recharge la page.
        </p>
      )}
      {state === "off" && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-gray-300">
            Reçois les alertes (matchs, résultats…) même quand le site est fermé.
          </p>
          <button
            type="button"
            onClick={enable}
            disabled={busy}
            className="rounded-md bg-gradient-to-r from-blue-500 to-cyan-500 px-3 py-1.5 font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
          >
            Activer les notifications
          </button>
        </div>
      )}
      {state === "on" && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-green-300">Notifications activées sur cet appareil.</p>
          <button
            type="button"
            onClick={disable}
            disabled={busy}
            className="rounded-md border border-blue-500/40 px-3 py-1.5 text-blue-200 hover:bg-blue-500/10 disabled:opacity-60"
          >
            Désactiver
          </button>
        </div>
      )}
      {error && <p className="mt-2 text-red-300">{error}</p>}
    </div>
  );
}