/**
 * Framework Detector
 * Reads package.json from the target directory and identifies the framework(s) in use.
 */

import { readFileSync } from "fs";
import { join } from "path";
import type { FrameworkType } from "../types/index.js";

export interface FrameworkDetectionResult {
  primary: FrameworkType;
  all: FrameworkType[];
  projectName: string;
  version: string;
}

/**
 * Detects the primary framework and all frameworks used in the target project.
 */
export function detectFramework(rootDirectory: string): FrameworkDetectionResult {
  let pkgJson: Record<string, unknown> = {};

  try {
    const pkgPath = join(rootDirectory, "package.json");
    const content = readFileSync(pkgPath, "utf-8");
    pkgJson = JSON.parse(content);
  } catch {
    // No package.json — return unknown
    return {
      primary: "unknown",
      all: ["unknown"],
      projectName: rootDirectory.split("/").pop() ?? "unknown",
      version: "0.0.0",
    };
  }

  const deps = {
    ...((pkgJson.dependencies ?? {}) as Record<string, string>),
    ...((pkgJson.devDependencies ?? {}) as Record<string, string>),
    ...((pkgJson.peerDependencies ?? {}) as Record<string, string>),
  };

  const detected: FrameworkType[] = [];

  if ("next" in deps) detected.push("nextjs");
  if ("react" in deps && !("next" in deps)) detected.push("react");
  if ("express" in deps) detected.push("express");
  if ("@nestjs/core" in deps) detected.push("nestjs");

  // Primary: nextjs > nestjs > react > express > node
  let primary: FrameworkType = "node";
  if (detected.includes("nextjs")) primary = "nextjs";
  else if (detected.includes("nestjs")) primary = "nestjs";
  else if (detected.includes("react")) primary = "react";
  else if (detected.includes("express")) primary = "express";
  else if (detected.length === 0) primary = "node";

  if (detected.length === 0) detected.push("node");

  return {
    primary,
    all: detected,
    projectName: (pkgJson.name as string) ?? rootDirectory.split("/").pop() ?? "unknown",
    version: (pkgJson.version as string) ?? "0.0.0",
  };
}
