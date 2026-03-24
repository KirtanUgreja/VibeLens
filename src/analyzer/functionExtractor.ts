/**
 * Function Extractor
 * Walks the Babel AST to extract all function definitions from a source file.
 */

import _traverse from "@babel/traverse";
import type { ParseResult } from "@babel/parser";
import type { File, Node } from "@babel/types";
import type { FunctionInfo, ParamInfo } from "../types/index.js";

// ESM/CJS interop for @babel/traverse
// eslint-disable-next-line @typescript-eslint/no-explicit-any
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const _t = (_traverse as any);
const traverse = (_t.default ?? _t) as (ast: any, visitors: any) => void;

/**
 * Extract all functions from the parsed AST.
 */
export function extractFunctions(
  ast: ParseResult<File> | null,
  _debug = false
): FunctionInfo[] {
  if (!ast) return [];

  const functions: FunctionInfo[] = [];
  const exportedNames = new Set<string>();

  // First pass: collect exported names
  try {
    traverse(ast as never, {
      ExportNamedDeclaration(path: any) {
        if (path.node.declaration) {
          const decl = path.node.declaration;
          if (decl.type === "FunctionDeclaration" && decl.id) {
            exportedNames.add(decl.id.name);
          }
          if (
            (decl.type === "VariableDeclaration") &&
            decl.declarations
          ) {
            for (const d of decl.declarations) {
              if (d.id.type === "Identifier") exportedNames.add(d.id.name);
            }
          }
        }
        if (path.node.specifiers) {
          for (const spec of path.node.specifiers) {
            if (spec.type === "ExportSpecifier" && spec.exported.type === "Identifier") {
              exportedNames.add(spec.exported.name);
            }
          }
        }
      },
      ExportDefaultDeclaration() {
        exportedNames.add("default");
      },
    });
  } catch {
    // ignore traversal errors
  }

  // Second pass: extract functions
  try {
    traverse(ast as never, {
      // function foo() {}
      FunctionDeclaration(path: any) {
        const node = path.node;
        const name = node.id?.name ?? "<anonymous>";
        functions.push({
          name,
          params: extractParams(node.params),
          returnType: getTypeAnnotation(node),
          isAsync: node.async,
          isExported: exportedNames.has(name),
          isGenerator: node.generator,
          lineStart: node.loc?.start.line ?? 0,
          lineEnd: node.loc?.end.line ?? 0,
          jsdoc: extractJsdoc(path.node.leadingComments),
        });
      },

      // const foo = () => {} or const foo = function() {}
      VariableDeclaration(path: any) {
        for (const declarator of path.node.declarations) {
          if (!declarator.init) continue;
          const init = declarator.init;
          const isFunc =
            init.type === "ArrowFunctionExpression" ||
            init.type === "FunctionExpression";
          if (!isFunc) continue;

          const fn = init as
            | import("@babel/types").ArrowFunctionExpression
            | import("@babel/types").FunctionExpression;
          const name =
            declarator.id.type === "Identifier"
              ? declarator.id.name
              : "<anonymous>";

          functions.push({
            name,
            params: extractParams(fn.params),
            returnType: getTypeAnnotation(fn),
            isAsync: fn.async,
            isExported: exportedNames.has(name),
            isGenerator:
              fn.type === "FunctionExpression" ? fn.generator : false,
            lineStart: fn.loc?.start.line ?? 0,
            lineEnd: fn.loc?.end.line ?? 0,
            jsdoc: extractJsdoc(path.node.leadingComments),
          });
        }
      },

      // class methods
      ClassMethod(path: any) {
        const node = path.node;
        const name =
          node.key.type === "Identifier"
            ? node.key.name
            : node.key.type === "StringLiteral"
            ? node.key.value
            : "<computed>";

        functions.push({
          name,
          params: extractParams(node.params),
          returnType: getTypeAnnotation(node),
          isAsync: node.async,
          isExported: false, // class methods aren't directly exported
          isGenerator: node.generator,
          lineStart: node.loc?.start.line ?? 0,
          lineEnd: node.loc?.end.line ?? 0,
          jsdoc: extractJsdoc(node.leadingComments),
        });
      },

      // object methods: { foo() {} }
      ObjectMethod(path: any) {
        const node = path.node;
        const name =
          node.key.type === "Identifier"
            ? node.key.name
            : "<computed>";

        functions.push({
          name,
          params: extractParams(node.params),
          isAsync: node.async,
          isExported: false,
          isGenerator: node.generator,
          lineStart: node.loc?.start.line ?? 0,
          lineEnd: node.loc?.end.line ?? 0,
          jsdoc: extractJsdoc(node.leadingComments),
        });
      },
    });
  } catch {
    // graceful — return what we have
  }

  // Sort by line number
  return functions.sort((a, b) => a.lineStart - b.lineStart);
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function extractParams(params: Node[]): ParamInfo[] {
  return params.map((p) => {
    if (p.type === "Identifier") {
      return {
        name: p.name,
        type: p.typeAnnotation
          ? getTypeAnnotationText(p.typeAnnotation)
          : undefined,
        isOptional: p.optional ?? false,
      };
    }
    if (p.type === "AssignmentPattern") {
      const left = p.left;
      return {
        name: left.type === "Identifier" ? left.name : "<destructured>",
        type: undefined,
        isOptional: true,
        defaultValue: "<default>",
      };
    }
    if (p.type === "RestElement") {
      const arg = p.argument;
      return {
        name: `...${arg.type === "Identifier" ? arg.name : "args"}`,
        isOptional: false,
      };
    }
    if (p.type === "ObjectPattern" || p.type === "ArrayPattern") {
      return { name: "<destructured>", isOptional: false };
    }
    return { name: "<param>", isOptional: false };
  });
}

function getTypeAnnotation(node: Node & { returnType?: unknown }): string | undefined {
  if (!node.returnType) return undefined;
  return getTypeAnnotationText(node.returnType);
}

function getTypeAnnotationText(annotation: unknown): string {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const inner = (annotation as any)?.typeAnnotation ?? annotation;
  if (!inner) return "unknown";
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const type = (inner as any).type as string;
  const map: Record<string, string> = {
    TSStringKeyword: "string",
    TSNumberKeyword: "number",
    TSBooleanKeyword: "boolean",
    TSVoidKeyword: "void",
    TSAnyKeyword: "any",
    TSNeverKeyword: "never",
    TSNullKeyword: "null",
    TSUndefinedKeyword: "undefined",
    TSUnknownKeyword: "unknown",
  };
  if (type in map) return map[type];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  if (type === "TSTypeReference" && (inner as any).typeName?.name) return (inner as any).typeName.name;
  return "unknown";
}

function extractJsdoc(
  comments: readonly import("@babel/types").Comment[] | null | undefined
): string | undefined {
  if (!comments) return undefined;
  const jsdoc = comments.find((c) => c.type === "CommentBlock" && c.value.startsWith("*"));
  if (!jsdoc) return undefined;
  // Clean up JSDoc formatting
  return jsdoc.value
    .split("\n")
    .map((line) => line.replace(/^\s*\*\s?/, "").trim())
    .filter(Boolean)
    .join(" ");
}
