/**
 * React Component Detector
 * Identifies React components and extracts their props, hooks, and child components.
 */

import _traverse from "@babel/traverse";
import type { ParseResult } from "@babel/parser";
import type { File } from "@babel/types";
import type { ComponentInfo, PropInfo } from "../types/index.js";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const _t = (_traverse as any);
const traverse = (_t.default ?? _t) as (ast: any, visitors: any) => void;

const REACT_HOOKS = new Set([
  "useState", "useEffect", "useContext", "useReducer", "useCallback",
  "useMemo", "useRef", "useImperativeHandle", "useLayoutEffect",
  "useDebugValue", "useId", "useTransition", "useDeferredValue",
  "useSyncExternalStore", "useInsertionEffect",
]);

/**
 * Detect React components in the parsed AST.
 * Returns component info for ALL components found in the file.
 */
export function detectComponents(
  ast: ParseResult<File> | null,
  _debug = false
): ComponentInfo[] {
  if (!ast) return [];

  const components: ComponentInfo[] = [];
  const jsxReturningFunctions = new Set<string>();
  const hooksUsed = new Map<string, string[]>(); // funcName -> hooks
  const childComponents = new Map<string, string[]>(); // funcName -> JSX tags

  try {
    traverse(ast as never, {
      // Detect functions that return JSX
      ReturnStatement(path: any) {
        const arg = path.node.argument;
        if (!arg) return;
        const isJSX =
          arg.type === "JSXElement" ||
          arg.type === "JSXFragment" ||
          arg.type === "ParenthesizedExpression";

        if (!isJSX) return;

        // Walk up to find the enclosing function
        let funcPath = path.findParent(
          (p: any) =>
            p.isFunctionDeclaration() ||
            p.isFunctionExpression() ||
            p.isArrowFunctionExpression()
        );

        if (!funcPath) return;

        let name = "<anonymous>";
        if (funcPath.isFunctionDeclaration() && funcPath.node.id) {
          name = funcPath.node.id.name;
        } else {
          // Arrow/function expression — check parent variable declarator
          const parent = funcPath.parent;
          if (
            parent.type === "VariableDeclarator" &&
            parent.id.type === "Identifier"
          ) {
            name = parent.id.name;
          }
        }

        // React components start with uppercase
        if (name[0] === name[0]?.toUpperCase() && name !== "<anonymous>") {
          jsxReturningFunctions.add(name);
        }
      },

      // Detect class-based components
      ClassDeclaration(path: any) {
        const node = path.node;
        if (!node.superClass) return;
        const superName =
          node.superClass.type === "Identifier"
            ? node.superClass.name
            : node.superClass.type === "MemberExpression" &&
              node.superClass.property.type === "Identifier"
            ? node.superClass.property.name
            : null;

        if (superName === "Component" || superName === "PureComponent") {
          const name = node.id?.name ?? "<anonymous>";
          jsxReturningFunctions.add(name);
        }
      },

      // Collect hook calls per function
      CallExpression(path: any) {
        const callee = path.node.callee;
        let hookName: string | null = null;

        if (callee.type === "Identifier") {
          if (
            callee.name.startsWith("use") &&
            (REACT_HOOKS.has(callee.name) || callee.name[3]?.toUpperCase() === callee.name[3])
          ) {
            hookName = callee.name;
          }
        } else if (
          callee.type === "MemberExpression" &&
          callee.property.type === "Identifier" &&
          callee.property.name.startsWith("use")
        ) {
          hookName = callee.property.name;
        }

        if (!hookName) return;

        // Find enclosing component
        const funcPath = path.findParent(
          (p: any) =>
            p.isFunctionDeclaration() ||
            p.isFunctionExpression() ||
            p.isArrowFunctionExpression()
        );
        if (!funcPath) return;

        let funcName = "<anonymous>";
        if (funcPath.isFunctionDeclaration() && funcPath.node.id) {
          funcName = funcPath.node.id.name;
        } else {
          const parent = funcPath.parent;
          if (
            parent.type === "VariableDeclarator" &&
            parent.id.type === "Identifier"
          ) {
            funcName = parent.id.name;
          }
        }

        if (!hooksUsed.has(funcName)) hooksUsed.set(funcName, []);
        const existing = hooksUsed.get(funcName)!;
        if (!existing.includes(hookName)) existing.push(hookName);
      },

      // Collect child components from JSX
      JSXOpeningElement(path: any) {
        const name = path.node.name;
        let tagName: string | null = null;

        if (name.type === "JSXIdentifier" && /^[A-Z]/.test(name.name)) {
          tagName = name.name;
        } else if (
          name.type === "JSXMemberExpression" &&
          name.property.type === "JSXIdentifier"
        ) {
          tagName = name.property.name;
        }

        if (!tagName) return;

        // Find enclosing component
        const funcPath = path.findParent(
          (p: any) =>
            p.isFunctionDeclaration() ||
            p.isFunctionExpression() ||
            p.isArrowFunctionExpression()
        );
        if (!funcPath) return;

        let funcName = "<anonymous>";
        if (funcPath.isFunctionDeclaration() && funcPath.node.id) {
          funcName = funcPath.node.id.name;
        } else {
          const parent = funcPath.parent;
          if (
            parent.type === "VariableDeclarator" &&
            parent.id.type === "Identifier"
          ) {
            funcName = parent.id.name;
          }
        }

        if (!childComponents.has(funcName)) childComponents.set(funcName, []);
        const existing = childComponents.get(funcName)!;
        if (!existing.includes(tagName)) existing.push(tagName);
      },
    });
  } catch {
    // graceful
  }

  // Build ComponentInfo for each detected component
  for (const name of jsxReturningFunctions) {
    components.push({
      name,
      props: [], // TODO: extract from TypeScript prop interface
      hooks: hooksUsed.get(name) ?? [],
      childComponents: childComponents.get(name) ?? [],
      isClassComponent: false,
    });
  }

  return components;
}

/**
 * Returns true if the file contains at least one React component.
 */
export function isReactComponentFile(
  ast: ParseResult<File> | null,
  debug = false
): boolean {
  return detectComponents(ast, debug).length > 0;
}

/**
 * Extract props from a TypeScript interface or type with "Props" in the name.
 */
export function extractProps(_ast: ParseResult<File> | null): PropInfo[] {
  // Simplified: return empty (can be enhanced in Phase 2+)
  return [];
}
