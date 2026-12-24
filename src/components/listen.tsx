"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Loader2, Square, Volume2 } from "lucide-react";
import { BiLabel } from "./bi";
import { Btn } from "./ui";
import { T } from "@/lib/i18n";
import { localDb } from "@/lib/offline/db";
import { syncClassroom } from "@/lib/offline/sync";
import { playbackRate } from "@/lib/screens/read";

interface Props {
  id: string;
  sentences: string[];
  turn?: number;
  onSentence?: (index: number) => void;
  onStop?: () => void;
}

async function sentenceBlob(id: string, index: number, text: string, signal: AbortSignal) {
  const db = localDb();
  const key = JSON.stringify([id, index, text.normalize("NFC")]);
  const cached = await db.audio.get(key).catch(() => undefined);
  if (cached) return cached.blob;
  const ask = () => fetch("/api/tts", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ storyId: id, index }), signal,
  });
  let res = await ask();
  // The server only reads approved stories it has. A story approved seconds ago may not be there yet.
  if (res.status === 404) {
    await syncClassroom();
    signal.throwIfAborted();
    res = await ask();
  }
  if (!res.ok || !res.headers.get("Content-Type")?.startsWith("audio/")) throw new Error("audio_unavailable");
  const blob = await res.blob();
  if (!blob.size) throw new Error("empty_audio");
  signal.throwIfAborted();
  await db.audio.put({ key, blob }).catch(() => undefined);
  return blob;
}

function setSpeed(audio: HTMLAudioElement, slow: boolean) {
  audio.defaultPlaybackRate = playbackRate(slow);
  audio.playbackRate = audio.defaultPlaybackRate;
}

async function play(audio: HTMLAudioElement, blob: Blob, signal: AbortSignal) {
  const url = URL.createObjectURL(blob);
  try {
    await new Promise<void>((resolve, reject) => {
      const cleanup = () => {
        audio.onended = audio.onerror = null;
        signal.removeEventListener("abort", failed);
      };
      function failed() {
        cleanup();
        reject(new Error("playback_stopped"));
      }
      signal.addEventListener("abort", failed, { once: true });
      audio.onended = () => { cleanup(); resolve(); };
      audio.onerror = failed;
      audio.src = url;
      audio.playbackRate = audio.defaultPlaybackRate;
      audio.play().catch(failed);
    });
  } finally {
    audio.pause();
    audio.removeAttribute("src");
    URL.revokeObjectURL(url);
  }
}

export function Listen({ id, sentences, turn, onSentence, onStop }: Props) {
  const current = useRef<AbortController | null>(null);
  const player = useRef<HTMLAudioElement | null>(null);
  const [slow, setSlow] = useState(false);
  const [status, setStatus] = useState<"idle" | "loading" | "playing" | "error">("idle");
  const active = status === "loading" || status === "playing";
  useEffect(() => () => current.current?.abort(), [id, turn]);

  function changeSpeed() {
    if (player.current) setSpeed(player.current, !slow);
    setSlow(!slow);
  }

  async function toggle() {
    if (current.current) {
      current.current.abort();
      return;
    }
    const controller = new AbortController();
    const { signal } = controller;
    const audio = new Audio();
    setSpeed(audio, slow);
    current.current = controller;
    player.current = audio;
    try {
      for (const [i, sentence] of sentences.entries()) {
        setStatus("loading");
        const blob = await sentenceBlob(id, i, sentence, signal);
        signal.throwIfAborted();
        onSentence?.(i);
        setStatus("playing");
        await play(audio, blob, signal);
      }
      setStatus("idle");
    } catch {
      setStatus(signal.aborted ? "idle" : "error");
    } finally {
      player.current = null;
      current.current = null;
      onStop?.();
    }
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="flex flex-wrap justify-center gap-3">
        <Btn variant="secondary" onClick={toggle}>
          {status === "loading" ? <Loader2 className="animate-spin" aria-hidden /> :
            active ? <Square aria-hidden /> : <Volume2 aria-hidden />}
          <BiLabel label={active ? T.stop : T.listen} align="center" />
        </Btn>
        <Btn variant={slow ? "primary" : "secondary"} className="px-3" aria-pressed={slow} onClick={changeSpeed}>
          {slow && <Check size={18} aria-hidden />}
          <span className="font-latin font-bold">0.75×</span>
          <BiLabel label={T.slow} align="center" />
        </Btn>
      </div>
      {status === "error" && <div role="alert" className="text-mark-notyet">
        <BiLabel label={T.audioError} align="center" />
      </div>}
    </div>
  );
}
