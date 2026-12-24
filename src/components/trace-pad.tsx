"use client";

import { useRef, type PointerEvent } from "react";
import { Eraser } from "lucide-react";
import { BiLabel } from "./bi";
import { Btn } from "./ui";
import { T } from "@/lib/i18n";

const SIZE = 600;

/** A faint letter to draw over with a finger. Nothing is scored or saved. */
export function TracePad({ text }: { text: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const last = useRef<{ id: number; x: number; y: number } | null>(null);

  function point(e: PointerEvent<HTMLCanvasElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    return { id: e.pointerId, x: (e.clientX - box.left) * SIZE / box.width, y: (e.clientY - box.top) * SIZE / box.height };
  }

  function line(from: { x: number; y: number }, to: { x: number; y: number }) {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    ctx.strokeStyle = getComputedStyle(canvas.current!).color;
    ctx.lineWidth = 28;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();
  }

  const lift = (e: PointerEvent) => { if (last.current?.id === e.pointerId) last.current = null; };

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative aspect-square w-full max-w-sm overflow-hidden rounded-3xl border-2 border-dashed border-line bg-read-page">
        <span lang="te" aria-hidden className="pointer-events-none absolute inset-0 flex select-none items-center justify-center text-[11rem] font-semibold leading-none text-line">
          {text}
        </span>
        <canvas ref={canvas} width={SIZE} height={SIZE} role="img" aria-label={`${T.trace.en}: ${text}`}
          className="relative size-full touch-none text-primary"
          onPointerDown={(e) => {
            if (last.current) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            last.current = point(e);
            line(last.current, last.current);
          }}
          onPointerMove={(e) => {
            if (last.current?.id !== e.pointerId) return;
            const next = point(e);
            line(last.current, next);
            last.current = next;
          }}
          onPointerUp={lift}
          onPointerCancel={lift} />
      </div>
      <Btn variant="secondary" onClick={() => canvas.current?.getContext("2d")?.clearRect(0, 0, SIZE, SIZE)}>
        <Eraser size={20} aria-hidden /><BiLabel label={T.erase} align="center" />
      </Btn>
    </div>
  );
}
