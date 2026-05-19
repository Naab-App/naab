export function stripQuotes(value) {
  const trimmed = value.trim();
  if (trimmed.startsWith('"') && trimmed.endsWith('"')) {
    try {
      return JSON.parse(trimmed);
    } catch {
      return trimmed.slice(1, -1);
    }
  }

  if (trimmed.startsWith("'") && trimmed.endsWith("'")) {
    return trimmed.slice(1, -1);
  }

  return trimmed;
}

export function parseEnvFile(content) {
  const entries = new Map();

  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) {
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

export function formatEnvValue(value) {
  if (/[\s#"\\]/.test(value)) {
    const escaped = value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
    return `"${escaped}"`;
  }

  return value;
}

export function formatJsonEnvValue(value) {
  const normalized = JSON.stringify(JSON.parse(value));

  if (/[\s#]/.test(normalized)) {
    return formatEnvValue(normalized);
  }

  return normalized;
}

function formatPatchEnvValue(key, value) {
  if (key === 'JWKS') {
    return formatJsonEnvValue(value);
  }

  return formatEnvValue(value);
}

export function patchEnvFileContent(content, updates) {
  const lines = content.split(/\r?\n/);
  const touched = new Set();
  let changed = false;

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) {
      continue;
    }

    const match = /^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)=/.exec(trimmed);
    if (!match || !(match[1] in updates)) {
      continue;
    }

    const nextValue = updates[match[1]];
    const nextLine = `${match[1]}=${formatPatchEnvValue(match[1], nextValue)}`;
    if (lines[index] !== nextLine) {
      lines[index] = nextLine;
      changed = true;
    }

    touched.add(match[1]);
  }

  for (const [key, value] of Object.entries(updates)) {
    if (touched.has(key)) {
      continue;
    }

    lines.push(`${key}=${formatPatchEnvValue(key, value)}`);
    changed = true;
  }

  const normalized = lines.join('\n');
  const withTrailingNewline = normalized.endsWith('\n')
    ? normalized
    : `${normalized}\n`;

  return { content: withTrailingNewline, changed };
}
