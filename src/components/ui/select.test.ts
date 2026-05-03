import { describe, expect, test } from 'bun:test';

describe('SelectItem desktop highlight', () => {
  test('does not stack an item background over the floating slab highlight', async () => {
    const source = await Bun.file(
      new URL('./select.tsx', import.meta.url)
    ).text();

    expect(source).not.toMatch(/isUnderSlab\s*&&\s*['"]bg-secondary/);
  });

  test('waits for the opened overlay layout before showing the initial slab', async () => {
    const source = await Bun.file(
      new URL('./select.tsx', import.meta.url)
    ).text();

    expect(source).not.toMatch(
      /syncSlabFromViewport\(\);\s*requestAnimationFrame\(queueSync\);/
    );
  });

  test('does not treat keyboard navigation to the checked item as pointer leave', async () => {
    const source = await Bun.file(
      new URL('./select.tsx', import.meta.url)
    ).text();

    expect(source).toContain('keepPointerLeaveSlabRef.current');
    expect(source).toContain('keepPointerLeaveSlabRef.current = false;');
    expect(source).toContain('onKeyDown={handleContentKeyDown}');
  });
});
