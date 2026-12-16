import { motion } from "motion/react";
import { scoreColor, type Scores } from "../lib/api";

export function ScoreRing({ value, size = 140, label = "score" }: { value: number; size?: number; label?: string }) {
  const r = size / 2 - 10;
  const c = 2 * Math.PI * r;
  const color = scoreColor(value);
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#e9e4ff" strokeWidth={10} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={10}
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - value / 100) }}
          transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <motion.div initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.3 }} className="font-display font-bold" style={{ fontSize: size / 3.6, color }}>
            {value}
          </motion.div>
          <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted">{label}</div>
        </div>
      </div>
    </div>
  );
}

const AXES: (keyof Scores)[] = ["coverage", "structure", "delivery", "depth"];
const LABELS: Record<keyof Scores, string> = { coverage: "Content", structure: "Structure", delivery: "Delivery", depth: "Depth" };

/** A four-axis radar chart with an animated polygon. */
export function Radar({ scores, size = 280 }: { scores: Scores; size?: number }) {
  const cx = size / 2;
  const cy = size / 2;
  const R = size / 2 - 58;
  const pt = (i: number, v: number) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / AXES.length;
    return [cx + Math.cos(a) * R * v, cy + Math.sin(a) * R * v];
  };
  const poly = AXES.map((k, i) => pt(i, Math.max(0.04, scores[k] / 100)).join(",")).join(" ");
  return (
    <svg width={size} height={size} role="img" aria-label="Score breakdown" className="overflow-visible">
      {[0.25, 0.5, 0.75, 1].map((f) => (
        <polygon key={f} points={AXES.map((_, i) => pt(i, f).join(",")).join(" ")} fill="none" stroke="#e3dff7" />
      ))}
      {AXES.map((_, i) => {
        const [x, y] = pt(i, 1);
        return <line key={i} x1={cx} y1={cy} x2={x} y2={y} stroke="#e3dff7" />;
      })}
      <motion.polygon
        points={poly}
        fill="rgb(91 69 255 / 0.22)"
        stroke="#5b45ff"
        strokeWidth={2.5}
        strokeLinejoin="round"
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 120, damping: 14, delay: 0.2 }}
        style={{ transformOrigin: `${cx}px ${cy}px` }}
      />
      {AXES.map((k, i) => {
        const [x, y] = pt(i, 1.22);
        return (
          <text key={k} x={x} y={y} textAnchor="middle" dominantBaseline="middle" className="fill-ink font-sans text-[12px] font-semibold">
            {LABELS[k]}
            <tspan x={x} dy="15" className="fill-muted font-mono text-[11px] font-normal">
              {scores[k]}
            </tspan>
          </text>
        );
      })}
    </svg>
  );
}

export function Bar({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="mb-1 flex justify-between text-sm">
        <span className="font-medium">{label}</span>
        <span className="font-mono text-muted">{value}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-violet-soft">
        <motion.div className="h-full rounded-full" style={{ background: scoreColor(value) }} initial={{ width: 0 }} animate={{ width: `${value}%` }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }} />
      </div>
    </div>
  );
}
