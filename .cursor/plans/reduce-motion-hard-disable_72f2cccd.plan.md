---
name: reduce-motion-hard-disable
overview: Eliminate all popover/dialog/command-palette motion effects when reduce motion is enabled, including blur, transforms, fades, and transition timing.
todos:
  - id: motion-flag-wiring
    content: Add reduced-motion flag derivation in dynamic-popover/dialog/command-palette/sheet using user preference (and system reduced motion where appropriate).
    status: pending
  - id: dynamic-popover-reduced
    content: Introduce reduced animation variants/transitions in dynamic-popover to remove blur, transforms, and timed transitions.
    status: pending
  - id: dialog-reduced
    content: Conditionally disable dialog keyframe classes, blur layers, and loading motion timing under reduced mode.
    status: pending
  - id: command-palette-reduced
    content: Make command palette overlay/content instant and non-blurred; disable swipe motion in reduced mode.
    status: pending
  - id: sheet-reduced
    content: Apply reduced-mode no-motion/no-blur/no-swipe behavior in shared sheet primitive and verify mobile dialog/popover paths.
    status: pending
  - id: verify-and-lint
    content: Validate behavior manually for ON/OFF reduce motion and run lints for changed files.
    status: pending
isProject: false
---

# Remove All Motion In Reduced Mode

## Goal

When reduced motion is enabled, make `dynamic-popover`, `dialog`, and command palette render/change state instantly with no animated movement, no fade timing, no blur transitions, and no swipe motion.

## Current Motion Sources (to neutralize)

- `[C:/Dev/dms/dms-fe/src/components/ui/dynamic-popover.tsx](C:/Dev/dms/dms-fe/src/components/ui/dynamic-popover.tsx)` uses `CONTENT_VARIANTS` with `x` and `filter: blur(...)`, plus timed container/content transitions.
- `[C:/Dev/dms/dms-fe/src/components/ui/dialog.tsx](C:/Dev/dms/dms-fe/src/components/ui/dialog.tsx)` uses Radix state animation classes (`dialog-overlay-enter/exit`, `dialog-content-enter/exit`), blur overlays, and `LOADING_ANIMATION` with motion opacity timing.
- `[C:/Dev/dms/dms-fe/src/components/core/command-palette/layout.tsx](C:/Dev/dms/dms-fe/src/components/core/command-palette/layout.tsx)` uses `motion.div` overlay/content transitions (opacity/scale/y) and `backdrop-blur-[2px]`.
- `[C:/Dev/dms/dms-fe/src/components/ui/sheet.tsx](C:/Dev/dms/dms-fe/src/components/ui/sheet.tsx)` powers mobile dialog/popover paths with overlay/content animations and swipe drag motion.

## Implementation Plan

- Wire a consistent runtime flag in each target component:
  - Use `useUserPreferencesStore((s) => s.appearance.reduceMotion)`.
  - Combine with Motion’s system signal (`useReducedMotion`) where needed to match existing app patterns.
  - Derive `shouldReduceMotion = appReduceMotion || systemReducedMotion`.
- Update `dynamic-popover` motion definitions:
  - Add reduced variants that remove `x` and `filter` blur entirely.
  - Use instant transitions (`duration: 0`) for container and panel in reduced mode.
  - Remove enter/exit y-offset behavior in reduced mode so position/layout updates are immediate.
- Update dialog behavior for reduced mode:
  - Conditionally remove Radix `animate-[dialog-*]` classnames when `shouldReduceMotion` is true.
  - Disable blur on overlay/loading layers in reduced mode (switch blur class off).
  - Make `LOADING_ANIMATION` instant in reduced mode.
  - Ensure mobile dialog path inherits the same no-motion behavior via `SheetContent` updates.
- Update command palette layout:
  - Add reduced-mode overlay/content animation configs with no transform/fade timing.
  - Conditionally disable `backdrop-blur-[2px]`.
  - Disable swipe-to-dismiss motion when reduced mode is active.
- Update shared `sheet` motion behavior (used by dynamic-popover mobile + mobile dialogs):
  - Add reduced-mode animation configs for overlay/content (instant, no travel).
  - Disable blur class in reduced mode.
  - Disable swipe-drag motion when reduced mode is active.

## Verification

- With reduce motion ON:
  - Open/close dynamic popover (desktop + mobile): no slide/fade/blur/resize easing.
  - Open/close dialogs (desktop + mobile): no overlay/content keyframe animation, no loading fade motion, no blur transition.
  - Open/close command palette (desktop + mobile): appears/disappears instantly, no blur, no motion drag.
- With reduce motion OFF:
  - Existing animations still work as before.
- Run lint diagnostics for edited files and resolve any new issues.

## Notes

- Keep the change scoped to the requested components and their shared mobile primitive (`sheet`) rather than adding broad global CSS overrides, to avoid accidental regressions in unrelated UI.

