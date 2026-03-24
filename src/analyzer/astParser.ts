/**
 * AST Parser
 * Parses JS/TS/JSX/TSX files using @babel/parser with graceful degradation.
 */

import { readFileSync } from "fs";
import { parse, type ParseResult } from "@babel/parser";
import type { File } from "@babel/types";
import type { ParsedFile } from "../types/index.js";
import { extractImports } from "./importAnalyzer.js";
import { extractExports } from "./importAnalyzer.js";
import { extractFunctions } from "./functionExtractor.js";

/**
 * Parse a single source file into a ParsedFile structure.
 * Never throws — returns a ParsedFile with parseError set on failure.
 */
export async function parseFile(
  absolutePath: string,
  relativePath: string,
  debug = false
): Promise<ParsedFile> {
  const start = Date.now();

  let content: string;
  try {
    content = readFileSync(absolutePath, "utf-8");
  } catch (err) {
    return makeErrorFile(absolutePath, relativePath, `Could not read file: ${err}`, 0);
  }

  const ext = absolutePath.split(".").pop()?.toLowerCase() ?? "";
  const isTS = ext === "ts" || ext === "tsx";

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const plugins: any[] = [
    "decorators-legacy",
    "classProperties",
    "classStaticBlock",
    "optionalChaining",
    "nullishCoalescingOperator",
    "dynamicImport",
    "importAssertions",
    "exportDefaultFrom",
  ];

  if (isTS) plugins.push("typescript");
  // jsx is always enabled for JSX/TSX; also enable for JS/TS as many projects use it
  plugins.push("jsx");

  let ast: ParseResult<File>;
  try {
    ast = parse(content, {
      sourceType: "module",
      allowImportExportEverywhere: true,
      allowReturnOutsideFunction: true,
      strictMode: false,
      errorRecovery: true,    // continue parsing even on minor errors
      plugins,
    });
  } catch (err) {
    if (debug) console.log(`[ASTParser] Parse error in ${relativePath}: ${err}`);
    return makeErrorFile(absolutePath, relativePath, `Parse failed: ${err}`, Date.now() - start);
  }

  // Extract data from the AST
  const imports = extractImports(ast, absolutePath, relativePath, debug);
  const exports = extractExports(ast, debug);
  const functions = extractFunctions(ast, debug);

  const linesOfCode = content.split("\n").length;
  const parseTimeMs = Date.now() - start;

  if (debug) {
    console.log(
      `[ASTParser] ${relativePath}: ${linesOfCode} lines, ${imports.length} imports, ` +
      `${exports.length} exports, ${functions.length} functions (${parseTimeMs}ms)`
    );
  }

  return {
    filePath: relativePath,
    ast,
    imports,
    exports,
    functions,
    linesOfCode,
    parseTimeMs,
  };
}

function makeErrorFile(
  _absolutePath: string,
  relativePath: string,
  error: string,
  parseTimeMs: number
): ParsedFile {
  return {
    filePath: relativePath,
    ast: null,
    imports: [],
    exports: [],
    functions: [],
    linesOfCode: 0,
    parseError: error,
    parseTimeMs,
  };
}
