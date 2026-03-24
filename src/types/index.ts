/**
 * VibeLens — Core TypeScript interfaces
 * Data contracts shared between CLI analyzer, Express server, and React UI
 */

// ─── Core Graph Data Structure ─────────────────────────────────────────────

/**
 * The root data structure representing an analyzed project.
 * Held in memory, served to the browser via the Express API.
 */
export interface ProjectGraph {
  metadata: ProjectMetadata;
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export interface ProjectMetadata {
  projectName: string;
  framework: FrameworkType;
  detectedFrameworks: FrameworkType[];
  analyzedAt: string;         // ISO date string
  totalFiles: number;
  totalNodes: number;
  totalEdges: number;
  analysisTimeMs: number;     // how long the analysis took
  rootDirectory: string;      // absolute path to analyzed directory
}

export type FrameworkType =
  | "nextjs"
  | "react"
  | "express"
  | "nestjs"
  | "node"
  | "unknown";

// ─── Graph Nodes ────────────────────────────────────────────────────────────

export type NodeType =
  | "file"
  | "component"
  | "apiRoute"
  | "util"
  | "page"
  | "hook";

export interface GraphNode {
  id: string;                     // relative file path as unique ID
  type: NodeType;
  data: NodeData;
  position: { x: number; y: number };  // auto-layout via dagre
}

export interface NodeData {
  label: string;                  // filename (e.g., "UserProfile.tsx")
  filePath: string;               // relative path (e.g., "src/components/UserProfile.tsx")
  absolutePath: string;           // absolute path for file reading
  exports: ExportInfo[];          // exported symbols
  imports: ImportInfo[];          // import statements
  functions: FunctionInfo[];      // all functions found
  linesOfCode: number;
  fileSize: number;               // bytes
  parseError?: string;            // set if AST parsing failed
  aiSummary?: string;             // populated if BYOK AI used
  framework?: FrameworkType;      // framework-specific classification
}

// ─── Imports & Exports ──────────────────────────────────────────────────────

export interface ImportInfo {
  source: string;                 // the import path as written (e.g., "./utils")
  resolvedPath?: string;          // resolved absolute path (for local imports)
  specifiers: string[];           // imported names (e.g., ["useState", "useEffect"])
  isDefault: boolean;             // import X from './y'
  isNamespace: boolean;           // import * as X from './y'
  isDynamic: boolean;             // await import('./y')
  isTypeOnly: boolean;            // import type { X } from './y'
  isExternal: boolean;            // from node_modules (not a local file)
}

export interface ExportInfo {
  name: string;                   // exported name
  type: "function" | "class" | "const" | "let" | "var" | "default" | "type" | "interface" | "enum" | "re-export";
  isDefault: boolean;
}

// ─── Functions ──────────────────────────────────────────────────────────────

export interface FunctionInfo {
  name: string;                   // function name (or "<anonymous>")
  params: ParamInfo[];
  returnType?: string;            // TypeScript return type if present
  isAsync: boolean;
  isExported: boolean;
  isGenerator: boolean;
  lineStart: number;
  lineEnd: number;
  jsdoc?: string;                 // extracted JSDoc comment
}

export interface ParamInfo {
  name: string;
  type?: string;                  // TypeScript type annotation
  isOptional: boolean;
  defaultValue?: string;
}

// ─── Graph Edges ────────────────────────────────────────────────────────────

export type EdgeType =
  | "import"
  | "apiCall"
  | "componentUsage"
  | "circular";                   // flagged circular dependency

export interface GraphEdge {
  id: string;                     // unique edge ID
  source: string;                 // importing file id (node id)
  target: string;                 // imported file id (node id)
  type: EdgeType;
  data?: {
    importedNames: string[];       // what symbols are imported
    isTypeOnly: boolean;           // TypeScript type-only import
  };
}

// ─── React Component Specific ───────────────────────────────────────────────

export interface ComponentInfo {
  name: string;
  props: PropInfo[];
  hooks: string[];                // hook names used (e.g., ["useState", "useEffect"])
  childComponents: string[];      // component tags rendered in JSX
  isClassComponent: boolean;
}

export interface PropInfo {
  name: string;
  type?: string;
  isRequired: boolean;
  defaultValue?: string;
}

// ─── API Route Specific ─────────────────────────────────────────────────────

export interface RouteInfo {
  method: HttpMethod;
  path: string;                   // e.g., "/api/users/:id"
  handlerName?: string;
  middlewares: string[];
}

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE" | "ALL";

// ─── Analyzer Configuration ─────────────────────────────────────────────────

export interface AnalyzerConfig {
  rootDirectory: string;          // directory to analyze
  ignorePatterns: string[];       // glob patterns to ignore
  port: number;                   // Express server port
  apiKey?: string;                // BYOK API key
  modelId?: string;               // OpenRouter model limit
  debug: boolean;                 // verbose logging
  noOpen: boolean;                // skip browser auto-open
}

// ─── File Walker Types ──────────────────────────────────────────────────────

export interface FileEntry {
  absolutePath: string;
  relativePath: string;
  extension: string;              // .js, .ts, .jsx, .tsx
  sizeBytes: number;
}

// ─── Parsed File ────────────────────────────────────────────────────────────

export interface ParsedFile {
  filePath: string;
  ast: unknown;                   // babel AST (typed as unknown to avoid leaking babel types)
  imports: ImportInfo[];
  exports: ExportInfo[];
  functions: FunctionInfo[];
  linesOfCode: number;
  parseError?: string;
  parseTimeMs: number;
}

// ─── AI Summary Types ───────────────────────────────────────────────────────

export interface AiSummaryRequest {
  nodeId: string;
  apiKey: string;
  modelId: string;
}

export interface AiSummaryResponse {
  nodeId: string;
  summary: string;
  model: string;
  cached: boolean;
  generatedAt: string;
}

// ─── Server API Types ───────────────────────────────────────────────────────

export interface HealthResponse {
  status: "ok";
  uptime: number;
  version: string;
  analyzedProject: string;
  nodeCount: number;
  edgeCount: number;
}

export interface ErrorResponse {
  error: string;
  message: string;
  hint?: string;
}
