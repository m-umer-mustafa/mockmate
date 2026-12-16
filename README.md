# MockMate

**Live demo:** https://mockmate-uavp.onrender.com. Hosted on Render's free tier, so the first request after a quiet spell can take up to a minute while the server wakes up.

**An AI mock interviewer that asks questions out loud, listens to your answer and tells you exactly what you missed.**

Pick a role (Frontend, MERN, Backend or ML), optionally paste a job description, and MockMate runs a short voice interview. Every answer is transcribed live in the browser, then scored on four axes:

| Axis | How it is measured |
|---|---|
| **Content** | Each question has a rubric of key points. The answer is split into overlapping windows and every key point is matched by sentence-embedding similarity, plus a small lexical boost. Behavioural rubrics also use cue patterns inferred from the rubric wording. |
| **Structure** | STAR detection (Situation, Task, Action, Result) for behavioural questions; examples, numbers and trade-offs for technical ones. |
| **Delivery** | Words per minute (110-170 is ideal) and filler words per hundred words ("um", "basically", "you know"; "like" only when it is not a verb). |
| **Depth** | Rewards answers of roughly one to two minutes; penalises one-liners and rambling. |

The report shows an animated radar chart, a per-question rubric with the exact part of your answer that covered each point, what worked, what to improve and your progress across sessions.

![Setup](docs/screenshots/01-setup.png)

## Screenshots

| | |
|---|---|
| ![Job description skill detection](docs/screenshots/02-setup-jd.png) | ![Interview room](docs/screenshots/03-question.png) |
| ![Report](docs/screenshots/05-report.png) | ![Progress](docs/screenshots/06-history.png) |

<details><summary>Full feedback for one answer</summary>

![Feedback](docs/screenshots/04-feedback.png)
</details>

## Features

- **Voice in, voice out.** The interviewer reads each question with the Web Speech API and listens with speech recognition. A Web Audio analyser drives the animated orb from your microphone level. Typing is always available as a fallback.
- **Live delivery metrics** while you speak: timer, words per minute and filler count.
- **Job-description aware.** Paste a job post and MockMate detects the skills it asks for (React, Docker, JWT...) and ranks bank questions by overlap. With an Anthropic API key, Claude writes questions tailored to the post instead.
- **Rubric scoring that runs locally.** `all-MiniLM-L6-v2` runs in Node through Transformers.js, so no answer leaves the server unless Claude is enabled.
- **Optional Claude coaching.** With `ANTHROPIC_API_KEY` set, Claude (`claude-opus-5-5`, structured JSON output) writes specific strengths, improvements and a model answer. Without a key, rule-based feedback is generated from the scores. Refusal fallbacks are enabled (`server-side-fallback-2026-07-01`, `fallbacks: "default"`).
- **Hidden rubric.** Key points are not sent to the browser until the question has been answered.
- **Progress tracking** across sessions with a trend chart.

## Tech stack

| Layer | Tech |
|---|---|
| Frontend | React 19, TypeScript, Vite 7, Tailwind CSS v4, Motion (Framer Motion), Web Speech API, Web Audio API |
| Backend | Node.js, Express 5, Zod validation |
| Database | MongoDB with Mongoose (in-memory MongoDB for zero-setup local runs) |
| AI | Transformers.js sentence embeddings (`Xenova/all-MiniLM-L6-v2`), optional Claude via `@anthropic-ai/sdk` |
| Tooling | npm workspaces, Node test runner, GitHub Actions CI, Docker |

## How scoring works

```
answer transcript
  ├─ windows(18 words, step 9) ─┐
  │                             ├─ cosine(key point, best window) + 0.12 × lexical overlap
rubric key points ─ embed ──────┘      ≥ 0.52 covered · ≥ 0.42 partial · else missed
  │                                    (behavioural: cue pattern match → covered)
  ├─ STAR / specificity      → structure
  ├─ wpm + fillers / 100 w   → delivery
  └─ word count              → depth

overall = 50% content + 20% structure + 15% delivery + 15% depth
```

The heuristics live in `server/src/lib/delivery.js`, `cues.js` and `scoring.js`. They are pure functions covered by unit tests (`npm test`).

## Claude with your own key

Anyone using the app can turn on the Claude features without a server key: open the **Claude** control in the header, paste an Anthropic API key, and the app checks it with a free API call before saving it. With a key, Claude will tailor questions to a job description and coach each answer.

- The key is kept in the browser (localStorage) until you remove it.
- The browser sends it only to this app's own `/api` routes in an `x-anthropic-key` header. The server uses it for that request only and never stores or logs it.
- Usage is billed to the key owner's Anthropic account. If `ANTHROPIC_API_KEY` is set on the server, Claude is on for everyone.

## Deploy

`render.yaml` describes one free Render web service that runs the API and serves the built React app. In Render choose **New > Blueprint**, pick this repository and paste a MongoDB Atlas connection string for `MONGODB_URI`. The app uses its own database (`mockmate` by default, or `MONGODB_DB`), so several apps can share one cluster.
## Running locally

```bash
npm install
npm run dev        # client on :5173, API on :4000
```

No database setup is needed: if `MONGODB_URI` is empty the server starts an in-memory MongoDB. The embedding model (~25 MB) downloads on the first start and is cached in `server/.cache`.

Optional `server/.env`:

```
MONGODB_URI=mongodb+srv://...
ANTHROPIC_API_KEY=...   # tailored questions + coaching
```

Speech recognition works in Chrome and Edge. Other browsers fall back to typed answers.

```bash
npm test           # unit tests
npm run build && npm start   # production build served by Express on :4000
docker build -t mockmate . && docker run -p 4000:4000 mockmate
```

## API

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/meta` | Roles and whether Claude is enabled |
| POST | `/api/jd/skills` | Detect skills in a job description |
| POST | `/api/sessions` | Create an interview `{ role, level, type, count, jobDescription }` |
| GET | `/api/sessions/:id` | Session (rubric hidden for unanswered questions) |
| POST | `/api/sessions/:id/questions/:index/answer` | Score an answer `{ transcript, seconds }` |
| POST | `/api/sessions/:id/finish` | Compute averages and complete the session |
| GET | `/api/sessions` | Completed sessions for the progress view |

---

Built by **Muhammad Omer Mustafa** · [GitHub](https://github.com/m-umer-mustafa) · [Portfolio](https://portfolio-zeta-olive-be5w7e5bhg.vercel.app/)
