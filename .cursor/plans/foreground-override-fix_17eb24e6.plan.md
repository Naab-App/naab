---
name: foreground-override-fix
overview: Fix foreground text override so mode changes are reflected immediately in preview and reliably persist on Save while respecting preview-until-save semantics.
todos:
  - id: stabilize-foreground-toggle
    content: Refactor foreground toggle handler to use latest override value and eliminate stale closure behavior during rapid clicks.
    status: pending
  - id: preserve-preview-save-semantics
    content: Keep immediate visual preview via form + applyPrimaryColor, but persist only through existing Save flow.
    status: pending
  - id: verify-ui-and-persistence
    content: Validate popover mode rendering and run lint checks on changed files.
    status: pending
isProject: false
---

# Fix Foreground Override Live Preview

## What’s Broken

- The foreground mode toggle in `[C:/Dev/dms/dms-fe/src/hooks/pages/_app/settings/color-picker-section.ts](C:/Dev/dms/dms-fe/src/hooks/pages/_app/settings/color-picker-section.ts)` computes the next mode from `props.foregroundOverride` inside a callback, which can lag during rapid toggles.
- Save/discard flow should remain form-driven (preview now, persist on Save), so we should **not** add immediate store persistence for this field.

## Implementation Plan

- Update the toggle logic in `[C:/Dev/dms/dms-fe/src/hooks/pages/_app/settings/color-picker-section.ts](C:/Dev/dms/dms-fe/src/hooks/pages/_app/settings/color-picker-section.ts)` to derive the next mode from the latest known value (not a potentially stale closure), so cycling `auto -> dark -> light` is deterministic even with rapid clicks.
- Keep preview behavior in `[C:/Dev/dms/dms-fe/src/hooks/pages/_app/settings/settings.ts](C:/Dev/dms/dms-fe/src/hooks/pages/_app/settings/settings.ts)`: `handleForegroundOverrideChange` should continue applying `applyPrimaryColor(currentColor, foregroundOverride)` immediately while only committing to persisted preferences through `handleSave`.
- Confirm data flow in `[C:/Dev/dms/dms-fe/src/components/pages/_app/settings/tab-appearance/color-picker-section/color-picker-section.tsx](C:/Dev/dms/dms-fe/src/components/pages/_app/settings/tab-appearance/color-picker-section/color-picker-section.tsx)` and `[C:/Dev/dms/dms-fe/src/components/pages/_app/settings/tab-appearance/color-picker-section/color-picker-popover.tsx](C:/Dev/dms/dms-fe/src/components/pages/_app/settings/tab-appearance/color-picker-section/color-picker-popover.tsx)` so UI indicators (swatch/tooltip state) always render the current mode.
- Run lint diagnostics on edited files and fix any issues introduced by the change.

## Verification

- In Appearance settings, click the foreground mode toggle repeatedly (including fast clicks): mode should reliably cycle `auto -> dark -> light` with no missed transitions.
- Verify immediate preview update: primary UI text color updates instantly as mode changes (before save).
- Verify Save persists mode: click Save, refresh page, mode remains selected.
- Verify Discard/Cancel reverts mode back to prior saved value when changes are not saved.

