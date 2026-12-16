// Behavioural rubric points describe *what a good story does* ("Explains the
// time constraint"), which sentence embeddings struggle to match against a
// concrete story ("we had 36 hours"). Each rule maps words in a rubric point
// to phrases that show that point in an answer. Rules are inferred from the
// rubric text, so they also work for questions Claude writes on the fly.

const RULES = [
  [/time constraint|deadline/, /\b(\d+\s*(hours?|days?|weeks?)|deadline|before the (demo|launch|deadline|presentation)|by (monday|tuesday|wednesday|thursday|friday|the end))\b/],
  [/prioriti|scope/, /\b(cut|prioriti[sz]ed?|focused on|scope|mvp|must-haves?|dropped)\b/],
  [/communicat|listening|listen/, /\b(updated|told|explained|talked|discussed|listened|informed|asked|proposed|kept (the|my) team)\b/],
  [/data or a quick experiment|experiment|data/, /\b(benchmark(ed)?|tested|measured|experiment|compared|prototype|numbers|metrics)\b/],
  [/learn/, /\b(learn(ed|t)|lesson|next time|taught me)\b/],
  [/root cause/, /\b(root cause|caused by|turned out|the (problem|issue|bug) was|found (that|we|the|out))\b/],
  [/reproduc|isolat|systematic|narrow/, /\b(reproduc\w*|isolat\w*|traced?|logs?|profil\w*|debugg\w*|narrow\w*|load test)\b/],
  [/prevent/, /\b(added (a |some )?(test|check|monitor)\w*|prevent\w*|so it (never|would not)|regression)\b/],
  [/technology and why|why it was needed/, /\b(needed|had never|new to|never used|required)\b/],
  [/docs|prototype|expert|learning approach/, /\b(docs|documentation|tutorial|prototype|course|asked|read)\b/],
  [/applied/, /\b(applied|used it|then i (applied|used|built)|on the real)\b/],
  [/own contribution|specific contribution/, /\b(i (built|wrote|designed|owned|led|was responsible)|myself|my (part|role|job))\b/],
  [/technical challenge|challenge/, /\b(hardest|challeng\w*|difficult|tricky|problem)\b/],
  [/feedback honestly|defensive/, /\b(told me|feedback|pointed out|took it seriously|reviewer)\b/],
  [/specific changes|changes made/, /\b(started|changed|now i|began|switched|i (split|rewrote|moved))\b/],
  [/both points of view|situation and both/, /\b(wanted|preferred|thought|suggested|argued)\b/],
  [/what the project was|who it was for/, /\b(is a|was a|tool|app|platform|system) .{0,60}\b(for|that|which|people|users|students)\b/],
  [/context|situation|why the bug mattered/, /\b(during|when i was|at my|in (my|our|a) (\w+ )?(project|internship|job|team|course|hackathon)|we were|we had)\b/],
  [/result|outcome|impact/, /\b(as a result|in the end|result(ed)? in|delivered|shipped|launched|placed|won|improved|reduced|dropped|cut .* by|on time|\d+ ?(%|percent|x|ms|seconds|users|hours))\b/],
];

/** Returns the answer pattern implied by a rubric point, or null. */
export function cueFor(point) {
  const p = point.toLowerCase();
  const hit = RULES.find(([kp]) => kp.test(p));
  if (!hit) return null;
  // "Concrete result, ideally with numbers" needs a number as well as a result phrase.
  if (/number/.test(p)) return { test: (t) => hit[1].test(t) && /\d/.test(t), source: hit[1].source };
  return hit[1];
}

/** Content stems in a rubric point, ignoring meta words such as "explains" or "mentions". */
const META = new Set(["explains", "describes", "shows", "gives", "mentions", "names", "shares", "sets", "uses", "use", "like", "such", "the", "and", "with", "from", "that", "this", "their", "them", "they", "what", "when", "how", "not", "just", "too", "but", "into", "for", "only", "also"]);
const stem = (w) => w.replace(/(ing|ed|es|s)$/, "");
export function contentStems(text) {
  return [...new Set((String(text).toLowerCase().match(/[a-z][a-z0-9-]{2,}/g) ?? []).filter((w) => !META.has(w)).map(stem))];
}

/** Fraction of the rubric point's content stems that appear in the answer (0-1). */
export function lexicalOverlap(point, answer) {
  const need = contentStems(point);
  if (!need.length) return 0;
  const have = new Set(contentStems(answer));
  return need.filter((s) => have.has(s)).length / need.length;
}
