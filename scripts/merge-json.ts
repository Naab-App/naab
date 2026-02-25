import { execSync } from 'child_process';
import { writeFileSync } from 'fs';

const filePath = 'src/integrations/i18n/locales/ar.json';

const headJson = JSON.parse(
  execSync(`git show HEAD:${filePath}`).toString()
) as Record<string, unknown>;
const dev1Json = JSON.parse(
  execSync(`git show origin/dev-1:${filePath}`).toString()
) as Record<string, unknown>;

function deepMerge(
  target: Record<string, unknown>,
  source: Record<string, unknown>
): Record<string, unknown> {
  const result = { ...target };
  for (const key of Object.keys(source)) {
    const sourceVal = source[key];
    const resultVal = result[key];
    if (
      typeof sourceVal === 'object' &&
      sourceVal !== null &&
      !Array.isArray(sourceVal) &&
      typeof resultVal === 'object' &&
      resultVal !== null
    ) {
      result[key] = deepMerge(
        resultVal as Record<string, unknown>,
        sourceVal as Record<string, unknown>
      );
    } else {
      result[key] = sourceVal;
    }
  }

  return result;
}

const merged = deepMerge(headJson, dev1Json);
writeFileSync(filePath, JSON.stringify(merged, null, 2) + '\n');
console.warn('Merged ar.json successfully');
console.warn('HEAD keys (top-level):', Object.keys(headJson).length);
console.warn('dev-1 keys (top-level):', Object.keys(dev1Json).length);
console.warn('Merged keys (top-level):', Object.keys(merged).length);
