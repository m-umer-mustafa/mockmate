// The built-in question bank. Every question carries the key points a strong
// answer should cover; answers are scored by how many of them they reach.

export const ROLES = {
  frontend: { label: "Frontend Engineer", blurb: "React, browser fundamentals, performance and accessibility" },
  mern: { label: "MERN Full-Stack", blurb: "MongoDB, Express, React and Node end to end" },
  backend: { label: "Backend (Node.js)", blurb: "APIs, data modelling, scaling and reliability" },
  ml: { label: "ML Engineer", blurb: "Modelling, evaluation, deployment and LLMs" },
};

export const QUESTIONS = [
  // ---------- frontend ----------
  {
    id: "fe-virtual-dom", role: "frontend", type: "technical", skills: ["react"],
    text: "How does React decide what to re-render, and how would you stop a component from re-rendering unnecessarily?",
    keyPoints: [
      "A component re-renders when its state, props or context change, or its parent re-renders",
      "React diffs the new element tree against the previous one in a process called reconciliation",
      "React.memo skips re-rendering when props are shallowly equal",
      "useMemo and useCallback keep references stable between renders",
      "Profile first with React DevTools before optimising",
    ],
  },
  {
    id: "fe-event-loop", role: "frontend", type: "technical", skills: ["javascript"],
    text: "Explain the JavaScript event loop. In what order do a setTimeout callback and a resolved promise callback run?",
    keyPoints: [
      "JavaScript runs on a single thread with a call stack",
      "Async callbacks wait in task queues until the stack is empty",
      "Promise callbacks are microtasks and run before the next macrotask",
      "setTimeout callbacks are macrotasks, so the promise callback runs first",
    ],
  },
  {
    id: "fe-web-vitals", role: "frontend", type: "technical", skills: ["performance"],
    text: "A product page loads slowly on mobile. How would you find and fix the problem?",
    keyPoints: [
      "Measure first with Lighthouse or Core Web Vitals such as LCP, INP and CLS",
      "Reduce JavaScript bundle size with code splitting and lazy loading",
      "Optimise images with modern formats, correct sizes and lazy loading",
      "Use caching and a CDN for static assets",
      "Avoid layout shift by reserving space for images and content",
    ],
  },
  {
    id: "fe-a11y", role: "frontend", type: "technical", skills: ["accessibility"],
    text: "What do you check to make a web form accessible?",
    keyPoints: [
      "Every input has a visible label associated with it",
      "The form works fully with the keyboard and focus is visible",
      "Errors are announced clearly and not shown by colour alone",
      "Use semantic HTML elements before adding ARIA",
      "Test with a screen reader and check colour contrast",
    ],
  },
  {
    id: "fe-state", role: "frontend", type: "technical", skills: ["react", "state management"],
    text: "When would you keep state locally in a component, lift it up, use context, or reach for a library like Redux or Zustand?",
    keyPoints: [
      "Keep state local when only one component needs it",
      "Lift state to the closest common parent when siblings share it",
      "Context suits rarely changing global values like theme or the current user",
      "A store library helps with large, frequently updated shared state",
      "Server data is often better handled by a cache like React Query",
    ],
  },
  // ---------- mern ----------
  {
    id: "mern-auth", role: "mern", type: "technical", skills: ["authentication", "jwt", "node"],
    text: "Walk me through how you would implement login and protected routes in a MERN app.",
    keyPoints: [
      "Hash passwords with bcrypt or argon2, never store them in plain text",
      "Issue a JWT or session after successful login",
      "Store the token in an httpOnly secure cookie to reduce XSS risk",
      "Express middleware verifies the token before protected routes",
      "Protect routes on the React side too, but the server is the real gatekeeper",
      "Use short-lived access tokens with refresh tokens or expiry",
    ],
  },
  {
    id: "mern-schema", role: "mern", type: "technical", skills: ["mongodb", "data modeling"],
    text: "How do you decide between embedding documents and referencing them in MongoDB?",
    keyPoints: [
      "Embed data that is read together and owned by the parent",
      "Reference data that is shared, large or grows without bound",
      "MongoDB documents have a 16 MB size limit",
      "Referencing needs populate or $lookup, which costs extra queries",
      "Design the schema around the application's query patterns",
    ],
  },
  {
    id: "mern-indexes", role: "mern", type: "technical", skills: ["mongodb", "performance"],
    text: "An API endpoint that lists orders has become slow as the collection grew. How do you investigate and fix it?",
    keyPoints: [
      "Use explain() to check whether the query does a collection scan",
      "Add an index that matches the filter and sort fields, such as a compound index",
      "Paginate results instead of returning everything",
      "Return only the fields the client needs with a projection",
      "Cache hot results or precompute aggregates if needed",
    ],
  },
  {
    id: "mern-errors", role: "mern", type: "technical", skills: ["express", "node"],
    text: "How do you handle errors and validation in an Express API?",
    keyPoints: [
      "Validate request bodies with a schema library such as Zod or Joi",
      "Return meaningful status codes like 400, 401, 404 and 500",
      "Use centralised error-handling middleware",
      "Catch errors from async route handlers",
      "Log errors on the server without leaking stack traces to clients",
    ],
  },
  {
    id: "mern-realtime", role: "mern", type: "technical", skills: ["websockets", "socket.io"],
    text: "How would you add real-time notifications to an existing MERN application?",
    keyPoints: [
      "Use WebSockets, for example with Socket.IO, for a persistent connection",
      "Authenticate the socket connection with the same token",
      "Use rooms to send events only to the right users",
      "Persist notifications in MongoDB so offline users see them later",
      "Scale across servers with a Redis adapter or pub/sub",
    ],
  },
  // ---------- backend ----------
  {
    id: "be-rest-design", role: "backend", type: "technical", skills: ["rest", "api design"],
    text: "Design a REST API for a library system with books, members and loans. What endpoints and status codes would you use?",
    keyPoints: [
      "Use nouns for resources like /books, /members and /loans",
      "Map HTTP methods to actions: GET, POST, PUT or PATCH, DELETE",
      "Return 201 on create, 404 for missing resources and 409 for conflicts like an already borrowed book",
      "Support pagination and filtering with query parameters",
      "Version the API, for example /v1",
    ],
  },
  {
    id: "be-scaling", role: "backend", type: "technical", skills: ["scalability", "caching"],
    text: "Your Node.js service is struggling under ten times the usual traffic. What do you do?",
    keyPoints: [
      "Find the bottleneck first with metrics, profiling and logs",
      "Scale horizontally with multiple instances behind a load balancer",
      "Add caching with Redis or HTTP caching for repeated reads",
      "Move slow work to a background queue",
      "Optimise database queries and add indexes or read replicas",
      "Add rate limiting to protect the service",
    ],
  },
  {
    id: "be-idempotency", role: "backend", type: "technical", skills: ["api design", "payments"],
    text: "A client retries a payment request after a timeout and the customer is charged twice. How do you prevent this?",
    keyPoints: [
      "Make the endpoint idempotent with an idempotency key from the client",
      "Store the key with the result and return the stored result on retries",
      "Use a unique constraint or transaction so two requests cannot both succeed",
      "Explain that timeouts do not mean the first request failed",
    ],
  },
  {
    id: "be-sql-nosql", role: "backend", type: "technical", skills: ["sql", "mongodb", "databases"],
    text: "When would you choose PostgreSQL over MongoDB, and the other way round?",
    keyPoints: [
      "Relational databases suit structured data with relationships and joins",
      "PostgreSQL gives strong transactions and constraints",
      "MongoDB suits flexible or evolving schemas and document-shaped data",
      "Base the choice on access patterns and consistency needs, not hype",
    ],
  },
  // ---------- ml ----------
  {
    id: "ml-overfit", role: "ml", type: "technical", skills: ["machine learning"],
    text: "Your model has 99% training accuracy but 70% on validation. What is happening and what would you try?",
    keyPoints: [
      "This is overfitting: the model memorises training data",
      "Get more data or use data augmentation",
      "Add regularisation such as L1, L2 or dropout",
      "Reduce model complexity or use early stopping",
      "Use cross-validation to get a reliable estimate",
    ],
  },
  {
    id: "ml-metrics", role: "ml", type: "technical", skills: ["evaluation"],
    text: "You are building a fraud detector where only 1% of transactions are fraud. How do you evaluate it?",
    keyPoints: [
      "Accuracy is misleading on imbalanced data",
      "Use precision, recall and F1 score",
      "Look at the precision-recall curve or PR-AUC",
      "Choose the decision threshold based on the business cost of errors",
      "Handle imbalance with class weights or resampling",
    ],
  },
  {
    id: "ml-rag", role: "ml", type: "technical", skills: ["llm", "rag", "embeddings"],
    text: "How would you build a chatbot that answers questions from a company's internal documents?",
    keyPoints: [
      "Use retrieval-augmented generation rather than fine-tuning for changing knowledge",
      "Split documents into chunks and embed them into vectors",
      "Store the vectors in a vector database or index",
      "Retrieve the most relevant chunks for each question and pass them to the LLM",
      "Ask the model to cite sources and say when it does not know",
      "Evaluate answer quality and retrieval accuracy",
    ],
  },
  {
    id: "ml-deploy", role: "ml", type: "technical", skills: ["mlops", "deployment"],
    text: "How do you take a trained model to production and keep it healthy?",
    keyPoints: [
      "Serve the model behind an API, for example with FastAPI or a model server",
      "Package it reproducibly with Docker and version the model",
      "Monitor latency, errors and prediction distributions",
      "Watch for data drift and retrain when performance drops",
      "Roll out gradually with A/B tests or shadow deployments",
    ],
  },
  // ---------- behavioural (all roles) ----------
  {
    id: "bh-hard-bug", role: "any", type: "behavioral", skills: ["problem solving"],
    text: "Tell me about the hardest bug you have tracked down. How did you find it?",
    keyPoints: [
      "Describes the context and why the bug mattered",
      "Explains a systematic way of narrowing it down, like reproducing and isolating",
      "Names the root cause, not just the symptom",
      "Shares the result and what changed afterwards to prevent it",
    ],
  },
  {
    id: "bh-conflict", role: "any", type: "behavioral", skills: ["teamwork"],
    text: "Describe a time you disagreed with a teammate about a technical decision.",
    keyPoints: [
      "Sets up the situation and both points of view",
      "Shows respectful communication and listening",
      "Uses data or a quick experiment to decide",
      "Explains the outcome and what was learned",
    ],
  },
  {
    id: "bh-deadline", role: "any", type: "behavioral", skills: ["ownership"],
    text: "Tell me about a project where you had to deliver under a tight deadline.",
    keyPoints: [
      "Explains the goal and the time constraint",
      "Describes how work was prioritised or scope was cut",
      "Shows clear communication with the team or stakeholders",
      "Gives a concrete result, ideally with numbers",
    ],
  },
  {
    id: "bh-learn", role: "any", type: "behavioral", skills: ["learning"],
    text: "Tell me about a time you had to learn a new technology quickly to finish something.",
    keyPoints: [
      "Names the technology and why it was needed",
      "Describes a deliberate learning approach such as docs, small prototypes or asking experts",
      "Shows how it was applied to the real task",
      "Shares the result and how they would approach it next time",
    ],
  },
  {
    id: "bh-proud", role: "any", type: "behavioral", skills: ["impact"],
    text: "What project are you most proud of, and what was your specific contribution?",
    keyPoints: [
      "Explains what the project was and who it was for",
      "Separates their own contribution from the team's",
      "Mentions a technical challenge and how it was solved",
      "Describes the impact or result",
    ],
  },
  {
    id: "bh-feedback", role: "any", type: "behavioral", skills: ["growth"],
    text: "Tell me about a time you received critical feedback. What did you do with it?",
    keyPoints: [
      "Describes the feedback honestly without being defensive",
      "Explains the specific changes made in response",
      "Shows the outcome of those changes",
    ],
  },
];

/** Skill words to look for in a pasted job description. */
export const SKILL_LEXICON = [
  "react", "next.js", "typescript", "javascript", "node", "express", "mongodb", "postgresql", "sql", "redis",
  "graphql", "rest", "docker", "kubernetes", "aws", "gcp", "azure", "ci/cd", "jest", "testing", "tailwind",
  "redux", "websockets", "socket.io", "microservices", "python", "pytorch", "tensorflow", "scikit-learn",
  "llm", "rag", "langchain", "embeddings", "nlp", "computer vision", "mlops", "fastapi", "pandas",
  "accessibility", "performance", "security", "authentication", "jwt", "oauth", "system design", "git", "agile",
];
