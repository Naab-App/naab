import { describe, expect, test } from 'bun:test';

describe('TimeZoneSelector option rows', () => {
  test('use pointer cursor styling for selectable rows', async () => {
    const rowSource = await Bun.file(
      new URL('./time-zone-row.tsx', import.meta.url)
    ).text();
    const selectorSource = await Bun.file(
      new URL('./time-zone-selector.tsx', import.meta.url)
    ).text();

    expect(rowSource).toContain('cursor-pointer');
    expect(selectorSource).toContain('grid w-full cursor-pointer items-center');
  });

  test('show only offset and timezone name without a duplicate city column', async () => {
    const rowSource = await Bun.file(
      new URL('./time-zone-row.tsx', import.meta.url)
    ).text();
    const selectorSource = await Bun.file(
      new URL('./time-zone-selector.tsx', import.meta.url)
    ).text();

    expect(rowSource).not.toContain('option.city');
    expect(rowSource).not.toContain('_minmax(0,1fr)_minmax(0,1fr)]');
    expect(selectorSource).not.toContain('option.city');
    expect(selectorSource).not.toContain('_minmax(0,1fr)_minmax(0,1fr)]');
  });

  test('sets picker popover width to 440px without viewport overflow', async () => {
    const selectorSource = await Bun.file(
      new URL('./time-zone-selector.tsx', import.meta.url)
    ).text();

    expect(selectorSource).toContain('sm:w-[440px]');
    expect(selectorSource).toContain('max-w-[calc(100vw-1.5rem)]');
  });

  test('uses single-pixel group separators instead of blank spacer headers', async () => {
    const hookSource = await Bun.file(
      new URL('../../../../hooks/common/time-zone-selector.ts', import.meta.url)
    ).text();

    expect(hookSource).toContain('const HEADER_HEIGHT = 1;');
    expect(hookSource).not.toContain('const HEADER_HEIGHT = 32;');
  });
});
