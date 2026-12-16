import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { KEYS_URL, maskKey, useAiKeyForm } from "../lib/aiKey";
import { api } from "../lib/api";

let serverKeyOnce: Promise<boolean> | null = null;
/** Whether the server has its own key. Asked once per page load. */
export function useServerKey() {
  const [serverKey, setServerKey] = useState(false);
  useEffect(() => {
    serverKeyOnce ??= api.meta().then((m) => m.serverKey).catch(() => false);
    serverKeyOnce.then(setServerKey);
  }, []);
  return serverKey;
}

/** Header pill plus a modal for turning on the Claude coach with your own Anthropic API key. */
export default function AiKeyMenu() {
  const [open, setOpen] = useState(false);
  const serverKey = useServerKey();
  const form = useAiKeyForm();
  const on = Boolean(form.saved) || serverKey;

  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [open]);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className={`flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
          on ? "border-violet bg-violet text-white" : "border-line bg-white text-ink hover:border-violet"
        }`}
      >
        <span className={`h-2 w-2 rounded-full ${on ? "bg-lime" : "bg-muted/50"}`} />
        {on ? "Claude coach on" : "Add Claude coach"}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div className="fixed inset-0 z-50 grid place-items-center p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div className="absolute inset-0 bg-ink/40 backdrop-blur-sm" onClick={() => setOpen(false)} />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Claude coach settings"
              initial={{ y: 24, scale: 0.96, opacity: 0 }}
              animate={{ y: 0, scale: 1, opacity: 1 }}
              exit={{ y: 16, scale: 0.97, opacity: 0 }}
              transition={{ type: "spring", stiffness: 380, damping: 30 }}
              className="card relative w-full max-w-md overflow-hidden p-7"
            >
              <div className="blob pointer-events-none absolute -right-16 -top-16 h-44 w-44 opacity-70" style={{ background: "radial-gradient(circle at 35% 30%, #f1eeff, #8b7bff 45%, #3b23d6)" }} />
              <p className="relative font-mono text-xs uppercase tracking-widest text-violet">Optional</p>
              <h2 className="relative mt-1 font-display text-2xl font-bold">Turn on the Claude coach</h2>
              <p className="relative mt-2 text-sm leading-relaxed text-muted">
                Paste your Anthropic API key and Claude tailors questions to the job description, then writes coaching and a model answer for each reply.
                Scoring with sentence embeddings works without it.
              </p>

              {form.saved ? (
                <div className="relative mt-5 flex items-center justify-between rounded-2xl bg-violet-soft px-4 py-3">
                  <span className="font-mono text-sm">{maskKey(form.saved)}</span>
                  <button onClick={form.remove} className="text-sm font-semibold text-coral hover:underline">
                    Remove
                  </button>
                </div>
              ) : (
                <form
                  className="relative mt-5 space-y-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    form.save();
                  }}
                >
                  <input
                    autoFocus
                    type="password"
                    autoComplete="off"
                    spellCheck={false}
                    placeholder="sk-ant-..."
                    value={form.draft}
                    onChange={(e) => form.setDraft(e.target.value)}
                    className="w-full rounded-2xl border border-line bg-mist px-4 py-3 font-mono text-sm outline-none transition focus:border-violet focus:bg-white"
                  />
                  {form.error && <p className="text-sm text-coral">{form.error}</p>}
                  <button
                    disabled={!form.draft.trim() || form.checking}
                    className="w-full rounded-2xl bg-ink py-3 font-display text-sm font-semibold text-white transition hover:bg-violet active:scale-[0.98] disabled:opacity-40"
                  >
                    {form.checking ? "Checking your key..." : "Check and save key"}
                  </button>
                </form>
              )}

              <p className="relative mt-5 text-xs leading-relaxed text-muted">
                Your key stays in this browser and is only sent to this app's server with AI requests. It is never stored there, and usage is billed to your
                Anthropic account.{" "}
                <a href={KEYS_URL} target="_blank" rel="noreferrer" className="font-semibold text-violet hover:underline">
                  Get a key
                </a>
              </p>
              {serverKey && !form.saved && <p className="relative mt-2 text-xs font-semibold text-violet">This server already has a key, so the coach is on for everyone.</p>}
              <button onClick={() => setOpen(false)} className="relative mt-5 text-sm font-semibold text-muted hover:text-ink">
                Close
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
