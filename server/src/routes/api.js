import express from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { Session } from "../models.js";
import { ROLES } from "../data/questions.js";
import { detectSkills, planInterview } from "../lib/plan.js";
import { ruleFeedback, scoreAnswer } from "../lib/scoring.js";
import { coachAnswer, tailorQuestions } from "../ai/claude.js";
import { addKeyRoutes, claudeAvailable, serverHasKey, userKey } from "../ai/userKey.js";

const router = express.Router();
router.use(userKey);
addKeyRoutes(router);

router.param("id", (_req, res, next, id) => (mongoose.isValidObjectId(id) ? next() : res.status(404).json({ error: "Not found." })));

router.get("/meta", (req, res) =>
  res.json({ roles: Object.entries(ROLES).map(([id, r]) => ({ id, ...r })), claude: claudeAvailable(req.anthropicKey), serverKey: serverHasKey }),
);

router.post("/jd/skills", (req, res) => res.json({ skills: detectSkills(req.body?.text) }));

const createInput = z.object({
  candidate: z.string().trim().max(40).optional(),
  role: z.enum(Object.keys(ROLES)),
  level: z.enum(["Intern", "Junior", "Mid-level"]).default("Junior"),
  type: z.enum(["technical", "behavioral", "mixed"]).default("mixed"),
  count: z.number().int().min(1).max(8).default(4),
  jobDescription: z.string().max(12000).optional().default(""),
});

// Key points are hidden while the interview is running so the candidate can't read the rubric.
const publicSession = (s, revealAll = false) => {
  const o = s.toObject ? s.toObject() : s;
  return {
    ...o,
    questions: o.questions.map((q) => (revealAll || q.answer ? q : { _id: q._id, text: q.text, type: q.type })),
  };
};

router.post("/sessions", async (req, res) => {
  const parsed = createInput.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Pick a role and interview type." });
  const { role, level, type, count, jobDescription, candidate } = parsed.data;
  const skills = detectSkills(jobDescription);

  let questions = null;
  let tailored = false;
  if (jobDescription.trim().length > 80) {
    questions = await tailorQuestions({ roleLabel: ROLES[role].label, level, jobDescription, count, mix: type, key: req.anthropicKey });
    tailored = Boolean(questions);
  }
  questions ??= planInterview({ role, type, count, skills }).map(({ text, type: t, keyPoints }) => ({ text, type: t, keyPoints }));

  const session = await Session.create({
    candidate: candidate || "You",
    role,
    roleLabel: ROLES[role].label,
    level,
    type,
    jobDescription,
    skills,
    tailored,
    questions,
  });
  res.status(201).json(publicSession(session));
});

router.get("/sessions", async (_req, res) => {
  const rows = await Session.find({ status: "completed" })
    .sort({ completedAt: -1 })
    .limit(30)
    .select("roleLabel level type overall averages completedAt questions.text")
    .lean();
  res.json(rows.map((r) => ({ ...r, questionCount: r.questions.length, questions: undefined })));
});

router.get("/sessions/:id", async (req, res) => {
  const s = await Session.findById(req.params.id);
  if (!s) return res.status(404).json({ error: "Session not found." });
  res.json(publicSession(s, s.status === "completed"));
});

const answerInput = z.object({ transcript: z.string().max(20000), seconds: z.number().min(0).max(1800).optional() });

router.post("/sessions/:id/questions/:index/answer", async (req, res) => {
  const parsed = answerInput.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Send the transcript of your answer." });
  const s = await Session.findById(req.params.id);
  const i = Number(req.params.index);
  if (!s || !s.questions[i]) return res.status(404).json({ error: "Question not found." });

  const question = s.questions[i];
  const { transcript, seconds } = parsed.data;
  const result = await scoreAnswer({ question, answer: transcript, seconds });
  const coached = transcript.trim().split(/\s+/).length >= 8 ? await coachAnswer({ question, answer: transcript, result, key: req.anthropicKey }) : null;
  const feedback = coached ? { ...coached, source: "claude" } : { ...ruleFeedback(question, result), source: "rules" };

  question.answer = { transcript, seconds, ...result, feedback };
  await s.save();
  res.json({ ...question.toObject() });
});

router.post("/sessions/:id/finish", async (req, res) => {
  const s = await Session.findById(req.params.id);
  if (!s) return res.status(404).json({ error: "Session not found." });
  const answered = s.questions.filter((q) => q.answer);
  if (!answered.length) return res.status(400).json({ error: "Answer at least one question first." });
  const avg = (k) => Math.round(answered.reduce((sum, q) => sum + q.answer.scores[k], 0) / answered.length);
  s.averages = { coverage: avg("coverage"), structure: avg("structure"), delivery: avg("delivery"), depth: avg("depth") };
  s.overall = Math.round(answered.reduce((sum, q) => sum + q.answer.overall, 0) / answered.length);
  s.status = "completed";
  s.completedAt = new Date();
  await s.save();
  res.json(publicSession(s, true));
});

export default router;
