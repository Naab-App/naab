---
name: Fix popover mouse interaction
overview: Restore reliable mouse interaction in variable suggestions popovers inside dialogs while preserving keyboard behavior and RTL UI direction.
todos:
  - id: patch-floating-list-pointer-events
    content: Add pointer-events opt-in on FloatingList root so portaled dropdown receives mouse events in modal dialogs.
    status: pending
  - id: patch-selection-event-order
    content: Move row selection to mousedown and remove click-based selection to avoid blur/click race.
    status: pending
  - id: verify-both-dropdown-paths
    content: Validate mouse behavior for both main suggestions and toolbar follow-up dropdown.
    status: pending
  - id: lint-check
    content: Run lints for modified files and fix any introduced issues.
    status: pending
isProject: false
---

# Fix Variable Popover Mouse Interaction

## Root Cause

- `FloatingList` is portaled to `document.body` in [src/components/ui/variable-textarea.tsx](src/components/ui/variable-textarea.tsx).
- Dialogs are modal and disable outside pointer events via Radix, so body-level portaled content can become non-interactive unless explicitly opt-in.
- Current row interaction depends on click timing after blur; this can miss selection and break follow-up navigation.

## Implementation Steps

- Update `FloatingList` container in [src/components/ui/variable-textarea.tsx](src/components/ui/variable-textarea.tsx):
  - Add explicit pointer-event opt-in (`pointer-events-auto`) so mouse events target dropdown content while dialog is open.
  - Keep hidden-scrollbar and existing wheel handling intact.
- Stabilize row selection event flow in [src/components/ui/variable-textarea.tsx](src/components/ui/variable-textarea.tsx):
  - Select item on `onMouseDown` (with `preventDefault` + `stopPropagation`) to avoid blur/click race.
  - Remove selection logic from `onClick` to prevent double/late handling.
- Ensure both popover usages are covered:
  - Main variable suggestion dropdown (`vt.dropdown.isOpen`).
  - Toolbar follow-up dropdown (`vt.toolbarFollowUp.isOpen`).
- Keep RTL affordance already fixed (`rtl:rotate-180`) and verify no regressions.

## Verification

- In SMS dialog, open suggestions and confirm:
  - Mouse hover updates highlighted row.
  - Mouse click selects row reliably.
  - Clicking expandable row opens next-step list with mouse.
  - Keyboard arrows/Enter/Tab/Escape still work.
  - Dialog does not close when clicking inside suggestions.
- Run lint check for touched files.

