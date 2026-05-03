import { readFile } from 'node:fs/promises';
import { describe, expect, test } from 'bun:test';

describe('Layout command palette readiness', () => {
  test('does not wait for an idle callback before mounting layout managers', async () => {
    const source = await readFile(new URL('./layout.tsx', import.meta.url), {
      encoding: 'utf8'
    });

    expect(source).not.toContain('scheduleAfterFirstPaint');
    expect(source).not.toContain('cancelSchedule');
  });
});
