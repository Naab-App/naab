import { readFile } from "node:fs/promises";
import dns from "node:dns/promises";
import path from "node:path";

const SENSITIVE_NAME_PATTERN =
  /(SECRET|TOKEN|PASSWORD|PASS|PRIVATE|CREDENTIAL|KEY|ADMIN|AUTH|COOKIE|SESSION|JWT|JWKS|OAUTH|DATABASE|POSTGRES|CONNECTION|DSN|WEBHOOK)/i;
const URL_DIAGNOSTIC_PATTERN = /(DATABASE_URL|POSTGRES_URL|.*_URL)$/i;

function stripQuotes(value) {
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }

  return trimmed;
}

function parseEnvFile(content) {
  const entries = new Map();

  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) {
      continue;
    }

    const match = /^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)=(.*)$/.exec(line);
    if (!match) {
      continue;
    }

    entries.set(match[1], stripQuotes(match[2]));
  }

  return entries;
}

function hasCredentialsInUrl(value) {
  try {
    const url = new URL(value);

    return Boolean(url.username || url.password);
  } catch {
    return false;
  }
}

function shouldRedact(name, value) {
  return SENSITIVE_NAME_PATTERN.test(name) || hasCredentialsInUrl(value);
}

function printableValue(name, value) {
  if (shouldRedact(name, value)) {
    return value.length === 0 ? "<empty>" : "<redacted>";
  }

  return value;
}

function printEntries(scope, entries) {
  console.log(`::group::Environment diagnostics: ${scope}`);

  for (const [name, value] of [...entries].sort(([left], [right]) =>
    left.localeCompare(right),
  )) {
    console.log(`${name}=${printableValue(name, value)}`);
  }

  console.log("::endgroup::");
}

async function printUrlDiagnostics(scope, entries) {
  const urlEntries = [...entries].filter(([name, value]) => {
    if (!URL_DIAGNOSTIC_PATTERN.test(name) || !value) {
      return false;
    }

    try {
      new URL(value);

      return true;
    } catch {
      return false;
    }
  });

  if (urlEntries.length === 0) {
    return;
  }

  console.log(`::group::URL diagnostics: ${scope}`);

  for (const [name, value] of urlEntries.sort(([left], [right]) =>
    left.localeCompare(right),
  )) {
    const url = new URL(value);
    const queryKeys = [...url.searchParams.keys()].sort();

    console.log(`${name}.protocol=${url.protocol.replace(/:$/, "")}`);
    console.log(`${name}.host=${url.hostname}`);
    console.log(`${name}.port=${url.port || "<default>"}`);
    console.log(`${name}.path=${url.pathname || "/"}`);
    console.log(`${name}.queryKeys=${queryKeys.join(",") || "<none>"}`);

    try {
      const addresses = await dns.lookup(url.hostname, { all: true });
      console.log(
        `${name}.addresses=${addresses
          .map((address) => `${address.address}/${address.family}`)
          .join(",")}`,
      );
    } catch (error) {
      console.log(
        `${name}.addresses=<lookup failed: ${error.code ?? "error"}>`,
      );
    }
  }

  console.log("::endgroup::");
}

async function readEnvFile(filePath) {
  const content = await readFile(filePath, "utf8");

  return parseEnvFile(content);
}

const args = process.argv.slice(2);
const includeProcessEnv = !args.includes("--skip-process");
const filePaths = args.filter((arg) => arg !== "--skip-process");

if (includeProcessEnv) {
  const processEntries = new Map(
    Object.entries(process.env).map(([name, value]) => [name, value ?? ""]),
  );

  printEntries("process.env", processEntries);
  await printUrlDiagnostics("process.env", processEntries);
}

for (const filePath of filePaths) {
  const entries = await readEnvFile(filePath);
  const label = path.relative(process.cwd(), filePath) || filePath;

  printEntries(label, entries);
  await printUrlDiagnostics(label, entries);
}
