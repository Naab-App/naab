---
name: theme-transition-sync
overview: Make theme switching visually atomic so the sidebar, main content, and overlay layers transition together instead of lagging independently. Keep the existing fade animation while removing sidebar-specific color drift.
todos:
  - id: atomic-theme-toggle
    content: Wrap View Transition class toggle in withoutTransitions in apply-preferences.ts
    status: pending
  - id: sidebar-transition-scope
    content: Replace sidebar transition-all usage with scoped non-color transitions
    status: pending
  - id: theme-sync-validation
    content: Verify use-theme-sync and ThemeProvider do not cause visible second class update
    status: pending
  - id: manual-sync-regression
    content: Run manual sync checks across desktop/mobile/sidebar states and overlay layers
    status: pending
isProject: false
---

# Synchronize Theme Switch Animation

## Goal

Ensure theme changes are applied in one synchronized visual step so the sidebar no longer appears detached from the rest of the UI.

## Current desync points

- Theme switching uses View Transition in `[src/utils/common/apply-preferences.ts](src/utils/common/apply-preferences.ts)`, but the class toggle runs without transition suppression in the View Transition callback.
- Sidebar surfaces still use broad transitions like `transition-all duration-300` (e.g. `[src/components/pages/_app/side-bar/sidebar.tsx](src/components/pages/_app/side-bar/sidebar.tsx)`, `[src/components/pages/_app/side-bar/clinic-switcher.tsx](src/components/pages/_app/side-bar/clinic-switcher.tsx)`, `[src/components/pages/_app/side-bar/global-search.tsx](src/components/pages/_app/side-bar/global-search.tsx)`, `[src/components/pages/_app/side-bar/sidebar-header.tsx](src/components/pages/_app/side-bar/sidebar-header.tsx)`, `[src/components/pages/_app/side-bar/navigation-links/navigation-link.tsx](src/components/pages/_app/side-bar/navigation-links/navigation-link.tsx)`).

## Implementation plan

1. Make theme class application atomic during View Transition.
  - Update `[src/utils/common/apply-preferences.ts](src/utils/common/apply-preferences.ts)` so `document.startViewTransition(() => ...)` wraps the class toggle with `withoutTransitions(...)`.
  - Keep the existing root fade timing (`THEME_FADE_DURATION_MS`) and fallback behavior.
  - Expected effect: the “new” snapshot is captured after all color variables have settled, preventing partial sidebar repaint.
2. Remove theme-sensitive `transition-all` drift from sidebar UI.
  - Replace `transition-all` with scoped transitions for layout-only properties where needed (width/opacity/transform), while avoiding color/background interpolation during theme switches.
  - Apply to the sidebar shell and sidebar subcomponents in:
    - `[src/components/pages/_app/side-bar/sidebar.tsx](src/components/pages/_app/side-bar/sidebar.tsx)`
    - `[src/components/pages/_app/side-bar/clinic-switcher.tsx](src/components/pages/_app/side-bar/clinic-switcher.tsx)`
    - `[src/components/pages/_app/side-bar/global-search.tsx](src/components/pages/_app/side-bar/global-search.tsx)`
    - `[src/components/pages/_app/side-bar/sidebar-header.tsx](src/components/pages/_app/side-bar/sidebar-header.tsx)`
    - `[src/components/pages/_app/side-bar/navigation-links/navigation-link.tsx](src/components/pages/_app/side-bar/navigation-links/navigation-link.tsx)`
3. Verify theme sync path does not introduce second visual write.
  - Validate interaction between `[src/hooks/core/use-theme-sync.ts](src/hooks/core/use-theme-sync.ts)` and `[src/components/core/root-providers.tsx](src/components/core/root-providers.tsx)` to ensure no extra post-transition class flip is visible.
  - Keep behavior unchanged unless testing shows a double-apply; only then apply a minimal guard-level adjustment.
4. Regression checks.
  - Manual test matrix:
    - Theme toggle from Settings appearance page.
    - Theme toggle via `Ctrl+M` shortcut.
    - Sidebar open and collapsed states.
    - Mobile sidebar open/closed.
    - With overlay/portal UI visible (dialog/popover/toast).
  - Validate that sidebar and content fade in lockstep, with no trailing color shift.

## Visual flow target

```mermaid
flowchart LR
userAction["ThemeToggleAction"] --> applyTheme["applyThemeMode()"]
applyTheme --> vt["startViewTransition()"]
vt --> atomicToggle["withoutTransitions + html.dark toggle"]
atomicToggle --> stableSnapshot["Stable new snapshot"]
stableSnapshot --> rootFade["Root fade 200ms"]
rootFade --> syncedUi["Sidebar + Main + Overlays in sync"]
```



