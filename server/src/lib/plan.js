import { QUESTIONS, SKILL_LEXICON } from "../data/questions.js";

/** Finds known skills mentioned in a job description. */
export function detectSkills(text) {
  const t = ` ${String(text ?? "").toLowerCase()} `;
  return SKILL_LEXICON.filter((s) => {
    const esc = s.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
    return new RegExp(`[^a-z]${esc}(js)?[^a-z]`).test(t);
  });
}

/**
 * Picks questions from the bank. Technical questions for the role come first,
 * ranked by how many of their skills appear in the job description; the rest
 * are behavioural. Selection is deterministic for a given seed so tests are stable.
 */
export function planInterview({ role, type, count, skills = [], seed = Date.now() }) {
  const rand = mulberry32(seed);
  const shuffle = (arr) => arr.map((q) => [rand(), q]).sort((a, b) => a[0] - b[0]).map(([, q]) => q);
  const overlap = (q) => q.skills.filter((s) => skills.some((k) => s.includes(k) || k.includes(s))).length;

  const technical = shuffle(QUESTIONS.filter((q) => q.role === role)).sort((a, b) => overlap(b) - overlap(a));
  const behavioral = shuffle(QUESTIONS.filter((q) => q.type === "behavioral"));

  let nTech;
  if (type === "technical") nTech = count;
  else if (type === "behavioral") nTech = 0;
  else nTech = Math.ceil(count * 0.6);
  nTech = Math.min(nTech, technical.length);
  const picked = [...technical.slice(0, nTech), ...behavioral.slice(0, count - nTech)];
  // Open with a behavioural warm-up when the interview is mixed, like a real one.
  if (type === "mixed" && picked.length > 1) picked.unshift(picked.pop());
  return picked.slice(0, count);
}

function mulberry32(a) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
