import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import Header from "../components/Header";
import Orb from "../components/Orb";
import Feedback from "../components/Feedback";
import { api, type Question, type Session } from "../lib/api";
import { canListen, useListener, useSpeaker } from "../lib/speech";

const FILLER_RE = /\b(um|uh|erm|basically|actually|literally|you know|i mean)\b/gi;

/** Reveals the question word by word, in time with the interviewer's voice. */
function TypedQuestion({ text }: { text: string }) {
  const words = text.split(" ");
  return (
    <h2 className="font-display text-2xl font-semibold leading-snug md:text-3xl">
      {words.map((w, i) => (
        <motion.span key={`${text}-${i}`} initial={{ opacity: 0, y: 6, filter: "blur(4px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={{ delay: i * 0.045 }} className="inline-block pr-[0.28em]">
          {w}
        </motion.span>
      ))}
    </h2>
  );
}

export default function Interview() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const [session, setSession] = useState<Session | null>(null);
  const [index, setIndex] = useState(0);
  const [mode, setMode] = useState<"voice" | "type">(canListen ? "voice" : "type");
  const [typed, setTyped] = useState("");
  const [result, setResult] = useState<Question | null>(null);
  const [scoring, setScoring] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const startedAt = useRef<number | null>(null);
  const speaker = useSpeaker();
  const listener = useListener();

  useEffect(() => {
    api.session(id).then((s) => {
      setSession(s);
      const firstOpen = s.questions.findIndex((q) => !q.answer);
      setIndex(firstOpen === -1 ? 0 : firstOpen);
    });
  }, [id]);

  const question = session?.questions[index];

  // Ask each new question out loud.
  useEffect(() => {
    if (!question) return;
    setResult(null);
    setTyped("");
    listener.reset();
    startedAt.current = null;
    setElapsed(0);
    const t = setTimeout(() => speaker.speak(question.text), 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [question?._id]);

  // Answer timer
  useEffect(() => {
    const t = setInterval(() => {
      if (startedAt.current) setElapsed(Math.round((Date.now() - startedAt.current) / 1000));
    }, 500);
    return () => clearInterval(t);
  }, []);

  const answerText = mode === "voice" ? `${listener.transcript} ${listener.interim}`.trim() : typed;
  const liveWords = answerText.split(/\s+/).filter(Boolean).length;
  const liveFillers = (answerText.match(FILLER_RE) ?? []).length;
  const liveWpm = elapsed > 5 ? Math.round(liveWords / (elapsed / 60)) : null;

  function toggleMic() {
    if (listener.listening) return listener.stop();
    speaker.stop();
    startedAt.current ??= Date.now();
    listener.start();
  }

  async function submit() {
    listener.stop();
    const transcript = (mode === "voice" ? listener.transcript : typed).trim();
    if (!transcript) return;
    setScoring(true);
    const seconds = mode === "voice" && startedAt.current ? (Date.now() - startedAt.current) / 1000 : undefined;
    const q = await api.answer(id, index, transcript, seconds);
    setScoring(false);
    setResult(q);
    setSession((s) => (s ? { ...s, questions: s.questions.map((x, i) => (i === index ? q : x)) } : s));
  }

  async function next() {
    if (!session) return;
    if (index + 1 < session.questions.length) setIndex(index + 1);
    else {
      await api.finish(id);
      navigate(`/report/${id}`);
    }
  }

  const orbState = scoring ? "thinking" : listener.listening ? "listening" : speaker.speaking ? "speaking" : "idle";
  const caption = useMemo(
    () =>
      ({
        thinking: "Scoring your answer...",
        listening: "Listening",
        speaking: "Asking",
        idle: result ? "Here is how that went" : "Your turn",
      })[orbState],
    [orbState, result],
  );

  if (!session || !question) return <div className="studio-bg grid min-h-screen place-items-center text-muted">Setting up the room...</div>;
  const isLast = index + 1 === session.questions.length;

  return (
    <div className="studio-bg min-h-screen">
      <Header
        right={
          <>
            <span className="min-w-0 truncate">
              {session.roleLabel} · {session.level}
            </span>
            <div className="flex gap-1.5">
              {session.questions.map((q, i) => (
                <motion.span key={q._id} layout className={`h-2 rounded-full ${i === index ? "w-6 bg-violet" : q.answer ? "w-2 bg-lime" : "w-2 bg-line"}`} />
              ))}
            </div>
          </>
        }
      />
      <main className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] gap-8 px-4 pb-16 sm:px-6 lg:grid-cols-[22rem_minmax(0,1fr)]">
        <aside className="flex flex-col items-center gap-4 lg:sticky lg:top-6 lg:self-start">
          <Orb state={orbState} level={listener.level} size={280} />
          <motion.p key={caption} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="font-mono text-xs uppercase tracking-[0.25em] text-muted">
            {caption}
          </motion.p>
          {!result && (
            <div className="grid w-full grid-cols-3 gap-2 text-center">
              {[
                ["time", `${Math.floor(elapsed / 60)}:${String(elapsed % 60).padStart(2, "0")}`],
                ["wpm", liveWpm ?? "--"],
                ["fillers", liveFillers],
              ].map(([k, v]) => (
                <div key={k} className="card rounded-2xl py-3">
                  <div className="font-display text-xl font-bold">{v}</div>
                  <div className="font-mono text-[10px] uppercase tracking-widest text-muted">{k}</div>
                </div>
              ))}
            </div>
          )}
        </aside>

        <section className="space-y-6">
          <div className="card p-6 md:p-8">
            <div className="mb-4 flex items-center justify-between">
              <span className="font-mono text-xs uppercase tracking-[0.2em] text-muted">
                Question {index + 1} of {session.questions.length} · {question.type}
              </span>
              <button onClick={() => speaker.speak(question.text)} className="text-sm font-semibold text-violet hover:underline">
                Repeat question
              </button>
            </div>
            <TypedQuestion text={question.text} />
          </div>

          <AnimatePresence mode="wait">
            {!result ? (
              <motion.div key="answer" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} className="card space-y-4 p-6 md:p-8">
                <div className="flex items-center justify-between">
                  <p className="font-display font-semibold">Your answer</p>
                  {canListen && (
                    <button onClick={() => setMode(mode === "voice" ? "type" : "voice")} className="text-sm text-muted hover:text-ink">
                      {mode === "voice" ? "Type instead" : "Answer by voice"}
                    </button>
                  )}
                </div>
                {mode === "voice" ? (
                  <>
                    <div className="min-h-36 rounded-2xl bg-mist/70 p-4 text-[15px] leading-7">
                      {listener.transcript || listener.interim ? (
                        <>
                          {listener.transcript} <span className="text-muted">{listener.interim}</span>
                        </>
                      ) : (
                        <span className="text-muted">Press the microphone and answer as you would in the real interview. Your words appear here live.</span>
                      )}
                    </div>
                    {listener.error && <p className="text-sm text-coral">{listener.error}</p>}
                    <div className="flex items-center gap-3">
                      <motion.button
                        onClick={toggleMic}
                        whileTap={{ scale: 0.94 }}
                        className={`grid h-14 w-14 place-items-center rounded-full text-white shadow-lg transition ${listener.listening ? "bg-coral" : "bg-violet"}`}
                        aria-label={listener.listening ? "Stop recording" : "Start recording"}
                      >
                        {listener.listening ? (
                          <span className="h-4 w-4 rounded-sm bg-white" />
                        ) : (
                          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
                            <rect x="9" y="3" width="6" height="11" rx="3" />
                            <path d="M5 11a7 7 0 0014 0M12 18v3" />
                          </svg>
                        )}
                      </motion.button>
                      <span className="text-sm text-muted">{listener.listening ? "Recording. Press again to pause." : "Tap to start speaking"}</span>
                    </div>
                  </>
                ) : (
                  <textarea
                    value={typed}
                    onChange={(e) => {
                      startedAt.current ??= Date.now();
                      setTyped(e.target.value);
                    }}
                    placeholder="Type your answer the way you would say it..."
                    className="min-h-44 w-full resize-y rounded-2xl border border-line bg-mist/60 p-4 text-[15px] leading-7 outline-none focus:border-violet"
                  />
                )}
                <div className="flex justify-end">
                  <button
                    onClick={submit}
                    disabled={scoring || !answerText.trim()}
                    className="rounded-2xl bg-ink px-6 py-3 font-semibold text-white transition hover:bg-violet active:scale-[0.98] disabled:opacity-40"
                  >
                    {scoring ? "Scoring..." : "Submit answer"}
                  </button>
                </div>
              </motion.div>
            ) : (
              <motion.div key="result" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="card space-y-6 p-6 md:p-8">
                <Feedback answer={result.answer!} />
                <div className="flex justify-end">
                  <button onClick={next} className="rounded-2xl bg-violet px-6 py-3 font-semibold text-white transition hover:bg-ink active:scale-[0.98]">
                    {isLast ? "Finish and see report" : "Next question"}
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>
      </main>
    </div>
  );
}
