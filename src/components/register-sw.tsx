"use client";

import { createContext, useEffect, useState, type ReactNode } from "react";
import { listApproved } from "@/lib/offline/store";
import { syncClassroom } from "@/lib/offline/sync";
import { keepStories } from "@/lib/offline/warm";

interface InstallEvent extends Event {
  prompt(): Promise<void>;
}

export const InstallPrompt = createContext<(() => Promise<void>) | null>(null);

/** Keep the one-shot offer even if it arrives before the teacher opens Privacy. */
export function RegisterSW({ children }: { children: ReactNode }) {
  const [offer, setOffer] = useState<InstallEvent | null>(null);

  useEffect(() => {
    const capture = (event: Event) => {
      event.preventDefault();
      setOffer(event as InstallEvent);
    };
    const installed = () => setOffer(null);
    window.addEventListener("beforeinstallprompt", capture);
    window.addEventListener("appinstalled", installed);
    return () => {
      window.removeEventListener("beforeinstallprompt", capture);
      window.removeEventListener("appinstalled", installed);
    };
  }, []);

  useEffect(() => {
    const retry = () => {
      void syncClassroom();
      // Signed-out pages redirect and there is no worker in development: both are safe to ignore.
      if (process.env.NODE_ENV === "production" && navigator.onLine)
        void listApproved().then((s) => keepStories(s.map((story) => story.id))).catch(() => undefined);
    };
    let timer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      clearTimeout(timer);
      timer = setTimeout(retry, 1500);
    };
    retry();
    window.addEventListener("online", retry);
    window.addEventListener("akshar-saved", schedule);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("online", retry);
      window.removeEventListener("akshar-saved", schedule);
    };
  }, []);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => undefined);
  }, []);

  async function prompt() {
    if (!offer) return;
    setOffer(null);
    await offer.prompt();
  }

  return <InstallPrompt.Provider value={offer ? prompt : null}>{children}</InstallPrompt.Provider>;
}
