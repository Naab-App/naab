import { describe, expect, test } from 'bun:test';

describe('DefaultEventBadge resize measurement', () => {
  test('keeps measuring badge size while calendar zoom is active', async () => {
    const source = await Bun.file(
      new URL('./default-event-badge.tsx', import.meta.url)
    ).text();

    expect(source).not.toContain('if (isZoomingRef.current) return;');
    expect(source).not.toContain('wasZoomingRef.current && !isZooming');
  });

  test('measures badge size synchronously when calendar zoom changes', async () => {
    const source = await Bun.file(
      new URL('./default-event-badge.tsx', import.meta.url)
    ).text();

    expect(source).toContain('useLayoutEffect');
    expect(source).toContain('const pixelsPerHour = calendar.pixelsPerHour;');
    expect(source).toContain('[isDragging, measureTierFromRef, pixelsPerHour]');
  });

  test('range grid height changes do not animate during zoom sizing', async () => {
    const source = await Bun.file(
      new URL(
        '../../views/range-view/calendar-range-view/range-view-grid-body.tsx',
        import.meta.url
      )
    ).text();

    expect(source).not.toContain('transition-[height]');
    expect(source).not.toContain('duration-200');
  });
});
