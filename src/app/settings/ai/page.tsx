"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, KeyRound, ShieldCheck } from "lucide-react";
import { Btn, Card, Chip, PageHead, Screen } from "@/components/ui";
import { T } from "@/lib/i18n";
import { DEFAULT_MODELS, KEY_FIELD, MODEL_FIELD, type AdapterEnv, type PublicSettings } from "@/lib/story/settings";
import type { StoryProvider } from "@/lib/story/types";

const NAMES: Record<StoryProvider, string> = { gemini: "Google Gemini", openrouter: "OpenRouter", groq: "Groq" };
const MODELS = {
  gemini: ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-flash-latest"],
  groq: ["openai/gpt-oss-120b", "openai/gpt-oss-20b"],
};
const errorMessage: Record<string, string> = {
  unauthorized: "Sign in to continue.",
  invalid_settings: "Check the key format and selected free-tier model.",
  not_configured: "Save an API key before testing.",
  invalid_credentials: "The provider rejected the API key. Replace it and save.",
  rate_limit: "Provider rate limit or quota reached. Try later or use another provider.",
  billing: "The provider requires billing or credit. Check its free-tier settings.",
  model_not_found: "The model is unavailable. Select a different supported model.",
  timeout: "The provider timed out. Retry or choose another provider.",
  invalid_response: "The provider did not return the expected JSON.",
};
const fieldClass = "w-full rounded-xl border border-line bg-background px-3 py-3 font-latin text-sm";

export default function AiSettings() {
  const [data, setData] = useState<PublicSettings>();
  const [patch, setPatch] = useState<AdapterEnv>({});
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState<string>();
  const [loading, setLoading] = useState(true);
  const [tests, setTests] = useState<Partial<Record<StoryProvider, string>>>({});

  useEffect(() => {
    let active = true;
    fetch("/api/ai-settings", { cache: "no-store" }).then(async (res) => {
      const body = await res.json();
      if (!active) return;
      if (!res.ok) setError(errorMessage[body.error] ?? "Settings could not be loaded.");
      else setData(body);
    }).catch(() => { if (active) setError("Settings could not be loaded. Check your connection."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  function change(field: keyof AdapterEnv, value: string | undefined) {
    setPatch((old) => {
      const next = { ...old };
      if (value === undefined) delete next[field];
      else next[field] = value;
      return next;
    });
    setNotice("");
  }

  async function post(body: unknown) {
    const res = await fetch("/api/ai-settings", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), cache: "no-store",
    });
    const result = await res.json();
    if (!res.ok) throw new Error(errorMessage[result.error] ?? "The provider or settings service failed. Retry.");
    return result;
  }

  async function save() {
    setBusy("save"); setError(""); setNotice("");
    try {
      setData(await post({ action: "save", patch }));
      setPatch({}); setTests({}); setNotice("Settings saved. Test your providers before generating a story.");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save settings."); }
    finally { setBusy(undefined); }
  }

  async function clear() {
    setBusy("clear"); setError(""); setNotice("");
    try {
      setData(await post({ action: "clear" }));
      setPatch({}); setTests({}); setNotice("Temporary keys cleared.");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not clear settings."); }
    finally { setBusy(undefined); }
  }

  async function test(provider: StoryProvider) {
    setBusy(provider); setError("");
    setTests((old) => ({ ...old, [provider]: "" }));
    try {
      await post({ action: "test", provider });
      setTests((old) => ({ ...old, [provider]: "Connected successfully." }));
    } catch (e) {
      setTests((old) => ({ ...old, [provider]: e instanceof Error ? e.message : "Connection failed." }));
    } finally { setBusy(undefined); }
  }

  return (
    <Screen className="max-w-3xl">
      <PageHead {...T.aiSettings} back="/privacy" />
      {loading && <p role="status" className="font-latin text-muted">Loading secure settings…</p>}
      {error && <Card role="alert" className="font-latin text-mark-notyet">{error}</Card>}
      {data && <>
        <Card className="flex flex-col gap-3 bg-accent-wash">
          <div className="flex items-center gap-2 font-semibold"><ShieldCheck size={24} aria-hidden className="text-primary" /> Your test configuration</div>
          <p className="font-latin text-sm text-muted">Enter your own keys to test story generation. Keys are encrypted in a temporary browser-session cookie, never shown after saving, and only usable with your current login session. You may need to enter them again after signing out or when your session refreshes. Use free-tier accounts.</p>
          <label className="flex flex-col gap-2 font-latin text-sm font-semibold">Preferred provider
            <select className={fieldClass} disabled={!data.available || !!busy} value={patch.STORY_PROVIDER ?? data.preferred} onChange={(e) => change("STORY_PROVIDER", e.target.value)}>
              {data.providers.map((p) => <option key={p.id} value={p.id}>{NAMES[p.id]}</option>)}
            </select>
          </label>
          <p className="font-latin text-xs text-muted">Other configured providers are tried automatically if the preferred provider fails.</p>
        </Card>
        {data.providers.map((p) => {
          const id = p.id;
          const key = KEY_FIELD[id];
          const model = MODEL_FIELD[id];
          const disabled = patch[key] === "";
          return <Card key={id} className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 font-latin text-lg font-semibold"><KeyRound size={20} aria-hidden className="text-primary" />{NAMES[id]}</h2>
              <Chip>{p.configured ? "Key configured" : p.source === "disabled" ? "Disabled" : "Not configured"}</Chip>
            </div>
            <label className="flex flex-col gap-2 font-latin text-sm font-medium">API key
              <input type="password" autoComplete="new-password" spellCheck={false} className={fieldClass} disabled={!data.available || !!busy || disabled} value={patch[key] ?? ""} placeholder={p.configured ? "Leave blank to keep existing key" : "Enter API key"} onChange={(e) => change(key, e.target.value || undefined)} />
            </label>
            <label className="flex items-center gap-2 font-latin text-sm">
              <input type="checkbox" checked={disabled} disabled={!data.available || !!busy} onChange={(e) => change(key, e.target.checked ? "" : undefined)} /> Disable provider on save
            </label>
            <label className="flex flex-col gap-2 font-latin text-sm font-medium">Model
              {id === "openrouter" ? <input className={fieldClass} disabled={!data.available || !!busy} value={patch[model] ?? p.model} onChange={(e) => change(model, e.target.value)} placeholder={DEFAULT_MODELS[id]} /> :
                <select className={fieldClass} disabled={!data.available || !!busy} value={patch[model] ?? p.model} onChange={(e) => change(model, e.target.value)}>
                  {MODELS[id].map((m) => <option key={m} value={m}>{m}</option>)}
                </select>}
              {id === "openrouter" && <span className="text-xs text-muted">Use openrouter/free or a model ending in :free.</span>}
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <Btn variant="secondary" disabled={!!busy || !p.configured} onClick={() => test(id)}>{busy === id ? "Testing…" : "Test saved connection"}</Btn>
              <span className="font-latin text-xs text-muted">{p.source === "environment" ? "Server environment" : p.source === "session" ? "Your test key" : ""}</span>
            </div>
            {tests[id] && <p role="status" className="font-latin text-sm">{tests[id]}</p>}
          </Card>;
        })}
        <Btn disabled={!!busy || !data.available || !Object.keys(patch).length} onClick={save}>{busy === "save" ? "Saving securely…" : "Save AI settings"}</Btn>
        <Btn variant="secondary" disabled={!!busy} onClick={clear}>{busy === "clear" ? "Clearing…" : "Clear my test keys"}</Btn>
        {notice && <div role="status" className="flex items-center gap-2 font-latin text-sm text-primary"><CheckCircle2 size={20} aria-hidden />{notice}</div>}
      </>}
    </Screen>
  );
}
