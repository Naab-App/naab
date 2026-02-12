---
name: mobile-header-search
overview: Add a mobile-only search button to the app header that opens the existing command palette dialog, replacing the old mobile sidebar trigger behavior that was removed.
todos:
  - id: add-mobile-search-trigger
    content: Add mobile-only search button in app header next to mobile menu action
    status: pending
  - id: wire-command-palette-open
    content: Hook button click to open command palette dialog via dialogs store action
    status: pending
  - id: verify-mobile-only-behavior
    content: Validate visibility and behavior across mobile/desktop breakpoints and lint
    status: pending
isProject: false
---

# Mobile Header Search Trigger

## Goal

Restore quick global search access on mobile by adding a header button that opens the existing command palette dialog (`commandPalette`), while keeping desktop behavior unchanged.

## Target Files

- [C:/Dev/dms/dms-fe/src/components/core/app-header.tsx](C:/Dev/dms/dms-fe/src/components/core/app-header.tsx)
- (Reuse only, no edits expected) [C:/Dev/dms/dms-fe/src/components/pages/_app/side-bar/global-search.tsx](C:/Dev/dms/dms-fe/src/components/pages/_app/side-bar/global-search.tsx)

## Implementation Steps

1. In `app-header.tsx`, add a mobile-only search trigger button beside the existing mobile menu button in the left header actions.
2. Reuse the same dialog action used by global search (`open('commandPalette')`) by introducing a dedicated handler in `AppHeader` (similar pattern to `openMobileSidebar`).
3. Match existing header action button styling (`variant="ghost"`, `size="equal"`, mobile visibility classes) and use a search icon so the control visually fits the current header action set.
4. Reuse an existing translation key for accessibility label (prefer `sidebar.globalSearch.ariaLabel` to keep wording consistent with previous sidebar global search behavior).

## Verification

- Mobile viewport (`< md`):
  - Search button is visible in header.
  - Tapping it opens `CommandPalette`.
  - Existing mobile menu button still opens the mobile sidebar.
- Desktop viewport (`>= md`):
  - New search button is hidden.
  - Existing desktop sidebar global search remains unchanged.
- Run lint checks for edited file(s) and confirm no regressions.

## Notes

- No command palette internals should be changed; only wire an additional mobile entry point in header.

