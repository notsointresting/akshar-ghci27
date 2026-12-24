"use client";

import { useContext, useEffect, useState } from "react";
import { Check, ChevronRight, CloudCheck, CloudOff, Download, RefreshCw, School, ShieldCheck, Smartphone, Trash2 } from "lucide-react";
import { BiLabel } from "@/components/bi";
import { InstallPrompt } from "@/components/register-sw";
import { useOnline } from "@/components/offline-chip";
import { Btn, Card, LinkBtn, PageHead, Screen } from "@/components/ui";
import { cn } from "@/lib/utils";
import { T } from "@/lib/i18n";
import { clearAll, counts, listApproved, loadDemoStories } from "@/lib/offline/store";
import { syncClassroom } from "@/lib/offline/sync";
import { offlineReady, warmCache } from "@/lib/offline/warm";

/** Screen E. What is stored, where, and whether the app works without a network. */
export default function Privacy() {
  const online = useOnline();
  const [n, setN] = useState({ stories: 0, marks: 0 });
  const [ready, setReady] = useState<"unknown" | "yes" | "no" | "error">("unknown");
  const [sync, setSync] = useState<"busy" | "done" | "local">();
  const [warming, setWarming] = useState(false);
  const install = useContext(InstallPrompt);
  const [installFailed, setInstallFailed] = useState(false);
  const [demo, setDemo] = useState<"busy" | "done" | "failed">();
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    let live = true;
    counts().then((c) => live && setN(c));
    listApproved().then((stories) => offlineReady(stories.map((s) => s.id))).then(
      (ok) => { if (live) setReady(ok ? "yes" : "no"); },
      () => { if (live) setReady("no"); },
    );
    return () => { live = false; };
  }, []);

  const status = warming ? "Preparing…" : ready === "yes" ? "Ready for offline" : ready === "unknown" ? "Checking…" : "Not ready yet";

  return (
    <Screen className="max-w-3xl">
      <PageHead te={T.privacy.te} en="Privacy & offline settings" />

      <LinkBtn href="/settings/ai" variant="secondary"><BiLabel label={T.aiSettings} /> <ChevronRight size={20} aria-hidden /></LinkBtn>

      <Card className="flex flex-col gap-3 bg-accent-wash">
        <div role="status" className="flex items-center gap-3">
          <span className={cn("flex size-12 shrink-0 items-center justify-center rounded-xl", ready === "yes" ? "bg-chip text-primary" : "bg-warm text-warm-ink")}>
            {ready === "yes" ? <CloudCheck size={24} aria-hidden /> : <CloudOff size={24} aria-hidden />}
          </span>
          <div>
            <p className="font-latin font-semibold">{status}</p>
            <p className="font-latin text-sm text-muted">
              {n.stories} approved stories · {n.marks} marks on this device · {online ? "online" : "offline"}
            </p>
          </div>
        </div>
        {!warming && ready === "yes" && <div className="sr-only" role="status"><BiLabel label={T.offlineReady} /></div>}
        {!warming && ready === "error" && <div role="alert"><BiLabel label={T.offlineError} /></div>}
      </Card>

      <Card className="flex flex-col divide-y divide-line/60 p-0">
        <Row
          icon={<Download size={22} aria-hidden />}
          label={T.prepare}
          disabled={!online || warming}
          busy={warming}
          onClick={async () => {
            setWarming(true);
            try {
              await warmCache((await listApproved()).map((s) => s.id));
              setReady("yes");
            } catch {
              setReady("error");
            } finally {
              setWarming(false);
            }
          }}
        />
        {install && (
          <Row
            icon={<Smartphone size={22} aria-hidden />}
            label={T.install}
            onClick={async () => {
              setInstallFailed(false);
              try {
                await install();
              } catch {
                setInstallFailed(true);
              }
            }}
          />
        )}
        <Row
          icon={<RefreshCw size={22} aria-hidden />}
          label={T.sync}
          disabled={!online || sync === "busy"}
          busy={sync === "busy"}
          onClick={async () => {
            setSync("busy");
            const ok = await syncClassroom(true);
            setSync(ok ? "done" : "local");
            setN(await counts());
          }}
        />
        <Row
          icon={demo === "done" ? <Check size={22} aria-hidden /> : <School size={22} aria-hidden />}
          label={T.loadDemo}
          disabled={demo === "busy"}
          busy={demo === "busy"}
          onClick={async () => {
            setDemo("busy");
            try {
              await loadDemoStories();
              setN(await counts());
              setDemo("done");
            } catch {
              setDemo("failed");
            }
          }}
        />
      </Card>
      {installFailed && <div role="alert"><BiLabel label={T.installHelp} /></div>}
      {sync && sync !== "busy" && (
        <div role="status"><BiLabel label={sync === "done" ? T.syncSaved : T.syncLater} /></div>
      )}
      {demo === "failed" && <div role="alert"><BiLabel label={T.saveError} /></div>}

      <Card className="flex flex-col gap-2">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <ShieldCheck className="text-primary" aria-hidden /> <span lang="te">పిల్లల సమాచారం</span>
          <span className="font-latin text-sm font-medium text-muted">· Child privacy</span>
        </h2>
        <ul className="font-latin flex list-disc flex-col gap-1 pl-5 text-sm text-muted">
          <li>Children appear only as code names (C01, C02). No names, photos or voice recordings are stored.</li>
          <li>Stories and marks are saved on this device first, so the app works with no network.</li>
          <li>Only story prompts and learned-letter lists go to the AI writer, never child data.</li>
        </ul>
      </Card>

      <Card className="flex flex-col gap-3 border-mark-notyet/40">
        {!confirming ? (
          <Btn variant="danger" onClick={() => setConfirming(true)}>
            <Trash2 size={20} aria-hidden />
            <BiLabel label={T.clear} />
          </Btn>
        ) : (
          <>
            <p role="alert" className="font-latin text-sm">
              Clear all stories and marks on this device? <span lang="te">ఈ ఫోన్ లోని డేటా తొలగించాలా?</span>
            </p>
            <div className="grid grid-cols-2 gap-3">
              <Btn variant="secondary" onClick={() => setConfirming(false)}>
                <BiLabel label={T.back} />
              </Btn>
              <Btn
                variant="danger"
                onClick={async () => {
                  await clearAll();
                  setConfirming(false);
                  setDemo(undefined);
                  setSync(undefined);
                  setN({ stories: 0, marks: 0 });
                }}
              >
                <Trash2 size={20} aria-hidden />
                <span className="font-latin">Delete</span>
              </Btn>
            </div>
          </>
        )}
      </Card>
    </Screen>
  );
}

function Row({ icon, label, onClick, disabled, busy }: {
  icon: React.ReactNode; label: { te: string; en: string }; onClick: () => void; disabled?: boolean; busy?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="flex min-h-16 w-full items-center gap-4 px-4 py-3 text-left transition-colors hover:bg-background disabled:cursor-not-allowed disabled:opacity-50"
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-chip text-primary">{icon}</span>
      <BiLabel label={label} className="flex-1" />
      {busy ? <span className="font-latin text-sm text-muted">…</span> : <ChevronRight size={20} aria-hidden className="text-muted" />}
    </button>
  );
}
