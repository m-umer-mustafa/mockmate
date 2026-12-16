import Anthropic from "@anthropic-ai/sdk";

// Claude is optional. With ANTHROPIC_API_KEY set it tailors questions to a
// pasted job description and writes coaching feedback plus a model answer.
// Without it, MockMate uses its built-in question bank and rule-based feedback.
const client = process.env.ANTHROPIC_API_KEY ? new Anthropic() : null;
export const claudeEnabled = Boolean(client);
const MODEL = "claude-opus-5-5";

async function structured({ system, prompt, schema, effort = "low", maxTokens = 6000 }) {
  try {
    const response = await client.beta.messages.create({
      model: MODEL,
      max_tokens: maxTokens,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort, format: { type: "json_schema", schema } },
      system,
      messages: [{ role: "user", content: prompt }],
    });
    if (response.stop_reason === "refusal") return null;
    const text = response.content.find((b) => b.type === "text")?.text;
    return text ? JSON.parse(text) : null;
  } catch (error) {
    if (error instanceof Anthropic.APIError) console.warn(`[claude] API error ${error.status}: ${error.message}`);
    else console.warn("[claude] request failed:", error.message);
    return null;
  }
}

/** Generates interview questions tailored to a job description. Returns null on failure. */
export async function tailorQuestions({ roleLabel, level, jobDescription, count, mix }) {
  if (!client) return null;
  const data = await structured({
    effort: "medium",
    system:
      "You are a senior engineer preparing a realistic interview. Write clear spoken questions (one sentence or two) and 3-5 short key points a strong answer covers.",
    prompt: `Role: ${roleLabel} (${level}).\nQuestion mix: ${mix}.\nWrite ${count} questions for this job description:\n\n${jobDescription.slice(0, 6000)}`,
    schema: {
      type: "object",
      properties: {
        questions: {
          type: "array",
          items: {
            type: "object",
            properties: {
              text: { type: "string" },
              type: { type: "string", enum: ["technical", "behavioral"] },
              keyPoints: { type: "array", items: { type: "string" } },
            },
            required: ["text", "type", "keyPoints"],
            additionalProperties: false,
          },
        },
      },
      required: ["questions"],
      additionalProperties: false,
    },
  });
  return data?.questions?.length ? data.questions.slice(0, count) : null;
}

/** Writes personalised feedback for one answer, given the automatic scores. */
export async function coachAnswer({ question, answer, result }) {
  if (!client) return null;
  return structured({
    system:
      "You are a supportive but honest interview coach for junior engineers. Be specific, refer to what the candidate actually said, and keep each bullet under 30 words. No emojis.",
    prompt: `Question: ${question.text}\nKey points: ${question.keyPoints.join("; ")}\nAutomatic scores (0-100): ${JSON.stringify(result.scores)}\n\nCandidate's answer (speech transcript):\n${answer}`,
    schema: {
      type: "object",
      properties: {
        strengths: { type: "array", items: { type: "string" } },
        improvements: { type: "array", items: { type: "string" } },
        modelAnswer: { type: "string" },
      },
      required: ["strengths", "improvements", "modelAnswer"],
      additionalProperties: false,
    },
  });
}
