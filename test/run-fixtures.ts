import { buildGraph } from "../src/analyzer/graphBuilder.js";
import { resolve } from "path";
import chalk from "chalk";

const FIXTURES = [
  "simple-node",
  "react-app",
  "circular-deps",
  "broken-syntax"
];

const MOCK_CONFIG = {
  ignorePatterns: ["node_modules", "dist", ".git"],
  port: 4242
};

async function runTests() {
  console.log(chalk.bold.blue("🧪 Running VibeLens Integration Tests\n"));
  let passed = 0;
  let failed = 0;

  for (const fixture of FIXTURES) {
    const dir = resolve(process.cwd(), `test/fixtures/${fixture}`);
    console.log(chalk.cyan(`Testing fixture: ${fixture}...`));
    
    try {
      const graph = await buildGraph({ ...MOCK_CONFIG, rootDirectory: dir });
      
      const { nodes, edges, metadata } = graph;
      let ok = true;
      const logFile = (msg: string) => {
         console.log(chalk.red(`  ✖ ${msg}`));
         ok = false;
      };

      if (fixture === "simple-node") {
        if (nodes.length !== 3) logFile(`Expected 3 nodes, got ${nodes.length}`);
        if (edges.length !== 2) logFile(`Expected 2 edges, got ${edges.length}`);
        if (metadata.framework !== "node" && metadata.framework !== "unknown") logFile(`Expected framework node/unknown, got ${metadata.framework}`);
      }
      
      if (fixture === "react-app") {
        const components = nodes.filter(n => n.type === "component");
        if (components.length < 2) logFile(`Expected at least 2 components, got ${components.length}`);
        const apiRoutes = nodes.filter(n => n.type === "apiRoute");
        if (apiRoutes.length < 1) logFile(`Expected at least 1 API route, got ${apiRoutes.length}`);
      }

      if (fixture === "circular-deps") {
        const circularEdges = edges.filter(e => e.type === "circular");
        if (circularEdges.length !== 2) logFile(`Expected 2 circular edges, got ${circularEdges.length}`);
      }

      if (fixture === "broken-syntax") {
        if (nodes.length !== 1) logFile(`Expected 1 node, got ${nodes.length}`);
        if (!nodes[0].data.parseError) logFile(`Expected parseError to be true`);
        if (nodes[0].data.exports.length !== 0) logFile(`Expected 0 exports (fallback), got ${nodes[0].data.exports.length}`);
      }

      if (ok) {
        console.log(chalk.green(`  ✔ Passed (${nodes.length} nodes, ${edges.length} edges)`));
        passed++;
      } else {
        failed++;
      }

    } catch (err: any) {
      console.log(chalk.red(`  ✖ FATAL ERROR: ${err.message}`));
      failed++;
    }
    console.log("");
  }

  console.log(chalk.bold("---"));
  if (failed === 0) {
    console.log(chalk.green(`✨ All ${passed} tests passed!`));
    process.exit(0);
  } else {
    console.log(chalk.red(`💥 ${failed} tests failed.`));
    process.exit(1);
  }
}

runTests();
