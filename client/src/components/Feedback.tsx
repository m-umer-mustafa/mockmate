import { motion } from "motion/react";
import type { Answer } from "../lib/api";
import { Bar, ScoreRing } from "./Charts";

const STATUS = {
  covered: { icon: "M5 12l4 4 10-10", color: "#3aa655", bg: "#e7f6ea", label: "Covered" },
  partial: { icon: "M6 12h12", color: "#5b45ff", bg: "#e9e4ff", label: "Partly" },
  missed: { icon: "M7 7l10 10M17 7L7 17", color: "#ff7a59", bg: "#ffece6", label: "Missed" },
};

/** Highlights filler words in the transcript so the candidate can see them. */
function Transcript({ text }: { text: string }) {
  const parts = text.split(/(\b(?:um|uh|erm|basically|actually|literally|you know|i mean|kind of|sort of)\b)/gi);
  return (
    <p className="text-[15px] leading-7 text-ink/80">
      {parts.map((p, i) =>
        i % 2 ? (
          <mark key={i} className="rounded bg-coral/20 px-0.5 text-coral">
            {p}
          </mark>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </p>
  );
}

export default function Feedback({ answer, compact }: { answer: Answer; compact?: boolean }) {
  const { scores, metrics } = answer;
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-8">
        <ScoreRing value={answer.overall} size={compact ? 110 : 140} />
        <div className="grid min-w-60 flex-1 gap-3">
          <Bar label="Content (key points)" value={scores.coverage} />
          <Bar label="Structure" value={scores.structure} />
          <Bar label="Delivery" value={scores.delivery} />
          <Bar label="Depth" value={scores.depth} />
        </div>
      </div>

      <div className="flex flex-wrap gap-2 font-mono text-xs">
        <span className="rounded-full bg-violet-soft px-3 py-1">{metrics.words} words</span>
        {metrics.wpm && <span className="rounded-full bg-violet-soft px-3 py-1">{metrics.wpm} wpm</span>}
        <span className={`rounded-full px-3 py-1 ${metrics.fillers.total > 3 ? "bg-coral/15 text-coral" : "bg-violet-soft"}`}>
          {metrics.fillers.total} filler words
        </span>
        {answer.star &&
          (Object.entries(answer.star) as [string, boolean][]).map(([k, v]) => (
            <span key={k} className={`rounded-full px-3 py-1 capitalize ${v ? "bg-lime/50" : "bg-white text-muted ring-1 ring-line"}`}>
              {k}
            </span>
          ))}
      </div>

      <div>
        <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.2em] text-muted">Rubric</p>
        <ul className="space-y-2">
          {answer.coverage.map((c, i) => {
            const s = STATUS[c.status];
            return (
              <motion.li
                key={i}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.15 + i * 0.08 }}
                className="flex items-start gap-3 rounded-xl p-3"
                style={{ background: s.bg }}
              >
                <svg viewBox="0 0 24 24" className="mt-0.5 h-5 w-5 shrink-0" fill="none" stroke={s.color} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
                  <motion.path d={s.icon} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.3 + i * 0.08, duration: 0.4 }} />
                </svg>
                <div className="flex-1 text-sm">
                  <p className="font-medium">{c.point}</p>
                  {c.evidence && !compact && <p className="mt-1 italic text-muted">"...{c.evidence}..."</p>}
                </div>
                <span className="font-mono text-[11px]" style={{ color: s.color }}>
                  {s.label}
                </span>
              </motion.li>
            );
          })}
        </ul>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl bg-lime/25 p-5">
          <p className="mb-2 font-display font-semibold">What worked</p>
          <ul className="list-disc space-y-1.5 pl-5 text-sm">
            {answer.feedback.strengths.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        </div>
        <div className="rounded-2xl bg-coral/10 p-5">
          <p className="mb-2 font-display font-semibold">To improve</p>
          <ul className="list-disc space-y-1.5 pl-5 text-sm">
            {answer.feedback.improvements.length ? answer.feedback.improvements.map((s, i) => <li key={i}>{s}</li>) : <li>Nothing major. Nice answer.</li>}
          </ul>
        </div>
      </div>

      {answer.feedback.modelAnswer && (
        <div className="rounded-2xl border border-line p-5">
          <p className="mb-2 font-display font-semibold">A strong answer could sound like</p>
          <p className="text-sm leading-6 text-ink/80">{answer.feedback.modelAnswer}</p>
        </div>
      )}

      {!compact && (
        <div>
          <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.2em] text-muted">Your answer</p>
          <Transcript text={answer.transcript} />
        </div>
      )}
      <p className="font-mono text-[11px] text-muted">
        {answer.feedback.source === "claude" ? "Coaching written by Claude" : "Scored locally with sentence embeddings and delivery heuristics"}
      </p>
    </div>
  );
}
