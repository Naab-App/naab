---
name: dark-mode badge colors
overview: Adjust doctor-view draggable event badge colors to use darker, less harsh tints in dark mode while preserving existing light-mode visuals and non-doctor badge behavior.
todos:
  - id: identify-theme-source
    content: Add reliable light/dark theme detection in month-event-badge color computation
    status: pending
  - id: compute-dark-palette
    content: Implement dark-mode doctor badge palette with muted background/border tones
    status: pending
  - id: apply-both-variants
    content: Apply the new palette to both default and month-cell doctor badge style paths
    status: pending
  - id: validate-doctor-dnd-view
    content: Verify doctor-view draggable badges and drag overlay visuals in dark mode
    status: pending
  - id: lint-check
    content: Run lint diagnostics on touched files and resolve introduced issues
    status: pending
isProject: false
---

# Dark Mode Doctor Badge Tuning

## Goal

Make doctor-colored draggable event badges in dark mode visually softer (less bright) while keeping light mode and non-doctor badge behavior unchanged.

## Scope

- Update color computation in [month-event-badge.tsx](C:/Dev/dms/dms-fe/src/components/common/big-calendar/shared/month-event-badge.tsx), which is used by draggable badges in doctor view and drag overlay.
- Keep [draggable-event-badge.tsx](C:/Dev/dms/dms-fe/src/components/common/big-calendar/dnd/draggable-event-badge.tsx) unchanged (it only wraps rendering and DnD behavior).
- No API/schema/i18n changes.

## Implementation Plan

1. In [month-event-badge.tsx](C:/Dev/dms/dms-fe/src/components/common/big-calendar/shared/month-event-badge.tsx), replace the single light-only tint approach (`lightenHex(..., 0.88/0.8/0.7/0.5)`) with theme-aware color tokens for doctor-colored badges.
2. Read the active theme (resolved light/dark) in this component and compute a doctor badge palette per theme:
  - Light mode: keep the current visual behavior (near existing tint ratios).
  - Dark mode: use darker/muted tints for background and borders to avoid bright pastel blocks.
3. Apply those computed colors consistently in both badge render branches in this file:
  - default badge variant (doctor timeline badges)
  - month-cell variant (shared component path)
4. Leave late badges and non-doctor fallback badges unchanged.
5. Verify drag behavior visuals in doctor view (including drag overlay badge) since both render this component.
6. Run lints for touched files and fix any introduced issues.

## Notes

- If desired later, a follow-up can also tune raw `doctor.color` accents in [doctor-header-row.tsx](C:/Dev/dms/dms-fe/src/components/common/big-calendar/views/doctor-view/doctor-header-row.tsx) and [calendar-doctor-view.tsx](C:/Dev/dms/dms-fe/src/components/common/big-calendar/views/doctor-view/calendar-doctor-view.tsx), but this plan intentionally targets only draggable/event badges per request.

