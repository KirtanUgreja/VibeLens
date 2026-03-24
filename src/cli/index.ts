#!/usr/bin/env node

/**
 * VibeLens CLI Entry Point — Full Implementation
 * Analyzes a project directory and starts the local server + opens the graph UI.
 */

import { Command } from "commander";
import chalk from "chalk";
import ora from "ora";
import { resolve as resolvePath } from "path";
import type { AnalyzerConfig } from "../types/index.js";
import { buildGraph } from "../analyzer/graphBuilder.js";
import { startServer } from "../server/server.js";

const BANNER = `
${chalk.cyan.bold("  ╦  ╦ ╦╔╗ ╔═╗╦  ╔═╗╔╗╔╔═╗")}
${chalk.cyan.bold("  ╚╗╔╝ ║╠╩╗║╣ ║  ║╣ ║║║╚═╗")}
${chalk.cyan.bold("   ╚╝  ╩╚═╝╚═╝╩═╝╚═╝╝╚╝╚═╝")}
  ${chalk.dim("The X-Ray Vision for Vibe-Coded Projects")}
`;

const program = new Command();

program
  .name("vibelens")
  .description("🔍 VibeLens — The X-Ray Vision for Vibe-Coded Projects")
  .version("0.1.0", "-V, --version", "Print version number")
  .argument("[directory]", "Project directory to analyze", ".")
  .option("-p, --port <number>", "Server port", "4242")
  .option(
    "-i, --ignore <patterns>",
    "Comma-separated ignore patterns",
    "node_modules,dist,.next,.git"
  )
  .option("-k, --key <api-key>", "OpenRouter API key (BYOK)")
  .option("--model <id>", "OpenRouter Model ID", "google/gemini-2.5-pro")
  .option("--no-open", "Skip auto-opening browser")
  .option("--debug", "Enable verbose debug logging", false)
  .action(async (directory: string, options: Record<string, unknown>) => {
    console.log(BANNER);

    const config: AnalyzerConfig = {
      rootDirectory: resolvePath(directory),
      ignorePatterns: (options.ignore as string).split(",").map((s: string) => s.trim()),
      port: parseInt(options.port as string, 10),
      apiKey: options.key as string | undefined,
      modelId: (options.model as string) ?? "google/gemini-2.5-pro",
      debug: options.debug as boolean,
      noOpen: !(options.open as boolean),
    };

    // ── Analysis ─────────────────────────────────────────────────────────
    const analysisSpinner = ora({
      text: `Analyzing ${chalk.bold(config.rootDirectory)}...`,
      color: "cyan",
    }).start();

    let graph;
    try {
      graph = await buildGraph(config);
      analysisSpinner.succeed(
        chalk.green(
          `Found ${chalk.bold(graph.metadata.totalFiles)} files, ` +
          `${chalk.bold(graph.metadata.totalNodes)} nodes, ` +
          `${chalk.bold(graph.metadata.totalEdges)} edges ` +
          chalk.dim(`(${graph.metadata.analysisTimeMs}ms)`)
        )
      );
    } catch (err) {
      analysisSpinner.fail(chalk.red("Analysis failed!"));
      if (config.debug) {
        console.error(err);
      } else {
        console.error(chalk.red(`Error: ${err}`));
        console.error(chalk.dim("Run with --debug for full stack trace"));
      }
      process.exit(1);
    }

    // Show framework
    console.log(
      chalk.dim("  Framework: ") +
      chalk.cyan(graph.metadata.framework) +
      chalk.dim(` — Project: ${graph.metadata.projectName}`)
    );

    // ── Start Server ──────────────────────────────────────────────────────
    const serverSpinner = ora({
      text: "Starting local server...",
      color: "blue",
    }).start();

    try {
      await startServer(graph, config);
      serverSpinner.succeed(
        chalk.green("Server ready at ") +
        chalk.bold.underline(`http://localhost:${config.port}`)
      );
    } catch (err) {
      serverSpinner.fail(chalk.red(`Server failed to start: ${err}`));
      process.exit(1);
    }

    // ── Success message ───────────────────────────────────────────────────
    console.log("");
    console.log(
      chalk.bold("  🚀 VibeLens is running!") +
      (config.noOpen ? "" : chalk.dim(" (browser opening...)"))
    );
    console.log(
      chalk.dim("  Press Ctrl+C to stop")
    );
    if (config.apiKey) {
      console.log(chalk.dim("  ✨ AI summaries enabled (BYOK)"));
    } else {
      console.log(
        chalk.dim("  💡 Add --key <api-key> to enable AI explanations")
      );
    }
    console.log("");

    // ── Graceful shutdown ─────────────────────────────────────────────────
    process.on("SIGINT", () => {
      console.log("\n" + chalk.dim("  Shutting down VibeLens..."));
      process.exit(0);
    });
  });

program.parse();
