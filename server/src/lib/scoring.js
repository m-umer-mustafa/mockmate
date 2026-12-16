import { cosine, embed } from "../ai/embeddings.js";
import { cueFor, lexicalOverlap } from "./cues.js";
import { clamp01, depthScore, fillerStats, paceScore, specificity, starParts, wordsPerMinute, words } from "./delivery.js";

const COVERED = 0.52;
const PARTIAL = 0.42;

/**
 * Spoken transcripts often have no punctuation, so the answer is cut into
 * overlapping windows of ~18 words and each key point is matched against the
 * closest window.
 */
export function windows(text, size = 18, step = 9) {
  const w = String(text).split(/\s+/).filter(Boolean);
  if (w.length <= size) return w.length ? [w.join(" ")] : [];
  const out = [];
  for (let i = 0; i < w.length; i += step) {
    out.push(w.slice(i, i + size).join(" "));
    if (i + size >= w.length) break;
  }
  return out;
}

/**
 * Matches each rubric point against the answer with three signals:
 *  - semantic: best cosine similarity between the point and any answer window
 *  - lexical: share of the point's content words that appear in the answer (small boost)
 *  - cues (behavioural only): a phrase pattern implied by the rubric wording
 */
export async function keyPointCoverage(answer, keyPoints, { behavioral = false } = {}) {
  const parts = windows(answer);
  if (!parts.length) return keyPoints.map((p) => ({ point: p, status: "missed", similarity: 0, evidence: null }));
  const vecs = await embed([...keyPoints, ...parts]);
  const kp = vecs.slice(0, keyPoints.length);
  const av = vecs.slice(keyPoints.length);
  const lower = answer.toLowerCase();
  return keyPoints.map((point, i) => {
    let best = -1;
    let at = 0;
    av.forEach((v, j) => {
      const s = cosine(kp[i], v);
      if (s > best) {
        best = s;
        at = j;
      }
    });
    const score = best + 0.12 * lexicalOverlap(point, answer);
    let status = score >= COVERED ? "covered" : score >= PARTIAL ? "partial" : "missed";
    let evidence = status !== "missed" ? parts[at] : null;
    if (behavioral && status !== "covered") {
      const cue = cueFor(point);
      if (cue?.test(lower)) {
        status = "covered";
        evidence = parts.find((p) => cue.test(p.toLowerCase())) ?? parts[at];
      }
    }
    return { point, status, similarity: Math.round(score * 100) / 100, evidence };
  });
}

/** Scores one answer. Every sub-score is 0-1; the overall score is 0-100. */
export async function scoreAnswer({ question, answer, seconds }) {
  const wc = words(answer).length;
  const coverage = await keyPointCoverage(answer, question.keyPoints, { behavioral: question.type === "behavioral" });
  const coverageScore = coverage.reduce((s, c) => s + (c.status === "covered" ? 1 : c.status === "partial" ? 0.5 : 0), 0) / coverage.length;

  const star = starParts(answer);
  const structureScore =
    question.type === "behavioral"
      ? Object.values(star).filter(Boolean).length / 4
      : clamp01(0.4 + 0.6 * specificity(answer));

  const filler = fillerStats(answer);
  const wpm = wordsPerMinute(answer, seconds);
  const deliveryScore = clamp01(0.6 * paceScore(wpm) + 0.4 * clamp01(1 - filler.perHundred / 8));
  const depth = depthScore(wc);

  const overall = Math.round(100 * (0.5 * coverageScore + 0.2 * structureScore + 0.15 * deliveryScore + 0.15 * depth));
  return {
    overall,
    scores: {
      coverage: Math.round(coverageScore * 100),
      structure: Math.round(structureScore * 100),
      delivery: Math.round(deliveryScore * 100),
      depth: Math.round(depth * 100),
    },
    coverage,
    star: question.type === "behavioral" ? star : null,
    metrics: { words: wc, seconds: seconds ?? null, wpm, fillers: filler },
  };
}

/** Rule-based coaching notes, used when Claude is not configured. */
export function ruleFeedback(question, result) {
  const strengths = [];
  const improvements = [];
  const covered = result.coverage.filter((c) => c.status === "covered");
  const missed = result.coverage.filter((c) => c.status === "missed");
  if (covered.length) strengths.push(`You covered ${covered.length} of ${result.coverage.length} key points, including: ${covered[0].point.toLowerCase()}.`);
  for (const m of missed.slice(0, 2)) improvements.push(`Mention that ${m.point.charAt(0).toLowerCase()}${m.point.slice(1)}.`);
  if (result.star) {
    const missing = Object.entries(result.star).filter(([, v]) => !v).map(([k]) => k);
    if (!missing.length) strengths.push("Your story had a clear situation, task, action and result.");
    else improvements.push(`Your story was missing the ${missing.join(" and ")} part of the STAR structure.`);
  }
  const { wpm, fillers, words: wc } = result.metrics;
  if (wpm && wpm > 175) improvements.push(`You spoke at ${wpm} words per minute. Slow down a little; 130-160 is easier to follow.`);
  if (wpm && wpm < 100) improvements.push(`You spoke at ${wpm} words per minute. A slightly faster pace will sound more confident.`);
  if (fillers.total >= 4) improvements.push(`You used ${fillers.total} filler words. Pausing silently sounds stronger than "um" or "like".`);
  else if (wc > 40) strengths.push("Very few filler words.");
  if (wc < 60) improvements.push("Your answer was short. Add a concrete example from a project you built.");
  if (!strengths.length) strengths.push("You attempted the question; keep practising and the structure will come.");
  return { strengths, improvements, modelAnswer: null };
}
