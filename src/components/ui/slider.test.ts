import { describe, expect, test } from 'bun:test';

describe('Slider', () => {
  test('keeps the hover-scaled thumb inside the slider bounds at the track edges', async () => {
    const source = await Bun.file(new URL('./slider.tsx', import.meta.url)).text();

    expect(source).toContain(
      'group relative flex min-h-10 w-full cursor-pointer px-3'
    );
  });
});
