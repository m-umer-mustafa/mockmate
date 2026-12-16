import "dotenv/config";
import path from "node:path";
import fs from "node:fs";
import express from "express";
import cors from "cors";
import { connectDb } from "./db.js";
import api from "./routes/api.js";
import { warmUp } from "./ai/embeddings.js";

const PORT = Number(process.env.PORT || 4000);

await connectDb();
await warmUp();

const app = express();
app.use(cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:5173" }));
app.use(express.json({ limit: "200kb" }));
app.use("/api", api);

const dist = path.resolve("../client/dist");
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get(/^\/(?!api).*/, (_req, res) => res.sendFile(path.join(dist, "index.html")));
}

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: "Something went wrong." });
});

app.listen(PORT, () => console.log(`[server] listening on http://localhost:${PORT}`));
