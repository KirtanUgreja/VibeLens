/**
 * Import / Export Analyzer
 * Extracts all imports and exports from a Babel-parsed AST.
 */

import { resolve, dirname } from "path";
import _traverse from "@babel/traverse";
import type { ParseResult } from "@babel/parser";
import type { File } from "@babel/types";
import type { ImportInfo, ExportInfo } from "../types/index.js";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const _t = (_traverse as any);
const traverse = (_t.default ?? _t) as (ast: any, visitors: any) => void;

// Extensions that can be resolved as local files
const RESOLVABLE_EXTENSIONS = [".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs"];

/**
 * Extract all import statements from the AST.
 */
export function extractImports(
  ast: ParseResult<File> | null,
  absoluteFilePath: string,
  _relativePath: string,
  _debug = false
): ImportInfo[] {
  if (!ast) return [];

  const imports: ImportInfo[] = [];
  const fileDir = dirname(absoluteFilePath);

  try {
    traverse(ast as never, {
      // import X from './y'
      // import { A, B } from './z'
      // import type { T } from './types'
      ImportDeclaration(path: any) {
        const node = path.node;
        const source = node.source.value;
        const isAlias = source.startsWith("@/") || source.startsWith("~/");
        const isExternal = !source.startsWith(".") && !source.startsWith("/") && !isAlias;
        const isTypeOnly =
          node.importKind === "type" ||
          (node.specifiers.length > 0 &&
            node.specifiers.every(
              (s: any) =>
                s.type === "ImportSpecifier" &&
                (s as import("@babel/types").ImportSpecifier).importKind === "type"
            ));

        const specifiers: string[] = [];
        let isDefault = false;
        let isNamespace = false;

        for (const spec of node.specifiers) {
          if (spec.type === "ImportDefaultSpecifier") {
            isDefault = true;
            specifiers.push(spec.local.name);
          } else if (spec.type === "ImportNamespaceSpecifier") {
            isNamespace = true;
            specifiers.push(`* as ${spec.local.name}`);
          } else if (spec.type === "ImportSpecifier") {
            const imported = spec.imported;
            specifiers.push(
              imported.type === "Identifier" ? imported.name : imported.value
            );
          }
        }

        const resolvedPath = isExternal
          ? undefined
          : isAlias
          ? source
          : resolveLocalImport(fileDir, source);

        imports.push({
          source,
          resolvedPath,
          specifiers,
          isDefault,
          isNamespace,
          isDynamic: false,
          isTypeOnly,
          isExternal,
        });
      },

      // const mod = await import('./dynamic')
      // import('./lazy')
      // const x = require('./y')
      CallExpression(path: any) {
        const node = path.node;
        
        // Handle dynamic import()
        if (node.callee.type === "Import") {
          const arg = node.arguments[0];
          if (!arg || arg.type !== "StringLiteral") return;

          const source = arg.value;
          const isAlias = source.startsWith("@/") || source.startsWith("~/");
          const isExternal = !source.startsWith(".") && !source.startsWith("/") && !isAlias;

          imports.push({
            source,
            resolvedPath: isExternal ? undefined : isAlias ? source : resolveLocalImport(fileDir, source),
            specifiers: [],
            isDefault: false,
            isNamespace: false,
            isDynamic: true,
            isTypeOnly: false,
            isExternal,
          });
          return;
        }

        // Handle require()
        if (node.callee.type === "Identifier" && node.callee.name === "require") {
          const arg = node.arguments[0];
          if (!arg || arg.type !== "StringLiteral") return;

          const source = arg.value;
          const isAlias = source.startsWith("@/") || source.startsWith("~/");
          const isExternal = !source.startsWith(".") && !source.startsWith("/") && !isAlias;

          // Avoid duplicates from import()
          const already = imports.some((i) => i.source === source && !i.isDynamic);
          if (already) return;

          imports.push({
            source,
            resolvedPath: isExternal ? undefined : isAlias ? source : resolveLocalImport(fileDir, source),
            specifiers: [],
            isDefault: true,
            isNamespace: false,
            isDynamic: false,
            isTypeOnly: false,
            isExternal,
          });
        }
      },
    });
  } catch (err) {
    if (_debug) console.error("[ImportAnalyzer] extractImports error:", err);
  }

  return imports;
}

/**
 * Extract all export statements from the AST.
 */
export function extractExports(
  ast: ParseResult<File> | null,
  _debug = false
): ExportInfo[] {
  if (!ast) return [];

  const exports: ExportInfo[] = [];

  try {
    traverse(ast as never, {
      ExportDefaultDeclaration() {
        exports.push({ name: "default", type: "default", isDefault: true });
      },

      ExportNamedDeclaration(path: any) {
        const node = path.node;

        // export function foo() {}
        // export class Foo {}
        // export const foo = ...
        if (node.declaration) {
          const decl = node.declaration;
          if (decl.type === "FunctionDeclaration" && decl.id) {
            exports.push({ name: decl.id.name, type: "function", isDefault: false });
          } else if (decl.type === "ClassDeclaration" && decl.id) {
            exports.push({ name: decl.id.name, type: "class", isDefault: false });
          } else if (decl.type === "VariableDeclaration") {
            const kind = decl.kind as "const" | "let" | "var";
            for (const d of decl.declarations) {
              if (d.id.type === "Identifier") {
                exports.push({ name: d.id.name, type: kind, isDefault: false });
              }
            }
          } else if (decl.type === "TSInterfaceDeclaration") {
            exports.push({ name: decl.id.name, type: "interface", isDefault: false });
          } else if (decl.type === "TSTypeAliasDeclaration") {
            exports.push({ name: decl.id.name, type: "type", isDefault: false });
          } else if (decl.type === "TSEnumDeclaration") {
            exports.push({ name: decl.id.name, type: "enum", isDefault: false });
          }
        }

        // export { foo, bar }
        for (const spec of node.specifiers) {
          if (spec.type === "ExportSpecifier") {
            const name =
              spec.exported.type === "Identifier"
                ? spec.exported.name
                : spec.exported.value;
            const type: ExportInfo["type"] = node.source
              ? "re-export"
              : "const";
            exports.push({ name, type, isDefault: false });
          }
        }
      },

      // export * from './y'
      ExportAllDeclaration() {
        exports.push({ name: "*", type: "re-export", isDefault: false });
      },
    });
  } catch (err) {
    if (_debug) console.error("[ImportAnalyzer] extractExports error:", err);
  }

  return exports;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function resolveLocalImport(fileDir: string, source: string): string | undefined {
  // Try the source as-is first, then with extensions, then as index file
  const candidates = [
    source,
    ...RESOLVABLE_EXTENSIONS.map((ext) => source + ext),
    ...RESOLVABLE_EXTENSIONS.map((ext) => source + "/index" + ext),
  ];

  for (const candidate of candidates) {
    try {
      const resolved = resolve(fileDir, candidate);
      // Return without checking existence — graph builder will validate
      if (RESOLVABLE_EXTENSIONS.some((ext) => resolved.endsWith(ext))) {
        return resolved;
      }
    } catch {
      // skip
    }
  }

  // Fallback: just resolve without extension, graph builder will find it
  return resolve(fileDir, source);
}
