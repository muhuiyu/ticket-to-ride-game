import path from "node:path";
import { fileURLToPath } from "node:url";
import express, { type Express } from "express";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientDistDir = path.resolve(__dirname, "../../client/dist");

export function createApp(): Express {
  const app = express();

  app.get("/health", (_req, res) => res.json({ ok: true }));

  app.use(express.static(clientDistDir));
  app.get("*", (_req, res) => {
    res.sendFile(path.join(clientDistDir, "index.html"), (err) => {
      if (err) res.status(404).send("Client build not found — run `bun run dev` for local development.");
    });
  });

  return app;
}
