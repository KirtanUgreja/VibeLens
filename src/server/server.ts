/**
 * Express Server
 * Serves the ProjectGraph via a REST API and serves the bundled React UI.
 * Full implementation in Phase 3. This stub allows Phase 2 to compile.
 */

import express from "express";
import cors from "cors";
import { readFileSync, existsSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import open from "open";
import type { ProjectGraph, AnalyzerConfig, AiSummaryRequest } from "../types/index.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

let _graphData: ProjectGraph | null = null;
const aiCache = new Map<string, string>();
const serverStartTime = Date.now();

// Path to the bundled React UI
const UI_DIST_PATH = join(__dirname, "../../ui/dist");

/**
 * Start the Express server with the project graph data.
 */
export async function startServer(
  graph: ProjectGraph,
  config: AnalyzerConfig
): Promise<void> {
  _graphData = graph;

  const app = express();
  app.use(cors());
  app.use(express.json({ limit: "10mb" }));

  // ── API Routes ───────────────────────────────────────────────────────────

  // Health check
  app.get("/api/health", (_req, res) => {
    res.json({
      status: "ok",
      uptime: Math.floor((Date.now() - serverStartTime) / 1000),
      version: "0.1.0",
      analyzedProject: _graphData?.metadata.projectName ?? "unknown",
      nodeCount: _graphData?.metadata.totalNodes ?? 0,
      edgeCount: _graphData?.metadata.totalEdges ?? 0,
    });
  });

  // Full project graph
  app.get("/api/graph", (_req, res) => {
    if (!_graphData) {
      return res.status(503).json({ error: "Graph not ready", message: "Analysis is still running" });
    }
    res.json(_graphData);
  });

  // Single node details — regex route to support slashes in node IDs (Express 5 compat)
  app.get(/^\/api\/node\/(.+)$/, (req, res) => {
    if (!_graphData) {
      return res.status(503).json({ error: "Graph not ready" });
    }
    const nodeId = decodeURIComponent((req.params as unknown as string[])[0]);
    const node = _graphData.nodes.find((n) => n.id === nodeId);
    if (!node) {
      return res.status(404).json({
        error: "Node not found",
        message: `No node with id: ${nodeId}`,
        hint: "Check that the file path is relative to the project root",
      });
    }
    res.json(node);
  });

  app.post("/api/ai-summary", async (req, res) => {
    const { nodeId, apiKey, modelId } = req.body as AiSummaryRequest;

    if (!nodeId || !apiKey || !modelId) {
      return res.status(400).json({
        error: "Missing fields",
        message: "nodeId, apiKey, and modelId are required",
      });
    }

    const node = _graphData?.nodes.find((n) => n.id === nodeId);
    if (!node) {
      return res.status(404).json({ error: "Node not found", message: nodeId });
    }

    // Check cache
    const cacheKey = `${nodeId}:${modelId}`;
    if (aiCache.has(cacheKey)) {
      return res.json({
        nodeId,
        summary: aiCache.get(cacheKey),
        model: modelId,
        cached: true,
        generatedAt: new Date().toISOString(),
      });
    }

    try {
      const summary = await fetchAiSummary(node.data.absolutePath, node.data.filePath, apiKey, modelId);
      aiCache.set(cacheKey, summary);
      res.json({
        nodeId,
        summary,
        model: modelId,
        cached: false,
        generatedAt: new Date().toISOString(),
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      if (message.includes("401") || message.includes("Unauthorized")) {
        return res.status(401).json({
          error: "Invalid API key",
          message: "Your API key was rejected by the AI provider.",
          hint: "Double-check your key and make sure it has credits.",
        });
      }
      if (message.includes("429") || message.includes("rate limit")) {
        return res.status(429).json({
          error: "Rate limited",
          message: "Too many requests to the AI provider.",
          hint: "Wait a few seconds and try again.",
        });
      }
      res.status(503).json({
        error: "AI request failed",
        message,
        hint: "Check your internet connection and API key.",
      });
    }
  });

  // ── Static React UI ──────────────────────────────────────────────────────
  if (existsSync(UI_DIST_PATH)) {
    app.use(express.static(UI_DIST_PATH));
    // SPA fallback — serve index.html for all non-API routes
    app.get(/^(?!\/api).*/, (_req, res) => {
      res.sendFile(join(UI_DIST_PATH, "index.html"));
    });
  } else {
    // Dev fallback
    app.get("/", (_req, res) => {
      res.send(`
        <html><body style="font-family:monospace;padding:2rem;background:#0d1117;color:#58a6ff">
        <h1>🔍 VibeLens API Running</h1>
        <p>React UI not built yet. Run <code>cd ui && npm run build</code></p>
        <p><a href="/api/graph" style="color:#3fb950">View raw graph JSON →</a></p>
        </body></html>
      `);
    });
  }

  // ── Start Listening with Auto-Incrementing Port ─────────────────────────
  await new Promise<void>((resolve, reject) => {
    let currentPort = config.port;
    const maxPort = currentPort + 10;

    const tryListen = () => {
      const server = app.listen(currentPort, () => {
        config.port = currentPort; // Update config so CLI logs correct port
        resolve();

        // Auto-open browser
        if (!config.noOpen) {
          open(`http://localhost:${currentPort}`).catch(() => {
            // Ignore — non-critical
          });
        }
      });

      server.on("error", (err: NodeJS.ErrnoException) => {
        if (err.code === "EADDRINUSE") {
          currentPort++;
          if (currentPort >= maxPort) {
            reject(
              new Error(
                `Ports ${config.port} to ${maxPort - 1} are all in use. Please specify a different port with --port.`
              )
            );
          } else {
            // Retry on the next port
            tryListen();
          }
        } else {
          reject(err);
        }
      });
    };

    tryListen();
  });
}

// ─── AI Summary Fetcher ───────────────────────────────────────────────────────

async function fetchAiSummary(
  absolutePath: string,
  relativePath: string,
  apiKey: string,
  modelId: string
): Promise<string> {
  let content: string;
  try {
    content = readFileSync(absolutePath, "utf-8");
    if (content.length > 50_000) {
      content = content.slice(0, 50_000) + "\n\n[... file truncated for AI summary ...]";
    }
  } catch {
    throw new Error(`Could not read file: ${relativePath}`);
  }

  const prompt = `You are a code explainer for students who use AI tools to build projects.
Explain this file in plain English using exactly 3 bullet points:
1. What does this file do? (1-2 sentences)
2. What are the key functions/components it exports?
3. How does it connect to the rest of the project?
Keep it under 150 words. Be specific and concrete.

File: ${relativePath}
Contents:
${content}`;

  const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "HTTP-Referer": "https://vibelens.dev",
      "X-Title": "VibeLens CLI",
    },
    body: JSON.stringify({
      model: modelId,
      max_tokens: 300,
      messages: [{ role: "user", content: prompt }],
    }),
  });

  if (!response.ok) {
    throw new Error(`OpenRouter API error: ${response.status} ${response.statusText}`);
  }

  const data = await response.json() as {
    choices: Array<{ message: { content: string } }>;
  };
  return data.choices?.[0]?.message?.content ?? "No summary generated.";
}
