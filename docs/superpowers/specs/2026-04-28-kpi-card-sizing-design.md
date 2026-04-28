# KPI card sizing — design

**Date:** 2026-04-28  
**Status:** Approved design  
**Scope:** Frontend — dashboard KPI strip in `naab-fe`

## Goal

Avoid “broken” KPI cards at very narrow widths by enforcing a shared **minimum card width** that matches the narrowest layout where the title can still truncate with an ellipsis (`TruncateText`). Align the **two-card container breakpoint** with that minimum plus the KPI strip gap, so we do not lay out two columns when cards would violate the minimum readable width.

## Current state

- `KpiCard` uses `TruncateText` for the title and a horizontal header row (icon + title; optional change badge on `md+`).
- Cards sit in `ScrollableCardStrip`, which defines `[--kpi-gap]` (`0.375rem` on small screens, `1rem` from `md`).
- A fixed `min-w-[167px]` was used without documenting how it relates to typography and padding.

## Decision summary

1. **Derive minimum width from layout constants**, not runtime DOM measurement of full title strings (that would inflate width and suppress ellipsis incorrectly).
2. **Use TypeScript-named constants** (and a small derive helper module) documenting:
   - mobile horizontal padding (from `p-3` ⇒ 12px × 2 = 24px),
   - icon width (`size-5` ⇒ 20px),
   - icon/title gap (`gap-x-2` ⇒ 8px),
   - minimum readable title lane (**115px**).
3. **Sum ⇒ 167px** shared minimum for all KPI cards.
4. **Two-column breakpoint** when the scroll container (`@container`) is wide enough for two mins + one gap:
   - `2 × 167px + 6px` (mobile `--kpi-gap` `0.375rem`) = **340px** (replacing prior `336px`, which sat between “two illegible columns” and one column).
5. **Three-column breakpoint (`@[755px]`)**: unchanged unless manual QA shows cards are too cramped with badge/value; badge is desktop-only so mobile-derived math does not apply.

## Trade-offs

| Approach | Pros | Cons |
|----------|------|------|
| **Constants-derived min width + adjusted 2-col threshold** | Predictable; no ResizeObserver churn; aligns strip with truncation | Constants must stay in sync if padding/gaps change |
| **Runtime measurement of longest title per locale** | Adapts to copy | Heavy; fights ellipsis design; jitter on language switch |
| **CSS only, magic px** | Minimal code | Fragile and undocumented |

## Files

- Logic: `src/components/pages/_app/dashboard/kpi-cards-section/kpi-card/kpi-card-layout.ts` — exported constants/helpers.
- Presentation: `src/components/pages/_app/dashboard/kpi-cards-section/kpi-card/kpi-card.tsx` — applies `minWidth` from helpers; container breakpoints aligned with helpers (Tailwind `@[…px]`).

## Verification

- Run `bun run tsc` (or repo `check` script).
- Smoke: dashboard KPI strip near one column, threshold ~340px (`@container`), and English + RTL Arabic title truncation.
