export function stripQuotes(value) {
  const trimmed = String(value ?? '').trim();
  if (!trimmed) return '';
  if (trimmed[0] === '"' && trimmed.endsWith('"')) {
    try {
      return JSON.parse(trimmed);
    } catch {
      return trimmed.slice(1, -1);
    }
  }
  if (trimmed[0] === "'" && trimmed.endsWith("'")) return trimmed.slice(1, -1);
  return trimmed;
}

export function parseEnvFile(content) {
  const entries = new Map();
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const match = /^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)=(.*)$/.exec(line);
    if (match) entries.set(match[1], stripQuotes(match[2]));
  }
  return entries;
}

export function formatEnvValue(value) {
  if (/[\s#"\\]/.test(value)) {
    return `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
  }
  return value;
}

export function formatJsonEnvValue(value) {
  const normalized = JSON.stringify(JSON.parse(value));
  return /[\s#]/.test(normalized) ? formatEnvValue(normalized) : normalized;
}

export function formatEnvKeyValue(key, value) {
  return key === 'JWKS' ? formatJsonEnvValue(value) : formatEnvValue(value);
}

export function patchEnvFileContent(content, updates) {
  const lines = content.split(/\r?\n/);
  const touched = new Set();
  let changed = false;

  for (let index = 0; index < lines.length; index += 1) {
    const trimmed = lines[index].trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const match = /^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)=/.exec(trimmed);
    if (!match || !(match[1] in updates)) continue;
    const nextLine = `${match[1]}=${formatEnvKeyValue(match[1], updates[match[1]])}`;
    if (lines[index] !== nextLine) {
      lines[index] = nextLine;
      changed = true;
    }
    touched.add(match[1]);
  }

  for (const [key, value] of Object.entries(updates)) {
    if (touched.has(key)) continue;
    lines.push(`${key}=${formatEnvKeyValue(key, value)}`);
    changed = true;
  }

  const normalized = lines.join('\n');
  return {
    content: normalized.endsWith('\n') ? normalized : `${normalized}\n`,
    changed
  };
}
