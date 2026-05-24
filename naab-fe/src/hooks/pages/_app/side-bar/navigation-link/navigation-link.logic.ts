import type { ChevronMotionTransition } from '@/@types/pages/_app/side-bar/navigation-links/navigation-link/expand-chevron';
import { normalizePathname } from '@/utils/core/pathname';

export const NAVIGATION_LINK_PRELOAD_DELAY_MS = 80;

const CHEVRON_EASE = [0.4, 0, 0.2, 1] as const;

export const CHEVRON_ROTATION_TRANSITION: ChevronMotionTransition = {
  duration: 0.3,
  ease: CHEVRON_EASE
};

export const CHEVRON_ROTATION_TRANSITION_INSTANT: ChevronMotionTransition = {
  duration: 0,
  ease: CHEVRON_EASE
};

export const CHEVRON_PRESENCE_TRANSITION = CHEVRON_ROTATION_TRANSITION;
export const CHEVRON_PRESENCE_TRANSITION_INSTANT =
  CHEVRON_ROTATION_TRANSITION_INSTANT;

export type NavigationLinkExpansionMode = 'toggle' | 'pathname';

interface NavigationLinkAnimationOptions {
  expansionMode: NavigationLinkExpansionMode;
  pathnameFromSidebar: boolean;
  shouldAnimateExpansion: boolean;
  hasSidebarOpenChanged: boolean;
}

export function resolveNavigationLinkShouldAnimate(
  options: NavigationLinkAnimationOptions
) {
  if (options.hasSidebarOpenChanged) {
    return true;
  }

  if (options.expansionMode === 'pathname' && !options.pathnameFromSidebar) {
    return false;
  }

  return options.shouldAnimateExpansion;
}

export function isExactPath(currentPathname: string, targetPathname: string) {
  return (
    normalizePathname(currentPathname) === normalizePathname(targetPathname)
  );
}

export function canHandleSidebarPointerNavigation(event: {
  button: number;
  metaKey: boolean;
  ctrlKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
}) {
  return (
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  );
}

export function resolveChevronRotation(isExpanded: boolean, isRtl: boolean) {
  if (isExpanded) {
    return 90;
  }

  return isRtl ? 180 : 0;
}
