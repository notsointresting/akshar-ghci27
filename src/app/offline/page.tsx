"use client";

import { ArrowLeft, CloudOff, RefreshCw, ShieldCheck } from "lucide-react";
import { BiLabel } from "@/components/bi";
import { Art, ART, Btn, LinkBtn } from "@/components/ui";
import { T } from "@/lib/i18n";

/** Shown by the service worker when a page was never saved and the network is off. */
export default function OfflinePage() {
  return (
    <div className="mx-auto flex min-h-[70dvh] w-full max-w-md flex-col justify-center gap-6 px-5 py-8">
      <section className="flex flex-col items-center gap-4 rounded-xl border border-line bg-surface p-6 text-center">
        <span className="relative flex h-24 w-32 items-center justify-center overflow-hidden rounded-xl bg-chip/40 p-2">
          <Art src={ART.book} className="size-full object-contain" />
          <CloudOff size={22} aria-hidden className="absolute bottom-1.5 right-1.5 rounded-full bg-surface p-0.5 text-primary" />
        </span>
        <p lang="te" className="text-2xl font-bold">
          ఈ పేజీ ఆఫ్‌లైన్‌లో లేదు
        </p>
        <p className="font-latin text-sm text-muted">
          This page is not saved yet. Connect once to save it. Stories you saved for offline still open.
        </p>
        <div className="flex w-full flex-col gap-3">
          <LinkBtn href="/" className="w-full">
            <ArrowLeft size={20} aria-hidden />
            <BiLabel label={T.today} />
          </LinkBtn>
          <Btn variant="secondary" className="w-full" onClick={() => window.location.reload()}>
            <RefreshCw size={20} aria-hidden />
            <span className="font-latin">Try again when online</span>
          </Btn>
        </div>
      </section>
      <p className="flex items-center justify-center gap-2 font-latin text-xs text-muted">
        <ShieldCheck size={16} aria-hidden className="text-primary" />
        Stories and marks on this device are kept.
      </p>
    </div>
  );
}
