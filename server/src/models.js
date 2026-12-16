import mongoose from "mongoose";

const answerSchema = new mongoose.Schema(
  {
    transcript: String,
    seconds: Number,
    overall: Number,
    scores: { coverage: Number, structure: Number, delivery: Number, depth: Number },
    coverage: [{ point: String, status: String, similarity: Number, evidence: String }],
    star: { situation: Boolean, task: Boolean, action: Boolean, result: Boolean },
    metrics: mongoose.Schema.Types.Mixed,
    feedback: { strengths: [String], improvements: [String], modelAnswer: String, source: String },
  },
  { _id: false },
);

const sessionSchema = new mongoose.Schema(
  {
    candidate: { type: String, default: "You", maxlength: 40 },
    role: String,
    roleLabel: String,
    level: String,
    type: { type: String, enum: ["technical", "behavioral", "mixed"] },
    jobDescription: String,
    skills: [String],
    tailored: Boolean,
    questions: [
      {
        text: String,
        type: { type: String },
        keyPoints: [String],
        answer: answerSchema,
      },
    ],
    status: { type: String, enum: ["in_progress", "completed"], default: "in_progress" },
    overall: Number,
    averages: { coverage: Number, structure: Number, delivery: Number, depth: Number },
    completedAt: Date,
  },
  { timestamps: true },
);

export const Session = mongoose.model("Session", sessionSchema);
