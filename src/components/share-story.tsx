"use client";

import { useState } from "react";
import { Share2 } from "lucide-react";
import { BiLabel } from "@/components/bi";
import { Btn } from "@/components/ui";
import { T } from "@/lib/i18n";
import { shareStory } from "@/lib/share/story";
import { cn } from "@/lib/utils";

/** One tap to send an approved story as a PDF. Render only for approved stories. */
export function ShareStory({ id, className }: { id: string; className?: string }) {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<"saved" | "failed">();

  return (
    <div className="flex w-full flex-col gap-2">
      <Btn
        variant="secondary"
        className={cn("w-full", className)}
        disabled={busy}
        aria-busy={busy}
        onClick={async () => {
          setBusy(true);
          setResult(undefined);
          try {
            if ((await shareStory(id)) === "saved") setResult("saved");
          } catch {
            setResult("failed");
          } finally {
            setBusy(false);
          }
        }}
      >
        <Share2 size={20} aria-hidden />
        <BiLabel label={T.shareWhatsApp} />
      </Btn>
      {result && (
        <p role={result === "failed" ? "alert" : "status"}>
          <BiLabel label={result === "failed" ? T.shareError : T.shareSaved} align="center" className="text-sm" />
        </p>
      )}
    </div>
  );
}
