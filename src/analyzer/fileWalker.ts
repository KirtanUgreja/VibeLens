/**
 * File Walker
 * Uses fast-glob to scan the target project directory for JS/TS source files.
 */

import fg from "fast-glob";
import { statSync } from "fs";
import type { FileEntry } from "../types/index.js";

const DEFAULT_IGNORE = [
  "**/node_modules/**",
  "**/dist/**",
  "**/.next/**",
  "**/.git/**",
  "**/coverage/**",
  "**/.cache/**",
  "**/*.min.js",
  "**/*.map",
  "**/*.d.ts",
  "**/build/**",
  "**/.turbo/**",
  "**/.vercel/**",
  "**/__pycache__/**",
];

const MAX_FILE_SIZE_BYTES = 1_000_000; // 1MB — skip huge files

/**
 * Walk the target directory and return all JS/TS source files.
 */
export async function walkFiles(
  rootDirectory: string,
  extraIgnorePatterns: string[] = [],
  debug = false
): Promise<FileEntry[]> {
  const ignorePatterns = [
    ...DEFAULT_IGNORE,
    ...extraIgnorePatterns.map((p) => (p.startsWith("**/") ? p : `**/${p}/**`)),
  ];

  // Use relative pattern + cwd to avoid special chars in absolute path
  const relativePattern = `**/*.{js,jsx,ts,tsx,mjs,cjs}`;

  if (debug) {
    console.log(`[FileWalker] Scanning: ${relativePattern} in ${rootDirectory}`);
  }

  const filePaths = await fg(relativePattern, {
    ignore: ignorePatterns,
    absolute: true,
    followSymbolicLinks: false,
    dot: false,
    cwd: rootDirectory,
  });

  const entries: FileEntry[] = [];

  for (const absolutePath of filePaths) {
    try {
      const stat = statSync(absolutePath);

      // Skip files over 1MB
      if (stat.size > MAX_FILE_SIZE_BYTES) {
        if (debug) console.log(`[FileWalker] Skipping large file: ${absolutePath} (${stat.size} bytes)`);
        continue;
      }

      const relativePath = absolutePath.replace(rootDirectory + "/", "");
      const extension = "." + absolutePath.split(".").pop()!;

      entries.push({
        absolutePath,
        relativePath,
        extension,
        sizeBytes: stat.size,
      });
    } catch {
      if (debug) console.log(`[FileWalker] Could not stat: ${absolutePath} — skipping`);
    }
  }

  if (debug) {
    console.log(`[FileWalker] Found ${entries.length} files`);
  }

  return entries;
}
