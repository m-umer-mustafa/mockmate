import test from "node:test";
import assert from "node:assert/strict";
import { depthScore, fillerStats, paceScore, starParts, wordsPerMinute } from "../src/lib/delivery.js";
import { windows } from "../src/lib/scoring.js";
import { cueFor, lexicalOverlap } from "../src/lib/cues.js";
import { detectSkills, planInterview } from "../src/lib/plan.js";

test("filler words are counted, but 'like' as a verb is not", () => {
  const s = fillerStats("Um so I like React because, like, it is basically simple, you know");
  assert.equal(s.counts.um, 1);
  assert.equal(s.counts.like, 1);
  assert.equal(s.counts.basically, 1);
  assert.equal(s.counts["you know"], 1);
});

test("words per minute needs a real duration", () => {
  assert.equal(wordsPerMinute("one two three four five six", 3), null);
  assert.equal(wordsPerMinute(Array(150).fill("w").join(" "), 60), 150);
});

test("pace and depth reward the comfortable middle", () => {
  assert.equal(paceScore(140), 1);
  assert.ok(paceScore(220) < 0.5);
  assert.equal(depthScore(150), 1);
  assert.ok(depthScore(10) < 0.2);
});

test("STAR detection finds all four parts of a structured story", () => {
  const star = starParts(
    "During my final year project the app kept crashing. My job was to find out why. First I reproduced it, then I traced the memory usage and fixed a leak. As a result crashes dropped by 90%.",
  );
  assert.deepEqual(star, { situation: true, task: true, action: true, result: true });
});

test("behavioural rubric cues are inferred from the rubric wording", () => {
  const story = "during a hackathon we had 36 hours. i cut scope to three screens and kept the team updated. we delivered on time and placed in the top five.";
  assert.ok(cueFor("Explains the goal and the time constraint").test(story));
  assert.ok(cueFor("Describes how work was prioritised or scope was cut").test(story));
  assert.ok(cueFor("Shows clear communication with the team or stakeholders").test(story));
  const withNumbers = cueFor("Gives a concrete result, ideally with numbers");
  assert.equal(withNumbers.test("in the end we delivered it on time."), false);
  assert.ok(withNumbers.test("in the end we cut load time by 40%."));
  assert.deepEqual(starParts(story), { situation: true, task: false, action: true, result: true });
});

test("lexical overlap ignores rubric meta words", () => {
  assert.equal(lexicalOverlap("Mentions Redis caching", "we used redis for caching"), 1);
  assert.equal(lexicalOverlap("Explains indexes", "no match here"), 0);
});

test("unpunctuated transcripts are split into overlapping windows", () => {
  const w = windows(Array.from({ length: 40 }, (_, i) => `w${i}`).join(" "), 18, 9);
  assert.equal(w[0].split(" ").length, 18);
  assert.ok(w.length >= 3);
  assert.ok(w.at(-1).endsWith("w39"));
});

test("skills are detected from a job description", () => {
  const skills = detectSkills("We need a MERN developer: React, Node.js, Express, MongoDB, Docker and REST APIs.");
  for (const s of ["react", "node", "express", "mongodb", "docker", "rest"]) assert.ok(skills.includes(s), s);
});

test("a mixed plan opens with a behavioural question and respects the count", () => {
  const plan = planInterview({ role: "mern", type: "mixed", count: 5, seed: 42 });
  assert.equal(plan.length, 5);
  assert.equal(plan[0].type, "behavioral");
  assert.equal(plan.filter((q) => q.type === "technical").length, 3);
  assert.ok(planInterview({ role: "ml", type: "technical", count: 3, seed: 1 }).every((q) => q.role === "ml"));
});
