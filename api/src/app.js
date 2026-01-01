import express from "express";
import cors from "cors";
import { pool } from "./db.js";
import { buildHealth, NONCE_PATTERN } from "./health.js";

export function createApp() {
  const app = express();
  app.use(express.json());
  app.use(cors({ origin: process.env.WEB_ORIGIN || false }));

  app.get("/health", async (req, res) => {
    const nonce = req.query.nonce;
    if (nonce !== undefined && (typeof nonce !== "string" || !NONCE_PATTERN.test(nonce))) {
      return res.status(400).json({ error: "invalid nonce" });
    }
    const { ok, body } = await buildHealth(nonce);
    res.status(ok ? 200 : 503).json(body);
  });

  app.get("/notes", async (_req, res) => {
    try {
      const result = await pool.query("SELECT id, title, body, created_at FROM notes ORDER BY id DESC LIMIT 100");
      res.json(result.rows);
    } catch (error) {
      console.error("listing notes failed", error);
      res.status(503).json({ error: "database unavailable" });
    }
  });

  app.post("/notes", async (req, res) => {
    const title = typeof req.body?.title === "string" ? req.body.title.trim() : "";
    const body = typeof req.body?.body === "string" ? req.body.body : "";
    if (!title || title.length > 200) {
      return res.status(400).json({ error: "title is required (1-200 chars)" });
    }
    try {
      const result = await pool.query(
        "INSERT INTO notes (title, body) VALUES ($1, $2) RETURNING id, title, body, created_at",
        [title, body],
      );
      res.status(201).json(result.rows[0]);
    } catch (error) {
      console.error("saving a note failed", error);
      res.status(503).json({ error: "database unavailable" });
    }
  });

  return app;
}
