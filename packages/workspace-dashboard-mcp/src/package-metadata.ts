import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

export interface PackageMetadataInput {
  files: Set<string>;
  packageJson?: {
    scripts?: Record<string, unknown>;
    dependencies?: Record<string, unknown>;
    devDependencies?: Record<string, unknown>;
  } | undefined;
}

export interface PackageMetadata {
  packageManager: string | null;
  frameworkHints: string[];
  mainScripts: Record<string, string>;
}

const MAIN_SCRIPT_NAMES = ["dev", "start", "build", "lint", "test", "preview"];

const FRAMEWORK_HINTS: Array<[packageName: string, label: string]> = [
  ["react", "React"],
  ["next", "Next.js"],
  ["vue", "Vue"],
  ["vite", "Vite"],
  ["pinia", "Pinia"],
  ["vant", "Vant"],
  ["ant-design-vue", "Ant Design Vue"],
  ["element-plus", "Element Plus"],
  ["express", "Express"]
];

export function readPackageMetadata(repoPath: string): PackageMetadata {
  const files = new Set(safeReadDir(repoPath));
  const packageJson = readPackageJson(repoPath);

  return detectPackageMetadata({
    files,
    packageJson
  });
}

export function detectPackageMetadata(input: PackageMetadataInput): PackageMetadata {
  const dependencies = {
    ...(input.packageJson?.dependencies ?? {}),
    ...(input.packageJson?.devDependencies ?? {})
  };
  const mainScripts: Record<string, string> = {};

  for (const scriptName of MAIN_SCRIPT_NAMES) {
    const scriptValue = input.packageJson?.scripts?.[scriptName];

    if (typeof scriptValue === "string") {
      mainScripts[scriptName] = scriptValue;
    }
  }

  return {
    packageManager: detectPackageManager(input.files),
    frameworkHints: FRAMEWORK_HINTS.filter(([packageName]) =>
      Object.prototype.hasOwnProperty.call(dependencies, packageName)
    ).map(([, label]) => label),
    mainScripts
  };
}

function detectPackageManager(files: Set<string>): string | null {
  if (files.has("pnpm-lock.yaml")) {
    return "pnpm";
  }

  if (files.has("yarn.lock")) {
    return "yarn";
  }

  if (files.has("package-lock.json")) {
    return "npm";
  }

  return null;
}

function safeReadDir(repoPath: string): string[] {
  try {
    return readdirSync(repoPath);
  } catch {
    return [];
  }
}

function readPackageJson(repoPath: string): PackageMetadataInput["packageJson"] {
  const packageJsonPath = join(repoPath, "package.json");

  if (!existsSync(packageJsonPath)) {
    return undefined;
  }

  try {
    return JSON.parse(readFileSync(packageJsonPath, "utf8")) as PackageMetadataInput["packageJson"];
  } catch {
    return undefined;
  }
}
