"use client";

import { useState } from "react";
import { Loader2, Volume2 } from "lucide-react";
import { BiLabel } from "./bi";
import { T } from "@/lib/i18n";
import { localDb } from "@/lib/offline/db";
import { cn } from "@/lib/utils";

class SignedOut extends Error {}

async function clip(text: string) {
  const db = localDb();
  const key = JSON.stringify(["say", text]);
  const saved = await db.audio.get(key).catch(() => undefined);
  if (saved) return saved.blob;
  const res = await fetch("/api/tts", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ say: text }),
  });
  if (res.status === 401) throw new SignedOut();
  if (!res.ok || !res.headers.get("Content-Type")?.startsWith("audio/")) throw new Error("audio_unavailable");
  const blob = await res.blob();
  await db.audio.put({ key, blob }).catch(() => undefined);
  return blob;
}

/** A large Telugu tile that says itself. Once heard it plays offline. */
export function Say({ text, children, className }: { text: string; children?: React.ReactNode; className?: string }) {
  const [status, setStatus] = useState<"idle" | "busy" | "error" | "signedOut">("idle");

  async function play() {
    setStatus("busy");
    try {
      const url = URL.createObjectURL(await clip(text));
      const audio = new Audio(url);
      audio.onended = audio.onerror = () => { URL.revokeObjectURL(url); setStatus("idle"); };
      await audio.play();
    } catch (e) {
      setStatus(e instanceof SignedOut ? "signedOut" : "error");
    }
  }

  return (
    <span className="flex flex-col items-center gap-1">
      <button type="button" onClick={play} disabled={status === "busy"}
        className={cn("flex min-h-16 w-full items-center justify-center gap-3 rounded-2xl border border-line bg-surface px-4 py-2 transition-transform active:scale-[0.98]", className)}>
        {children ?? <span lang="te" className="text-3xl font-semibold text-primary-dark">{text}</span>}
        {status === "busy" ? <Loader2 size={22} aria-hidden className="shrink-0 animate-spin" />
          : <Volume2 size={22} aria-hidden className="shrink-0 text-primary" />}
        <span className="sr-only">{T.listen.en}</span>
      </button>
      {status === "error" && <span role="alert" className="text-sm text-mark-notyet"><BiLabel label={T.audioError} align="center" /></span>}
      {status === "signedOut" && <span role="alert" className="text-sm"><BiLabel label={T.listenSignIn} align="center" /></span>}
    </span>
  );
}
