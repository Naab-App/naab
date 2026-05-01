import { describe, expect, test } from 'bun:test';
import { resolveNestedLinksListTransitions } from '@/components/pages/_app/side-bar/navigation-links/navigation-link/nested-links-list';

describe('resolveNestedLinksListTransitions', () => {
  test('disables every nested link transition when animation is suppressed', () => {
    expect(
      resolveNestedLinksListTransitions({
        reduceMotion: false,
        shouldAnimate: false
      })
    ).toEqual({
      isInstant: true,
      rowTransition: 'none',
      gutterTransition: 'none',
      contentPadTransition: 'none',
      lineOpacityTransition: 'none',
      labelTransitionClassName: ''
    });
  });

  test('uses animated transitions when animation is allowed', () => {
    expect(
      resolveNestedLinksListTransitions({
        reduceMotion: false,
        shouldAnimate: true
      }).isInstant
    ).toBe(false);
  });
});
