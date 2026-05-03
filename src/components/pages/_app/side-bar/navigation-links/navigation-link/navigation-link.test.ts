import { describe, expect, test } from 'bun:test';
import { resolveNavigationLinkShouldAnimate } from '@/components/pages/_app/side-bar/navigation-links/navigation-link/navigation-link';

describe('resolveNavigationLinkShouldAnimate', () => {
  test('suppresses pathname expansion animation when navigation did not start from the sidebar', () => {
    expect(
      resolveNavigationLinkShouldAnimate({
        expansionMode: 'pathname',
        pathnameFromSidebar: false,
        shouldAnimateExpansion: true,
        hasSidebarOpenChanged: false
      })
    ).toBe(false);
  });

  test('allows animation during sidebar collapse or expand even for pathname-expanded links', () => {
    expect(
      resolveNavigationLinkShouldAnimate({
        expansionMode: 'pathname',
        pathnameFromSidebar: false,
        shouldAnimateExpansion: false,
        hasSidebarOpenChanged: true
      })
    ).toBe(true);
  });
});
