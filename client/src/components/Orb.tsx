import { motion } from "motion/react";

type Props = { state: "idle" | "speaking" | "listening" | "thinking"; level?: number; size?: number };

/**
 * The interviewer. A morphing gradient blob that breathes when idle, pulses
 * while speaking, follows the microphone level while listening and spins
 * while the answer is being scored.
 */
export default function Orb({ state, level = 0, size = 260 }: Props) {
  const scale =
    state === "listening" ? 1 + level * 0.35 : state === "speaking" ? [1, 1.08, 0.98, 1.06, 1] : state === "thinking" ? 0.92 : [1, 1.03, 1];
  const transition =
    state === "listening"
      ? { type: "spring" as const, stiffness: 300, damping: 18 }
      : { duration: state === "speaking" ? 1.1 : 4, repeat: Infinity, ease: "easeInOut" as const };
  return (
    <div className="relative grid aspect-square place-items-center" style={{ width: `min(${size}px, 78vw)` }}>
      <motion.div
        className="absolute inset-0 rounded-full"
        animate={{ opacity: state === "idle" ? 0.35 : 0.6, scale: state === "listening" ? 1.1 + level * 0.4 : 1.05 }}
        style={{ background: "radial-gradient(circle, rgb(91 69 255 / 0.35), transparent 65%)" }}
      />
      <motion.div animate={{ scale }} transition={transition} className="relative" style={{ width: "72%", height: "72%" }}>
        <motion.div
          className="blob absolute inset-0"
          animate={{ rotate: state === "thinking" ? 360 : 0 }}
          transition={state === "thinking" ? { repeat: Infinity, duration: 2.4, ease: "linear" } : { duration: 0.6 }}
          style={{
            background:
              state === "listening"
                ? "radial-gradient(circle at 35% 30%, #f6ffd9, #c6f432 40%, #5b45ff 95%)"
                : "radial-gradient(circle at 35% 30%, #f1eeff, #8b7bff 45%, #3b23d6 100%)",
            boxShadow: "inset -18px -24px 50px rgb(22 19 43 / 0.25), 0 30px 60px -20px rgb(91 69 255 / 0.6)",
          }}
        />
        <div className="blob absolute inset-[18%] opacity-40 mix-blend-screen" style={{ background: "radial-gradient(circle at 40% 35%, white, transparent 60%)", animationDelay: "-3s" }} />
      </motion.div>
    </div>
  );
}
