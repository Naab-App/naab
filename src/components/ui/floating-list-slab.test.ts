import { afterEach, describe, expect, test } from 'bun:test';
import { getFloatingSlabLayout } from '@/components/ui/floating-list-slab';

interface FakeElementOptions {
  top: number;
  height: number;
  clientWidth?: number;
  scrollTop?: number;
  offsetTop?: number;
  offsetParent?: HTMLElement | null;
  contains?: (element: HTMLElement) => boolean;
}

function createFakeElement(options: FakeElementOptions): HTMLElement {
  return {
    clientWidth: options.clientWidth ?? 0,
    scrollTop: options.scrollTop ?? 0,
    offsetHeight: options.height,
    offsetTop: options.offsetTop ?? 0,
    offsetParent: options.offsetParent ?? null,
    contains: options.contains ?? (() => false),
    getBoundingClientRect: () =>
      ({
        top: options.top,
        height: options.height
      }) as DOMRect
  } as unknown as HTMLElement;
}

describe('getFloatingSlabLayout', () => {
  const originalGetComputedStyle = globalThis.getComputedStyle;

  afterEach(() => {
    globalThis.getComputedStyle = originalGetComputedStyle;
  });

  test('uses visual row position for transformed virtual list items', () => {
    globalThis.getComputedStyle = (() =>
      ({
        paddingInlineStart: '8px',
        paddingInlineEnd: '12px'
      }) as CSSStyleDeclaration) as typeof getComputedStyle;

    let virtualContent: HTMLElement;
    const container = createFakeElement({
      top: 50,
      height: 280,
      clientWidth: 400,
      contains: (element) => element === virtualContent
    });
    virtualContent = createFakeElement({
      top: 50,
      height: 1000,
      offsetParent: container
    });
    const item = createFakeElement({
      top: 250,
      height: 40,
      offsetParent: virtualContent
    });

    const layout = getFloatingSlabLayout(item, container);

    expect(layout).toEqual({
      top: 200,
      height: 40,
      insetInlineStart: 8,
      width: 380
    });
  });
});
