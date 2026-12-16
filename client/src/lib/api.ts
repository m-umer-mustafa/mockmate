export type Role = { id: string; label: string; blurb: string };
export type Scores = { coverage: number; structure: number; delivery: number; depth: number };
export type Coverage = { point: string; status: "covered" | "partial" | "missed"; similarity: number; evidence: string | null };
export type Answer = {
  transcript: string;
  seconds?: number;
  overall: number;
  scores: Scores;
  coverage: Coverage[];
  star: { situation: boolean; task: boolean; action: boolean; result: boolean } | null;
  metrics: { words: number; wpm: number | null; fillers: { total: number; perHundred: number; counts: Record<string, number> } };
  feedback: { strengths: string[]; improvements: string[]; modelAnswer: string | null; source: string };
};
export type Question = { _id: string; text: string; type: "technical" | "behavioral"; keyPoints?: string[]; answer?: Answer };
export type Session = {
  _id: string;
  candidate: string;
  roleLabel: string;
  level: string;
  type: string;
  skills: string[];
  tailored: boolean;
  questions: Question[];
  status: string;
  overall?: number;
  averages?: Scores;
  completedAt?: string;
};
export type HistoryRow = { _id: string; roleLabel: string; level: string; type: string; overall: number; averages: Scores; completedAt: string; questionCount: number };

async function json<T>(r: Response): Promise<T> {
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error ?? `Request failed (${r.status})`);
  return r.json();
}
const post = (url: string, body: unknown) =>
  fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

export const api = {
  meta: () => fetch("/api/meta").then((r) => json<{ roles: Role[]; claude: boolean; serverKey: boolean }>(r)),
  skills: (text: string) => post("/api/jd/skills", { text }).then((r) => json<{ skills: string[] }>(r)),
  create: (body: object) => post("/api/sessions", body).then((r) => json<Session>(r)),
  session: (id: string) => fetch(`/api/sessions/${id}`).then((r) => json<Session>(r)),
  history: () => fetch("/api/sessions").then((r) => json<HistoryRow[]>(r)),
  answer: (id: string, index: number, transcript: string, seconds?: number) =>
    post(`/api/sessions/${id}/questions/${index}/answer`, { transcript, seconds }).then((r) => json<Question>(r)),
  finish: (id: string) => post(`/api/sessions/${id}/finish`, {}).then((r) => json<Session>(r)),
};

export function scoreColor(n: number) {
  if (n >= 75) return "#3aa655";
  if (n >= 50) return "#5b45ff";
  return "#ff7a59";
}
