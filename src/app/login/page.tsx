"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Art, ART, Btn } from "@/components/ui";
import { BiLabel } from "@/components/bi";
import { T } from "@/lib/i18n";
import demo from "../../../data/demo/comparisons.json";
import { afterVerify, cleanCode, isCodeReady } from "@/lib/auth/code";
import { supabase } from "@/lib/supabase/client";

/** A full page load, so the proxy reads the new session cookie and no cached signed-out page is reused. */
const goToday = () => window.location.replace("/");

/**
 * Teacher sign-in: email, then a 6 to 10 digit code (works on any phone, no SMS cost).
 * Telugu label first with large touch targets and a single code input.
 */
export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"email" | "code">("email");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [remaining, setRemaining] = useState(0);
  useEffect(() => {
    if (remaining === 0) return;
    const timer = window.setTimeout(() => setRemaining((n) => Math.max(0, n - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [remaining]);

  // Already signed in (for example after an earlier tap succeeded): skip the form.
  useEffect(() => {
    supabase().auth.getSession().then(({ data }) => {
      if (data.session) goToday();
    });
  }, []);

  async function sendCode(e?: React.FormEvent) {
    e?.preventDefault();
    if (busy || (step === "code" && remaining > 0)) return;
    setBusy(true);
    const { error } = await supabase().auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${location.origin}/auth/callback` },
    });
    setBusy(false);
    if (error) return setMsg(error.message);
    setMsg("");
    setStep("code");
    setRemaining(30);
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    const token = cleanCode(code);
    if (!isCodeReady(token)) return setMsg("Enter the 6 to 10 digit code from your email.");
    setBusy(true);
    setMsg("");
    const sb = supabase();
    const { error } = await sb.auth.verifyOtp({ email, token, type: "email" });
    const hasSession = error ? Boolean((await sb.auth.getSession()).data.session) : true;
    const next = afterVerify(error, hasSession);
    // Stay busy while the page changes, so a second tap can't reuse the code.
    if (next.go) return goToday();
    setBusy(false);
    setMsg(next.message);
  }

  const field = "min-h-14 w-full rounded-xl border border-line bg-surface px-4 text-lg focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary-dark";
  return (
    <main className="mx-auto grid min-h-dvh w-full max-w-5xl items-center gap-6 px-4 py-8 sm:px-6 md:grid-cols-[1fr_1fr] md:gap-10">
      <section className="flex flex-col items-center justify-center gap-3 rounded-3xl bg-accent-wash p-6 text-center md:min-h-[32rem] md:p-10">
        <Art src={ART.mascot} className="size-32 rounded-2xl object-contain md:size-56" />
        <h1 className="text-reader-title font-bold text-primary-dark">
          అక్షర <span className="font-latin">· Akshar</span>
        </h1>
        <p className="font-latin text-sm font-medium text-muted md:text-base">Sign in to your classroom</p>
        <Link href="/lesson" className="flex min-h-14 items-center rounded-xl border border-primary-dark bg-surface px-5 text-primary-dark">
          <BiLabel label={T.tryLesson} align="center" />
        </Link>
        {demo.items.length > 0 && (
          <a href="/compare" className="font-latin flex min-h-12 items-center text-sm font-semibold text-primary-dark underline">
            Compare a plain AI story with a checked one
          </a>
        )}
      </section>
      <section className="mx-auto flex w-full max-w-md flex-col gap-5 rounded-3xl border border-line bg-surface p-5 sm:p-7">
        <BiLabel label={T.signIn} className="text-2xl text-primary-dark" />
        {step === "email" ? (
          <form onSubmit={sendCode} className="flex flex-col gap-3">
            <label htmlFor="email"><BiLabel label={T.email} /></label>
            <input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
            <Btn type="submit" disabled={busy} aria-busy={busy} className="min-h-14"><BiLabel label={T.sendCode} />{busy && <span className="font-latin">…</span>}</Btn>
          </form>
        ) : (
          <form onSubmit={verify} className="flex flex-col gap-3">
            <p className="wrap-anywhere font-latin text-sm text-muted">{email}</p>
            <label htmlFor="code"><BiLabel label={T.emailCode} /></label>
            <input id="code" inputMode="numeric" autoComplete="one-time-code" required maxLength={12} value={code} onChange={(e) => setCode(e.target.value)} className={field + " font-latin text-center text-2xl font-bold tracking-widest"} />
            <Btn type="submit" disabled={busy} aria-busy={busy} className="min-h-14"><BiLabel label={T.signIn} />{busy && <span className="font-latin">…</span>}</Btn>
            <Btn variant="secondary" disabled={busy || remaining > 0} onClick={() => void sendCode()}><BiLabel label={T.newCode} />{remaining > 0 && <span className="font-latin text-sm">{remaining}s</span>}</Btn>
            <Btn variant="ghost" disabled={busy} onClick={() => { setStep("email"); setCode(""); setMsg(""); }}><BiLabel label={T.editEmail} /></Btn>
          </form>
        )}
        {msg && <p role="alert" className="rounded-xl border border-mark-notyet/40 p-3 text-sm text-mark-notyet">{msg}</p>}
      </section>
    </main>
  );
}
