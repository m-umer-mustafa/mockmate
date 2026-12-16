// Pure, testable heuristics about *how* something was said.

const FILLERS = ["um", "uh", "erm", "like", "basically", "actually", "literally", "you know", "i mean", "kind of", "sort of", "so yeah"];

export function words(text) {
  return String(text ?? "").toLowerCase().match(/[a-z0-9']+/g) ?? [];
}

/** Counts filler words and phrases. "like" only counts when it is not used as a verb ("I like", "would like"). */
export function fillerStats(text) {
  const t = ` ${words(text).join(" ")} `;
  const counts = {};
  for (const f of FILLERS) {
    let re = new RegExp(`\\s${f}\\s`, "g");
    if (f === "like") re = /(?<!\b(?:i|we|they|you|would|don't|didn't|really|things|something|looks|look|feel|feels))\slike\s/g;
    const n = (t.match(re) ?? []).length;
    if (n) counts[f] = n;
  }
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const wc = Math.max(1, words(text).length);
  return { total, perHundred: Math.round((total / wc) * 1000) / 10, counts };
}

export function wordsPerMinute(text, seconds) {
  if (!seconds || seconds < 5) return null;
  return Math.round(words(text).length / (seconds / 60));
}

/** Detects the four parts of a STAR answer (Situation, Task, Action, Result) from cue phrases. */
export function starParts(text) {
  const t = String(text).toLowerCase();
  const cues = {
    situation: /\b(when i was|at my|during (a|an|my|our|the)|in (a|an|my|our) (\w+ )?(project|internship|job|team|course|hackathon|company)|we were|we had|the project|there was|context)\b/,
    task: /\b(my (job|role|task|responsibility|goal) was|i (was|had) (responsible|asked|supposed)|i needed to|we needed to|the goal was|had to)\b/,
    action: /\b(i (?!was\b|am\b|think\b|guess\b|had\b|needed\b|wanted\b|learned\b|learnt\b)(\w+ed|cut|set|kept|built|wrote|made|led|ran|took|put|split|got|read|sent|met|found|chose|spent|broke|drew|began|did)\b|so i|first i|then i)/,
    result: /\b(as a result|in the end|which (reduced|improved|cut|increased|led)|result(ed)? in|we (shipped|launched|delivered|reduced|improved)|it (reduced|improved|worked)|learned|learnt|\d+ ?(%|percent|x|ms|seconds|users|hours))\b/,
  };
  return Object.fromEntries(Object.entries(cues).map(([k, re]) => [k, re.test(t)]));
}

/** Specificity signals for technical answers: examples, numbers and concrete tools. */
export function specificity(text) {
  const t = String(text).toLowerCase();
  let score = 0;
  if (/\b(for example|for instance|e\.g\.|such as|in my project|i once|when i built)\b/.test(t)) score += 1;
  if (/\d/.test(t)) score += 1;
  if (/\b(trade-?off|however|but|instead|depends|on the other hand)\b/.test(t)) score += 1;
  return score / 3;
}

export function clamp01(x) {
  return Math.max(0, Math.min(1, x));
}

/** Pace score: 1.0 inside 110-170 wpm, falling off outside it. Typed answers (no timing) are neutral. */
export function paceScore(wpm) {
  if (wpm == null) return 0.8;
  if (wpm >= 110 && wpm <= 170) return 1;
  const off = wpm < 110 ? 110 - wpm : wpm - 170;
  return clamp01(1 - off / 80);
}

/** Depth: rewards answers of roughly 80-260 words; very short answers score low. */
export function depthScore(wordCount) {
  if (wordCount < 15) return 0.1;
  if (wordCount < 80) return 0.3 + (0.7 * (wordCount - 15)) / 65;
  if (wordCount <= 260) return 1;
  return clamp01(1 - (wordCount - 260) / 400);
}
