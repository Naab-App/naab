import { describe, expect, test } from 'bun:test';

describe('dashboard cash flow chart direction', () => {
  test('uses axis reversal without reversing the data order for RTL layouts', async () => {
    const source = await Bun.file(
      new URL('./section-content.ts', import.meta.url)
    ).text();

    expect(source).not.toContain('return isRTL ? [...data].reverse() : data;');
  });
});
