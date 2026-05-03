import { describe, expect, test } from 'bun:test';
import { resolveNestedLinksListTransitions } from '@/components/pages/_app/side-bar/navigation-links/navigation-link/nested-links-list';

describe('resolveNestedLinksListTransitions', () => {
  test('keeps sidebar spacing transitions ready when expansion animation is suppressed', () => {
    expect(
      resolveNestedLinksListTransitions({
        shouldAnimate: false
      })
    ).toEqual({
      isInstant: true,
      rowTransition: 'none',
      gutterTransition:
        'margin-inline-start 300ms cubic-bezier(0.4, 0, 0.2, 1), margin-top 300ms cubic-bezier(0.4, 0, 0.2, 1)',
      contentPadTransition:
        'padding-inline-start 300ms cubic-bezier(0.4, 0, 0.2, 1)',
      lineOpacityTransition: 'none',
      labelTransitionClassName: 'transition-[opacity,width,margin] duration-300'
    });
  });

  test('uses animated transitions when animation is allowed', () => {
    expect(
      resolveNestedLinksListTransitions({
        shouldAnimate: true
      }).isInstant
    ).toBe(false);
  });
});
