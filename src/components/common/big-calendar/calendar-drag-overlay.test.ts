import { describe, expect, test } from 'bun:test';

describe('CalendarDragOverlay', () => {
  test('does not add a shadow to the held drag badge', async () => {
    const source = await Bun.file(
      new URL('./calendar-drag-overlay.tsx', import.meta.url)
    ).text();

    expect(source).not.toContain('boxShadow');
    expect(source).not.toContain('shadow-');
  });
});
