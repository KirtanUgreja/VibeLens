/**
 * Graph Builder
 * Orchestrates all analyzer modules to produce a complete ProjectGraph.
 * This is the core "brain" of VibeLens.
 */

import dagre from "dagre";
import { existsSync } from "fs";
import type {
  ProjectGraph,
  GraphNode,
  GraphEdge,
  NodeType,
  NodeData,
  EdgeType,
  AnalyzerConfig,
} from "../types/index.js";
import { walkFiles } from "./fileWalker.js";
import { parseFile } from "./astParser.js";
import { detectFramework } from "./frameworkDetector.js";
import { isReactComponentFile } from "./componentDetector.js";
import { detectRoutes, classifyNodeType } from "./routeDetector.js";

const NODE_WIDTH = 220;
const NODE_HEIGHT = 80;

/**
 * Build a full ProjectGraph from a project directory.
 * This is the main entry point called by the CLI.
 */
export async function buildGraph(config: AnalyzerConfig): Promise<ProjectGraph> {
  const startTime = Date.now();
  const { rootDirectory, ignorePatterns, debug } = config;

  // ── Step 1: Detect framework ─────────────────────────────────────────────
  const frameworkResult = detectFramework(rootDirectory);
  if (debug) {
    console.log(`[GraphBuilder] Framework: ${frameworkResult.primary} (${frameworkResult.all.join(", ")})`);
  }

  // ── Step 2: Walk files ───────────────────────────────────────────────────
  const files = await walkFiles(rootDirectory, ignorePatterns, debug);
  if (debug) console.log(`[GraphBuilder] Files found: ${files.length}`);

  // Build a lookup set of all absolute paths (for edge validation)
  const absolutePathSet = new Set(files.map((f) => f.absolutePath));

  // ── Step 3: Parse each file ──────────────────────────────────────────────
  const nodes: GraphNode[] = [];
  const edgeMap = new Map<string, GraphEdge>(); // deduplicated edges

  let processed = 0;
  for (const file of files) {
    processed++;
    if (debug && processed % 20 === 0) {
      console.log(`[GraphBuilder] Parsing ${processed}/${files.length}...`);
    }

    const parsed = await parseFile(file.absolutePath, file.relativePath, debug);

    // Classify node type
    const hasComponents = isReactComponentFile(parsed.ast as never, debug);
    const routes = detectRoutes(parsed.ast as never, file.relativePath, debug);
    const hasRoutes = routes.length > 0;
    const nodeType: NodeType = classifyNodeType(file.relativePath, hasRoutes, hasComponents);

    // Build node data
    const data: NodeData = {
      label: file.relativePath.split("/").pop() ?? file.relativePath,
      filePath: file.relativePath,
      absolutePath: file.absolutePath,
      exports: parsed.exports,
      imports: parsed.imports,
      functions: parsed.functions,
      linesOfCode: parsed.linesOfCode,
      fileSize: file.sizeBytes,
      parseError: parsed.parseError,
      framework: frameworkResult.primary,
    };

    nodes.push({
      id: file.relativePath,
      type: nodeType,
      data,
      position: { x: 0, y: 0 }, // will be set by dagre
    });

    // Build edges from imports
    for (const imp of parsed.imports) {
      if (imp.isExternal || !imp.resolvedPath) continue;
      if (imp.isTypeOnly) continue; // TS type imports don't create runtime edges

      // Resolve to a node ID (relative path)
      const targetAbsolute = resolveToExistingFile(imp.resolvedPath, absolutePathSet);
      if (!targetAbsolute) {
        if (debug) console.log(`[GraphBuilder] Could not resolve file for import "${imp.resolvedPath}" from "${file.relativePath}"`);
        continue;
      }

      const targetRelative = targetAbsolute.replace(rootDirectory + "/", "");
      if (targetRelative === file.relativePath) continue; // skip self-imports

      const edgeId = `${file.relativePath}→${targetRelative}`;
      if (!edgeMap.has(edgeId)) {
        edgeMap.set(edgeId, {
          id: edgeId,
          source: file.relativePath,
          target: targetRelative,
          type: "import" as EdgeType,
          data: {
            importedNames: imp.specifiers,
            isTypeOnly: imp.isTypeOnly,
          },
        });
      }
    }
  }

  const edges = Array.from(edgeMap.values());

  // ── Step 4: Detect circular dependencies ─────────────────────────────────
  markCircularDependencies(nodes, edges);

  // ── Step 5: Auto-layout with dagre ────────────────────────────────────────
  assignPositions(nodes, edges);

  // ── Step 6: Build metadata ───────────────────────────────────────────────
  const analysisTimeMs = Date.now() - startTime;

  const graph: ProjectGraph = {
    metadata: {
      projectName: frameworkResult.projectName,
      framework: frameworkResult.primary,
      detectedFrameworks: frameworkResult.all,
      analyzedAt: new Date().toISOString(),
      totalFiles: files.length,
      totalNodes: nodes.length,
      totalEdges: edges.length,
      analysisTimeMs,
      rootDirectory,
    },
    nodes,
    edges,
  };

  if (debug) {
    console.log(
      `[GraphBuilder] Done in ${analysisTimeMs}ms — ` +
      `${nodes.length} nodes, ${edges.length} edges`
    );
  }

  return graph;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

/**
 * Given a resolved path (possibly without extension), find the actual file.
 */
function resolveToExistingFile(
  resolvedPath: string,
  absolutePathSet: Set<string>
): string | null {
  const extensions = [".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs"];

  if (absolutePathSet.has(resolvedPath)) return resolvedPath;

  // 1. Alias handling (suffix matching for @/ and ~/)
  if (resolvedPath.startsWith("@/") || resolvedPath.startsWith("~/")) {
    const suffix = resolvedPath.substring(2); // e.g., "components/Button"
    for (const abs of absolutePathSet) {
      for (const ext of extensions) {
        if (abs.endsWith("/" + suffix + ext) || abs.endsWith("/" + suffix + "/index" + ext)) {
          return abs;
        }
      }
    }
    return null; // Don't fall through for aliases
  }

  // Strip extension if it ends with one of the known ones, so we can retry others cleanly
  let base = resolvedPath;
  for (const ext of extensions) {
    if (base.endsWith(ext)) {
      base = base.substring(0, base.length - ext.length);
      break;
    }
  }

  // Also strip trailing index if it has one (so we can test /index.ts, etc.)
  if (base.endsWith("/index")) {
    base = base.substring(0, base.length - 6);
  }

  // 1. Try appending extensions directly
  for (const ext of extensions) {
    if (absolutePathSet.has(base + ext)) return base + ext;
  }

  // 2. Try as a directory with index file
  for (const ext of extensions) {
    const indexPath = base + "/index" + ext;
    if (absolutePathSet.has(indexPath)) return indexPath;
  }

  // 3. Just return null if really not found (external or unresolvable)
  return null;
}

/**
 * Detect circular dependencies using DFS and mark those edges.
 */
function markCircularDependencies(nodes: GraphNode[], edges: GraphEdge[]): void {
  const adjacency = new Map<string, string[]>();
  for (const node of nodes) adjacency.set(node.id, []);
  for (const edge of edges) {
    adjacency.get(edge.source)?.push(edge.target);
  }

  const visited = new Set<string>();
  const path: string[] = [];
  const circularPairs = new Set<string>();

  function dfs(nodeId: string): void {
    visited.add(nodeId);
    path.push(nodeId);
    const inStack = new Set(path);

    for (const neighbor of adjacency.get(nodeId) ?? []) {
      if (!visited.has(neighbor)) {
        dfs(neighbor);
      } else if (inStack.has(neighbor)) {
        const cycleStartIndex = path.indexOf(neighbor);
        for (let i = cycleStartIndex; i < path.length; i++) {
          const from = path[i];
          const to = path[i + 1] || neighbor;
          circularPairs.add(`${from}→${to}`);
        }
      }
    }

    path.pop();
  }

  for (const node of nodes) {
    if (!visited.has(node.id)) dfs(node.id);
  }

  // Mark circular edges
  for (const edge of edges) {
    if (circularPairs.has(`${edge.source}→${edge.target}`)) {
      edge.type = "circular";
    }
  }
}

/**
 * Use dagre to auto-assign x,y positions to all nodes.
 * Layout: left-to-right hierarchy.
 */
function assignPositions(nodes: GraphNode[], edges: GraphEdge[]): void {
  const g = new dagre.graphlib.Graph();
  g.setDefaultEdgeLabel(() => ({}));
  g.setGraph({
    rankdir: "LR",    // left to right
    ranksep: 120,     // space between ranks
    nodesep: 80,      // space between nodes in the same rank
    align: "UL",
  });

  for (const node of nodes) {
    g.setNode(node.id, { width: NODE_WIDTH, height: NODE_HEIGHT });
  }
  for (const edge of edges) {
    g.setEdge(edge.source, edge.target);
  }

  dagre.layout(g);

  for (const node of nodes) {
    const dagreNode = g.node(node.id);
    if (dagreNode) {
      node.position = {
        x: dagreNode.x - NODE_WIDTH / 2,
        y: dagreNode.y - NODE_HEIGHT / 2,
      };
    }
  }
}
