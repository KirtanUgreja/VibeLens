/**
 * API Route Detector
 * Detects Express.js routes and Next.js API routes from the AST and file path.
 */

import _traverse from "@babel/traverse";
import type { ParseResult } from "@babel/parser";
import type { File } from "@babel/types";
import type { RouteInfo, HttpMethod, NodeType } from "../types/index.js";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const _t = (_traverse as any);
const traverse = (_t.default ?? _t) as (ast: any, visitors: any) => void;

const EXPRESS_HTTP_METHODS = new Set([
  "get", "post", "put", "patch", "delete", "all", "use", "options", "head",
]);

/**
 * Detect API routes from the AST and file path context.
 */
export function detectRoutes(
  ast: ParseResult<File> | null,
  relativePath: string,
  _debug = false
): RouteInfo[] {
  const routes: RouteInfo[] = [];

  // 1. Next.js App Router: app/api/**/* files
  if (isNextJsAppRouteFile(relativePath)) {
    const methods = extractNextAppRouterMethods(ast);
    const routePath = filePathToNextRoute(relativePath);
    for (const method of methods) {
      routes.push({ method, path: routePath, middlewares: [] });
    }
    if (methods.length === 0) {
      // Still an API route file, assume GET
      routes.push({ method: "GET", path: routePath, middlewares: [] });
    }
    return routes;
  }

  // 2. Next.js Pages Router: pages/api/**/*.ts files
  if (isNextJsPagesRouteFile(relativePath)) {
    const routePath = filePathToNextRoute(relativePath);
    routes.push({ method: "GET", path: routePath, middlewares: [] });
    return routes;
  }

  // 3. Express.js routes: scan for app.get(), router.post(), etc.
  if (ast) {
    const expressRoutes = extractExpressRoutes(ast);
    routes.push(...expressRoutes);
  }

  return routes;
}

/**
 * Determine the NodeType for a file based on its path and content.
 */
export function classifyNodeType(
  relativePath: string,
  hasRoutes: boolean,
  hasComponents: boolean
): NodeType {
  if (hasRoutes && (isNextJsAppRouteFile(relativePath) || isNextJsPagesRouteFile(relativePath) || hasRoutes)) {
    return "apiRoute";
  }
  if (hasComponents) return "component";
  if (isPageFile(relativePath)) return "page";
  if (isHookFile(relativePath)) return "hook";
  if (isUtilFile(relativePath)) return "util";
  return "file";
}

// ─── Next.js Detection ───────────────────────────────────────────────────────

function isNextJsAppRouteFile(relativePath: string): boolean {
  // app/api/ or app/**/route.ts
  return (
    /^app\/api\//.test(relativePath) ||
    /\/route\.(ts|js)$/.test(relativePath)
  );
}

function isNextJsPagesRouteFile(relativePath: string): boolean {
  return /^pages\/api\//.test(relativePath) || /^src\/pages\/api\//.test(relativePath);
}

function isPageFile(relativePath: string): boolean {
  return (
    /\/(pages|app)\/.*\.(tsx?|jsx?)$/.test(relativePath) ||
    /\/page\.(tsx?|jsx?)$/.test(relativePath)
  );
}

function isHookFile(relativePath: string): boolean {
  const filename = relativePath.split("/").pop() ?? "";
  return filename.startsWith("use") && /\.(tsx?|jsx?)$/.test(filename);
}

function isUtilFile(relativePath: string): boolean {
  const path = relativePath.toLowerCase();
  return (
    path.includes("/utils/") ||
    path.includes("/helpers/") ||
    path.includes("/lib/") ||
    path.includes("/common/") ||
    path.includes("/shared/")
  );
}

/** Convert a file path like app/api/users/route.ts → /api/users */
function filePathToNextRoute(relativePath: string): string {
  let route = relativePath
    .replace(/^(src\/)?(app|pages)/, "")
    .replace(/\/route\.(ts|tsx|js|jsx)$/, "")
    .replace(/\/(index)\.(ts|tsx|js|jsx)$/, "")
    .replace(/\.(ts|tsx|js|jsx)$/, "")
    .replace(/\[(.+?)\]/g, ":$1"); // [id] → :id

  if (!route.startsWith("/")) route = "/" + route;
  return route || "/";
}

/** Extract HTTP method exports from a Next.js App Router route.ts file */
function extractNextAppRouterMethods(ast: ParseResult<File> | null): HttpMethod[] {
  if (!ast) return [];
  const methods: HttpMethod[] = [];
  const validMethods = new Set<string>(["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"]);

  try {
    traverse(ast as never, {
      ExportNamedDeclaration(path: any) {
        const decl = path.node.declaration;
        if (decl?.type === "FunctionDeclaration" && decl.id) {
          const name = decl.id.name.toUpperCase();
          if (validMethods.has(name)) methods.push(name as HttpMethod);
        }
        if (decl?.type === "VariableDeclaration") {
          for (const d of decl.declarations) {
            if (d.id.type === "Identifier") {
              const name = d.id.name.toUpperCase();
              if (validMethods.has(name)) methods.push(name as HttpMethod);
            }
          }
        }
      },
    });
  } catch {
    // graceful
  }

  return methods;
}

/** Extract Express.js route definitions: app.get('/path', handler) */
function extractExpressRoutes(ast: ParseResult<File>): RouteInfo[] {
  const routes: RouteInfo[] = [];

  try {
    traverse(ast as never, {
      CallExpression(path: any) {
        const node = path.node;
        const callee = node.callee;

        // Must be a member expression: app.get, router.post, etc.
        if (callee.type !== "MemberExpression") return;
        if (callee.property.type !== "Identifier") return;

        const methodName = callee.property.name.toLowerCase();
        if (!EXPRESS_HTTP_METHODS.has(methodName)) return;

        // First arg must be a string (route path)
        const firstArg = node.arguments[0];
        if (!firstArg || firstArg.type !== "StringLiteral") return;

        const routePath = firstArg.value;
        const method = methodName === "all" ? "ALL" : (methodName.toUpperCase() as HttpMethod);

        // Extract handler name (last argument if it's an identifier or function)
        const lastArg = node.arguments[node.arguments.length - 1];
        let handlerName: string | undefined;
        if (lastArg?.type === "Identifier") {
          handlerName = lastArg.name;
        } else if (
          lastArg?.type === "FunctionExpression" &&
          lastArg.id?.name
        ) {
          handlerName = lastArg.id.name;
        }

        // Collect middleware names (args between path and last handler)
        const middlewares: string[] = [];
        for (let i = 1; i < node.arguments.length - 1; i++) {
          const arg = node.arguments[i];
          if (arg.type === "Identifier") middlewares.push(arg.name);
        }

        routes.push({ method, path: routePath, handlerName, middlewares });
      },
    });
  } catch {
    // graceful
  }

  return routes;
}
