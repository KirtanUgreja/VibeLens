import { buildGraph } from "../src/analyzer/graphBuilder.js";
import { resolve } from "path";

async function debug(fixture: string) {
  const dir = resolve(process.cwd(), `test/fixtures/${fixture}`);
  const graph = await buildGraph({ rootDirectory: dir, ignorePatterns: [], port: 4242, debug: true });
  console.log(`\n=== ${fixture} ===`);
  for (const node of graph.nodes) {
     console.log(`Node: ${node.id}`);
     console.log(`  Imports:`, node.data.imports.map(i => ({ source: i.source, resolved: i.resolvedPath })));
  }
}
debug("simple-node");
debug("circular-deps");
