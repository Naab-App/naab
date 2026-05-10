---
name: Lazy Loading Fix
overview: Improve perceived startup/navigation performance by loading only the active route and visible UI first, then warming the rest of the app in the background for cache coverage.
todos:
  - id: deferred-dialog-pattern
    content: Create a small open-gated lazy rendering helper for dialogs and optional UI chunks.
    status: pending
  - id: convert-dialogs
    content: Convert high-impact always-rendered lazy dialogs to render only when open or intentionally preloaded.
    status: pending
  - id: warmup-priority
    content: Review and refine route/module warmup ordering so active route wins and full-app cache still happens in idle time.
    status: pending
  - id: auto-code-splitting-test
    content: Experiment with TanStack Router auto code splitting and keep it only if chunking improves cleanly.
    status: pending
  - id: entry-leaks
    content: Investigate entry bundle leaks such as route Zod schemas and other static imports.
    status: pending
  - id: verify-performance
    content: Build with analysis, inspect network requests, smoke test converted pages, and run type/check commands.
    status: pending
isProject: false
---

# Lazy Loading Execution Plan

## Goal
Prioritize the current page's route chunk and visible shell first, then cache the rest of the app after first paint/idle. The main fix is to make lazy dialogs truly lazy: define/import them lazily, but only render them when open or when there is clear user intent.

## Current Findings
- Route pages already use TanStack Router `lazyRouteComponent` in files like [c:/Dev/Naab/naab-fe/src/routes/_app/dashboard.tsx](c:/Dev/Naab/naab-fe/src/routes/_app/dashboard.tsx).
- The app already warms all route chunks after first paint in [c:/Dev/Naab/naab-fe/src/main.tsx](c:/Dev/Naab/naab-fe/src/main.tsx): `warmRouteChunks()` then `warmBackgroundModules()`.
- [c:/Dev/Naab/naab-fe/vite.config.ts](c:/Dev/Naab/naab-fe/vite.config.ts) has TanStack Router `autoCodeSplitting: false`, so splitting depends on manual discipline.
- Many lazy dialogs are rendered unconditionally, e.g. [c:/Dev/Naab/naab-fe/src/pages/_app/settings.tsx](c:/Dev/Naab/naab-fe/src/pages/_app/settings.tsx), which causes their chunks to load during page render even when closed.

## Proposed Loading Model

```mermaid
flowchart TD
  appStart[App Start] --> shell[Minimal Root Providers And Shell]
  shell --> activeRoute[Load Active Route Chunk]
  activeRoute --> firstPaint[First Useful Paint]
  firstPaint --> idleWarmup[Idle Background Warmup]
  idleWarmup --> routeChunks[Warm Other Route Chunks]
  idleWarmup --> heavyOptional[Warm Heavy Optional Modules]
  userIntent[User Intent] --> lazyDialog[Load Dialog Or Drawer Chunk]
  lazyDialog --> cacheHit[Future Opens Use Cache]
```

## Phase 1: Add A Reusable Deferred Dialog Pattern
Create a small utility/component for open-gated lazy rendering, likely under [c:/Dev/Naab/naab-fe/src/components/common](c:/Dev/Naab/naab-fe/src/components/common) or [c:/Dev/Naab/naab-fe/src/components/dialogts/common](c:/Dev/Naab/naab-fe/src/components/dialogts/common).

It should support:
- `isOpen`: only render the lazy component when open.
- `preload`: optional preload function for hover/focus/click intent.
- `keepMountedAfterOpen`: optional, so once a dialog loads it can stay cached/mounted if needed.
- `fallback={null}` by default, matching current dialog behavior.

Avoid making this too abstract. It should solve the current repeated pattern without changing dialog APIs.

## Phase 2: Convert Closed Dialogs From Always Rendered To Open-Gated
Target the highest-impact always-rendered lazy dialogs first:
- [c:/Dev/Naab/naab-fe/src/pages/_app/settings.tsx](c:/Dev/Naab/naab-fe/src/pages/_app/settings.tsx)
- [c:/Dev/Naab/naab-fe/src/pages/_app/patient-detail.tsx](c:/Dev/Naab/naab-fe/src/pages/_app/patient-detail.tsx)
- [c:/Dev/Naab/naab-fe/src/pages/_app/staff.tsx](c:/Dev/Naab/naab-fe/src/pages/_app/staff.tsx)
- [c:/Dev/Naab/naab-fe/src/pages/_app/sales.tsx](c:/Dev/Naab/naab-fe/src/pages/_app/sales.tsx)
- [c:/Dev/Naab/naab-fe/src/pages/_app/dashboard.tsx](c:/Dev/Naab/naab-fe/src/pages/_app/dashboard.tsx)
- [c:/Dev/Naab/naab-fe/src/components/core/layout.tsx](c:/Dev/Naab/naab-fe/src/components/core/layout.tsx)
- [c:/Dev/Naab/naab-fe/src/components/core/root-providers.tsx](c:/Dev/Naab/naab-fe/src/components/core/root-providers.tsx)
- [c:/Dev/Naab/naab-fe/src/components/pages/_app/side-bar/upgrade-reminder.tsx](c:/Dev/Naab/naab-fe/src/components/pages/_app/side-bar/upgrade-reminder.tsx)

For each file:
- Keep the existing `lazy(() => import(...))` dynamic import.
- Derive `isOpen` from the existing dialog hook/store.
- Render the lazy component only when `isOpen` is true, or when it has already been opened and should remain mounted.
- Add preload on intent where natural, for example action button hover/focus before opening a dialog.

## Phase 3: Preserve Current-Page Priority And Whole-App Cache Warmup
Keep the existing route warmup in [c:/Dev/Naab/naab-fe/src/main.tsx](c:/Dev/Naab/naab-fe/src/main.tsx), but refine it if needed:
- Ensure current active route IDs are skipped before warming other route chunks.
- Keep warming sequential/idle-based so it does not compete with first paint.
- Consider delaying very heavy warmups like `@react-pdf/renderer`, `sparkles`, and large PDF components until after route chunks, idle time, or network conditions allow.

Do not eagerly render hidden UI just to cache it. Use dynamic import warmup or service worker asset caching instead.

## Phase 4: Evaluate TanStack Router Auto Code Splitting
Test changing [c:/Dev/Naab/naab-fe/vite.config.ts](c:/Dev/Naab/naab-fe/vite.config.ts) from `autoCodeSplitting: false` to `true` on a branch.

Acceptance criteria before keeping it:
- Generated routes still work.
- Existing `lazyRouteComponent` route files do not produce worse chunking or duplicate route chunks.
- Build output confirms route page chunks are still split.

If it causes churn or duplicate behavior, keep manual `lazyRouteComponent` and document the route-file rule: route files must stay critical-only.

## Phase 5: Reduce Entry Bundle Leaks
Investigate entry-bundle modules from the build report and address the obvious leaks:
- Zod appears in the entry path through route `validateSearch` schemas. Consider replacing simple route search schemas with lightweight validators or moving validation into code-split route/page logic where safe.
- Keep shared shell imports honest: sidebar/header/core providers are allowed in the entry path, but page-specific or dialog-specific modules are not.

## Verification
After implementation:
- Run `bun run build` with `VITE_ANALYZE=true` and compare the entry chunk, current route chunk, and major async chunks.
- Confirm closed dialogs do not request their chunks on initial page load in the browser Network panel.
- Smoke test opening converted dialogs to verify the first open works and subsequent opens are cached.
- Test dashboard, settings, patient detail, sales, staff, and auth routes.
- Run the repo check command if reasonable: `bun run check` or at least `bun run tsc` if full checks are slow.

## Success Criteria
- Current route and visible shell render before optional dialogs/managers load.
- Closed dialogs no longer fetch chunks during initial page render.
- Background route warmup still caches the rest of the app after first paint.
- No route behavior, dialog behavior, or asset reload recovery regressions.