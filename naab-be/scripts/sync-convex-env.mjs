import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { formatEnvValue, stripQuotes } from "./lib/parse-env-file.mjs";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(scriptDir, "..");
const sourceFile = path.resolve(projectRoot, process.argv[2] ?? ".env");

const deploymentEnvKeys = new Set([
  // Required by @convex-dev/auth for email/OTP magic-link base URL.
  // CONVEX_SITE_URL is a Convex built-in derived from CONVEX_SITE_ORIGIN, so
  // do not sync it here; recent CLIs reject attempts to set it manually.
  "SITE_URL",
  "AWS_SES_REGION",
  "AWS_SES_ACCESS_KEY_ID",
  "AWS_SES_SECRET_ACCESS_KEY",
  "AWS_SES_FROM_EMAIL",
  "AUTH_GOOGLE_ID",
  "AUTH_GOOGLE_SECRET",
  "GOOGLE_CLIENT_ID",
  "GOOGLE_CLIENT_SECRET",
  "NAAB_PUBLIC_APP_URL",
  "NOTION_BUG_REPORTS_TOKEN",
  "NOTION_BUG_REPORTS_DATABASE_ID",
  "JWT_PRIVATE_KEY",
  "JWKS",
  // Presigned S3 uploads + optional public URLs (convex/lib/s3.ts). SES uses
  // AWS_SES_* only; these are separate credentials for object storage.
  "AWS_REGION",
  "AWS_S3_BUCKET",
  // Same bucket as CI/bootstrap uploads when operators reuse one name everywhere.
  "BOOTSTRAP_BUCKET",
  "AWS_ACCESS_KEY_ID",
  "AWS_SECRET_ACCESS_KEY",
  "S3_PUBLIC_URL_BASE",
  // Optional backend performance timing logs (convex/model/perf.ts).
  "NAAB_PERF_LOGS",
  "NAAB_PERF_LOG_THRESHOLD_MS",
]);

let source;
try {
  source = readFileSync(sourceFile, "utf8");
} catch (error) {
  console.error(`Could not read ${path.relative(projectRoot, sourceFile)}.`);
  throw error;
}

const selectedLines = [];
const selectedKeys = [];

for (const line of source.split(/\r?\n/)) {
  const match = line.match(/^\s*(?:export\s+)?([A-Za-z][A-Za-z0-9_]*)\s*=(.*)$/);
  if (!match) {
    continue;
  }

  const key = match[1];
  if (deploymentEnvKeys.has(key)) {
    selectedLines.push(`${key}=${formatEnvValue(stripQuotes(match[2]))}`);
    selectedKeys.push(key);
  }
}

if (selectedLines.length === 0) {
  console.error(
    `No Convex function env vars found in ${path.relative(projectRoot, sourceFile)}.`,
  );
  process.exit(1);
}

const tempDir = mkdtempSync(path.join(tmpdir(), "naab-convex-env-"));
const tempFile = path.join(tempDir, "env");

try {
  writeFileSync(tempFile, `${selectedLines.join("\n")}\n`, "utf8");
  console.log(
    `Syncing Convex function env from ${path.relative(
      projectRoot,
      sourceFile,
    )}: ${selectedKeys.join(", ")}`,
  );

  const result = spawnSync(
    process.execPath,
    [
      path.join(scriptDir, "convex-cli.mjs"),
      "env",
      "set",
      "--from-file",
      tempFile,
      "--force",
    ],
    {
      cwd: projectRoot,
      stdio: "inherit",
    },
  );

  if (result.error) {
    throw result.error;
  }

  if (result.signal) {
    process.kill(process.pid, result.signal);
  }

  process.exit(result.status ?? 1);
} finally {
  rmSync(tempDir, { recursive: true, force: true });
}
