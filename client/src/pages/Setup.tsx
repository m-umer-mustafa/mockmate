import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import Header from "../components/Header";
import { useServerKey } from "../components/AiKeyMenu";
import { useAiKey } from "../lib/aiKey";
import Orb from "../components/Orb";
import { api, scoreColor, type HistoryRow, type Role } from "../lib/api";

const ROLE_GLYPHS: Record<string, string> = {
  frontend: "M4 6h16v10H4zM9 20h6M12 16v4",
  mern: "M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12L4 7.5",
  backend: "M4 5h16v5H4zM4 14h16v5H4zM8 7.5h.01M8 16.5h.01",
  ml: "M12 4a3 3 0 013 3v1a3 3 0 013 3v1a3 3 0 01-3 3 3 3 0 01-6 0 3 3 0 01-3-3v-1a3 3 0 013-3V7a3 3 0 013-3z",
};

function Segmented<T extends string>({ value, options, onChange }: { value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div className="flex rounded-full bg-violet-soft p-1">
      {options.map(([v, label]) => (
        <button key={v} type="button" onClick={() => onChange(v)} className="relative flex-1 rounded-full px-3 py-2 text-sm font-semibold">
          {value === v && <motion.span layoutId={`seg-${options[0][0]}`} className="absolute inset-0 rounded-full bg-white shadow" transition={{ type: "spring", stiffness: 400, damping: 32 }} />}
          <span className={`relative ${value === v ? "text-ink" : "text-muted"}`}>{label}</span>
        </button>
      ))}
    </div>
  );
}

/** Score trend across past interviews, oldest to newest, with the change since the first one. */
function Trend({ rows }: { rows: HistoryRow[] }) {
  const pts = [...rows].reverse().map((r) => r.overall);
  if (pts.length < 2) return null;
  const w = 260;
  const h = 70;
  const lo = Math.max(0, Math.min(...pts) - 10);
  const hi = Math.min(100, Math.max(...pts) + 5);
  const xy = pts.map((v, i) => [(i / (pts.length - 1)) * w, h - ((v - lo) / (hi - lo || 1)) * h] as const);
  const line = xy.map(([x, y], i) => `${i ? "L" : "M"}${x},${y}`).join(" ");
  const delta = pts.at(-1)! - pts[0];
  return (
    <div className="flex items-end gap-5">
      <div className="text-right">
        <p className="font-display text-3xl font-bold" style={{ color: delta >= 0 ? "#3aa655" : "#ff7a59" }}>
          {delta >= 0 ? "+" : ""}
          {delta}
        </p>
        <p className="font-mono text-[10px] uppercase tracking-widest text-muted">since first try</p>
      </div>
      <svg width={w} height={h} className="overflow-visible">
        <defs>
          <linearGradient id="trend" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#5b45ff" stopOpacity="0.25" />
            <stop offset="1" stopColor="#5b45ff" stopOpacity="0" />
          </linearGradient>
        </defs>
        <motion.path d={`${line} L${w},${h} L0,${h} Z`} fill="url(#trend)" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }} />
        <motion.path d={line} fill="none" stroke="#5b45ff" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1 }} />
        {xy.map(([x, y], i) => (
          <motion.circle key={i} cx={x} cy={y} r={i === xy.length - 1 ? 5 : 3} fill={i === xy.length - 1 ? "#c6f432" : "#5b45ff"} stroke="#5b45ff" strokeWidth={i === xy.length - 1 ? 2 : 0} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.2 + i * 0.12 }} />
        ))}
      </svg>
    </div>
  );
}

export default function Setup() {
  const navigate = useNavigate();
  const [roles, setRoles] = useState<Role[]>([]);
  const aiKey = useAiKey();
  const serverKey = useServerKey();
  const claude = Boolean(aiKey) || serverKey;
  const [role, setRole] = useState("mern");
  const [level, setLevel] = useState<"Intern" | "Junior" | "Mid-level">("Junior");
  const [type, setType] = useState<"mixed" | "technical" | "behavioral">("mixed");
  const [count, setCount] = useState(4);
  const [jd, setJd] = useState("");
  const [skills, setSkills] = useState<string[]>([]);
  const [history, setHistory] = useState<HistoryRow[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.meta().then((m) => {
      setRoles(m.roles);
    });
    api.history().then(setHistory);
  }, []);

  // Detect skills in the job description as the user types (debounced).
  useEffect(() => {
    if (jd.trim().length < 20) return setSkills([]);
    const t = setTimeout(() => api.skills(jd).then((r) => setSkills(r.skills)), 350);
    return () => clearTimeout(t);
  }, [jd]);

  async function start() {
    setBusy(true);
    setError(null);
    try {
      const s = await api.create({ role, level, type, count, jobDescription: jd });
      navigate(`/interview/${s._id}`);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="studio-bg min-h-screen">
      <Header right={<a href="https://github.com/m-umer-mustafa/mockmate" className="hover:text-ink">GitHub</a>} />
      <main className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <section className="grid grid-cols-[minmax(0,1fr)] items-center gap-8 py-6 md:grid-cols-[1.2fr_1fr]">
          <div>
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mb-4 inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 font-mono text-xs text-muted ring-1 ring-line">
              <span className="h-2 w-2 rounded-full bg-lime" /> Voice interviews in your browser
            </motion.p>
            <motion.h1 initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="font-display text-4xl font-bold leading-[1.05] tracking-tight [overflow-wrap:anywhere] sm:text-5xl md:text-6xl">
              Practise the interview <span className="text-violet">before</span> the interview.
            </motion.h1>
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 }} className="mt-5 max-w-lg text-lg text-muted">
              MockMate asks real questions for your target role out loud, listens to your answer, and scores it against a rubric: what you covered, how you structured it and how you said it.
            </motion.p>
          </div>
          <div className="flex justify-center">
            <Orb state="idle" size={300} />
          </div>
        </section>

        <section className="card grid grid-cols-[minmax(0,1fr)] gap-8 p-4 sm:p-6 md:grid-cols-2 md:p-8">
          <div className="space-y-6">
            <div>
              <p className="mb-3 font-display font-semibold">Role</p>
              <div className="grid grid-cols-2 gap-3">
                {roles.map((r) => (
                  <motion.button
                    key={r.id}
                    whileHover={{ y: -3 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setRole(r.id)}
                    className={`rounded-2xl border-2 p-4 text-left transition-colors ${role === r.id ? "border-violet bg-violet-soft/60" : "border-line bg-white"}`}
                  >
                    <svg viewBox="0 0 24 24" className="mb-2 h-6 w-6" fill="none" stroke={role === r.id ? "#5b45ff" : "#6b6790"} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                      <path d={ROLE_GLYPHS[r.id]} />
                    </svg>
                    <p className="font-semibold">{r.label}</p>
                    <p className="mt-0.5 text-xs text-muted">{r.blurb}</p>
                  </motion.button>
                ))}
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="mb-2 text-sm font-semibold">Level</p>
                <Segmented value={level} onChange={setLevel} options={[["Intern", "Intern"], ["Junior", "Junior"], ["Mid-level", "Mid"]]} />
              </div>
              <div>
                <p className="mb-2 text-sm font-semibold">Questions: {count}</p>
                <input type="range" min={1} max={8} value={count} onChange={(e) => setCount(Number(e.target.value))} className="mt-2 w-full accent-violet-600" />
              </div>
            </div>
            <div>
              <p className="mb-2 text-sm font-semibold">Interview type</p>
              <Segmented value={type} onChange={setType} options={[["mixed", "Mixed"], ["technical", "Technical"], ["behavioral", "Behavioural"]]} />
            </div>
          </div>

          <div className="flex flex-col">
            <p className="mb-2 font-display font-semibold">
              Job description <span className="font-sans text-sm font-normal text-muted">(optional)</span>
            </p>
            <textarea
              value={jd}
              onChange={(e) => setJd(e.target.value)}
              placeholder="Paste the job post. MockMate picks questions that match the skills it asks for."
              className="min-h-44 flex-1 resize-none rounded-2xl border border-line bg-mist/60 p-4 text-sm outline-none focus:border-violet"
            />
            <div className="mt-3 flex min-h-8 flex-wrap gap-1.5">
              <AnimatePresence>
                {skills.map((s) => (
                  <motion.span key={s} initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className="rounded-full bg-lime/60 px-2.5 py-1 font-mono text-xs">
                    {s}
                  </motion.span>
                ))}
              </AnimatePresence>
            </div>
            <p className="mt-2 text-xs text-muted">
              {claude ? "Claude will tailor the questions to this job description." : "Questions come from the built-in bank, ranked by the skills found above."}
            </p>
            <button
              onClick={start}
              disabled={busy}
              className="mt-5 rounded-2xl bg-ink py-4 font-display text-lg font-semibold text-white transition hover:bg-violet active:scale-[0.98] disabled:opacity-50"
            >
              {busy ? "Preparing your interviewer..." : "Start interview"}
            </button>
            {error && <p className="mt-2 text-sm text-coral">{error}</p>}
          </div>
        </section>

        {history.length > 0 && (
          <section className="mt-10">
            <div className="mb-4 flex items-end justify-between">
              <h2 className="font-display text-2xl font-bold">Your progress</h2>
              <Trend rows={history} />
            </div>
            <div className="grid gap-3 md:grid-cols-3">
              {history.slice(0, 6).map((h, i) => (
                <motion.div key={h._id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                  <Link to={`/report/${h._id}`} className="card flex items-center justify-between p-4 transition hover:-translate-y-0.5">
                    <div>
                      <p className="font-semibold">{h.roleLabel}</p>
                      <p className="text-xs text-muted">
                        {h.level} · {h.type} · {h.questionCount} questions · {new Date(h.completedAt).toLocaleDateString()}
                      </p>
                    </div>
                    <span className="font-display text-2xl font-bold" style={{ color: scoreColor(h.overall) }}>
                      {h.overall}
                    </span>
                  </Link>
                </motion.div>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
