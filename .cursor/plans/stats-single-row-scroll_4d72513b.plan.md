---
name: stats-single-row-scroll
overview: Switch Sales and Clinic stats cards to an always-single-row horizontal layout with hidden scrollbar, and remove breakpoint-based card hiding/reduction so all cards remain accessible via scroll.
todos:
  - id: unhide-stats-sections
    content: Make Sales and Clinic page wrappers render stats sections on all breakpoints (remove mobile hiding).
    status: pending
  - id: sales-single-row-scroll
    content: Refactor Sales stats container/wrappers to single-row overflow scroll with hidden scrollbar and remove hidden-card breakpoint logic.
    status: pending
  - id: clinic-single-row-scroll
    content: Refactor Clinic stats container/wrappers to single-row overflow scroll with hidden scrollbar and remove last-card hiding logic.
    status: pending
  - id: validate-responsive-behavior
    content: Check responsive behavior and lint for modified files to ensure one-row scroll works without regressions.
    status: pending
isProject: false
---

# Single-Row Scrollable Stats Cards

## Scope

Implement one-row horizontal scrolling (no visible scrollbar) for both stats sections, and stop reducing/hiding cards at narrower widths.

Files to change:

- [C:/Dev/dms/dms-fe/src/components/pages/_app/sales/sales-stats-section/sales-stats-section.tsx](C:/Dev/dms/dms-fe/src/components/pages/_app/sales/sales-stats-section/sales-stats-section.tsx)
- [C:/Dev/dms/dms-fe/src/components/pages/_app/clinic/clinic-stats-section.tsx](C:/Dev/dms/dms-fe/src/components/pages/_app/clinic/clinic-stats-section.tsx)
- [C:/Dev/dms/dms-fe/src/pages/_app/sales.tsx](C:/Dev/dms/dms-fe/src/pages/_app/sales.tsx)
- [C:/Dev/dms/dms-fe/src/pages/_app/clinic.tsx](C:/Dev/dms/dms-fe/src/pages/_app/clinic.tsx)

## Implementation Steps

- Update page-level wrappers in `sales.tsx` and `clinic.tsx` to stop hiding stats below `md` (`hidden md:flex`), so the sections render on all sizes.
- In both stats section components, replace wrapping layout classes (`md:flex-wrap`) with a single-row container (`flex-nowrap`) and enable horizontal overflow with hidden scrollbar using existing utility class `hide-scrollbar`.
- Remove card reduction/hiding logic:
  - Sales: remove `index > 1 ? 'hidden ... xl:flex' : ...` so every card always renders.
  - Clinic: remove last-card hiding (`index === clinic.cards.length - 1 && 'hidden md:contents'`) so every card always renders.
- Replace `contents`/responsive wrappers with explicit non-shrinking card item wrappers (e.g., `flex-shrink-0` + a consistent `min-w-*`) so cards keep minimum width and overflow horizontally instead of wrapping.
- Keep exactly one row across breakpoints by avoiding `flex-wrap` everywhere in these two sections.

## Validation

- Verify on small and medium widths that cards are in one row, scroll horizontally, and no scrollbar is shown.
- Verify on larger widths that layout stays one row and scroll only appears when needed.
- Verify all Sales cards (including previously `xl`-only) and all Clinic cards (including previously hidden last card) are reachable.
- Run lint diagnostics for touched files and resolve any introduced issues.

