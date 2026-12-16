import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import Header from "../components/Header";
import Feedback from "../components/Feedback";
import { Radar, ScoreRing } from "../components/Charts";
import { api, scoreColor, type Session } from "../lib/api";

function verdict(score: number) {
  if (score >= 80) return "Interview-ready. Keep your stories sharp and you will do well.";
  if (score >= 65) return "Solid. A few missing points away from a strong hire signal.";
  if (score >= 45) return "Getting there. Focus on covering the key points and using concrete examples.";
  return "Early days. Practise the fundamentals below and try again tomorrow.";
}

export default function Report() {
  const { id = "" } = useParams();
  const [s, setS] = useState<Session | null>(null);
  const [open, setOpen] = useState<number | null>(0);

  useEffect(() => {
    api.session(id).then(setS);
  }, [id]);

  if (!s || s.overall == null || !s.averages) return <div className="studio-bg grid min-h-screen place-items-center text-muted">Loading report...</div>;
  const weakest = (Object.entries(s.averages) as [string, number][]).sort((a, b) => a[1] - b[1])[0];
  const tips: Record<string, string> = {
    coverage: "Before answering, list the 3-4 things a senior engineer would expect to hear, then hit each one.",
    structure: "Use STAR for stories and 'definition, example, trade-off' for technical questions.",
    delivery: "Slow down slightly and replace filler words with a short pause.",
    depth: "Aim for 1-2 minutes per answer and always anchor it in a project you built.",
  };

  return (
    <div className="studio-bg min-h-screen">
      <Header right={<Link to="/" className="font-semibold text-violet hover:underline">New interview</Link>} />
      <main className="mx-auto max-w-6xl space-y-8 px-4 pb-20 sm:px-6">
        <section className="card grid grid-cols-[minmax(0,1fr)] items-center justify-items-center gap-8 p-5 sm:p-8 md:grid-cols-[auto_minmax(0,1fr)_auto] md:justify-items-stretch">
          <ScoreRing value={s.overall} size={180} label="overall" />
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted">
              {s.roleLabel} · {s.level} · {s.type}
            </p>
            <motion.h1 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-2 font-display text-3xl font-bold leading-tight">
              {verdict(s.overall)}
            </motion.h1>
            <p className="mt-4 rounded-2xl bg-violet-soft/70 p-4 text-sm">
              <b>Focus next on {weakest[0] === "coverage" ? "content" : weakest[0]}.</b> {tips[weakest[0]]}
            </p>
          </div>
          <Radar scores={s.averages} />
        </section>

        <section className="space-y-3">
          {s.questions.map((q, i) => (
            <div key={q._id} className="card overflow-hidden">
              <button onClick={() => setOpen(open === i ? null : i)} className="flex w-full items-center gap-4 p-5 text-left">
                <span className="font-display text-2xl font-bold" style={{ color: q.answer ? scoreColor(q.answer.overall) : "#bbb" }}>
                  {q.answer?.overall ?? "--"}
                </span>
                <span className="flex-1 font-semibold">{q.text}</span>
                <motion.span animate={{ rotate: open === i ? 180 : 0 }} className="text-muted">
                  ▾
                </motion.span>
              </button>
              <AnimatePresence initial={false}>
                {open === i && q.answer && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}>
                    <div className="border-t border-line p-6">
                      <Feedback answer={q.answer} compact />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}
