# 404 Page Redesign — Design Spec

**Date:** 2026-05-01
**Topic:** Replace the existing animated `NotFound` component with a clean, image-led layout that matches a user-provided reference, adapted to Naab's design system.

## Goal

Improve the 404 page so it feels intentional and on-brand:

- Centered, image-led layout (a "404 stamp" image, supplied at `src/assets/core/not-found/404stamp.webp`).
- Title + description below the image.
- A single primary call-to-action: "Go to home".
- Adapted to Naab's typography, color tokens, and reusable `Button` component (no third-party fonts, no inline hex colors, no one-off button styling).

## Non-goals

- No copy/translation changes — the existing `errors.notFoundPage.{title,description,goHome}` keys stay as-is.
- No new `Button` variant.
- No re-introducing the previous component's heavy motion (floating teeth background, glitch digits, hero tooth SVG).
- No layout/route changes — `__root.tsx` continues to mount `<NotFound />` as the `notFoundComponent`.

## Reference

The user provided a reference HTML they "extremely like" and asked us to copy the structure but use our font/colors/components. Reference structure (paraphrased):

```
flex centered, min-h-screen, bg-background
  └─ container (text-center, gap-6, max-w-[500px], px-4)
       ├─ <img>  (500×500, mx-auto)
       ├─ stack (gap-4)
       │    ├─ <h1>  (large, friendly heading)
       │    └─ <p>   (medium, secondary text)
       └─ <button> (dark gradient, "Back to Home" + animated arrow icon)
```

We are keeping the **layout** and **proportions**, swapping the **image** for `404stamp.webp`, and adapting the **typography** and **button** to Naab's system.

## Design

### Layout

```
[ relative flex min-h-screen items-center justify-center bg-background-base px-4 ]
  └─ container (mx-auto, flex flex-col items-center text-center, max-w-[500px], gap-6)
       ├─ <img src={notFoundStamp}>            (mx-auto, w-full max-w-[500px], h-auto, draggable=false)
       ├─ <div> stack (flex flex-col gap-4)
       │    ├─ <h1>   text-[28px] sm:text-[32px], font-semibold,
       │    │         leading-[110%], tracking-[-0.56px], text-text-primary
       │    └─ <p>    text-[15px], font-medium,
       │              leading-[140%], tracking-[-0.15px], text-text-secondary
       └─ <Button variant="primary" prefixIcon={HouseIcon} onClick={goHome}>
              {t('errors.notFoundPage.goHome')}
          </Button>
```

### Decisions (and rationale)

1. **Replace, don't extend, the existing component.** The current `not-found.tsx` is large (~220 lines) and contains a `FloatingTeethBackground`, `HeroTooth`, `GlitchDigit`, and a `MOLAR_PATH` constant that won't be reused. Replacing keeps the new file small and focused.
2. **Use existing i18n keys.** `errors.notFoundPage.title|description|goHome` already exist in `ar.json` and `en.json` and read naturally for a 404 page. No translation work needed.
3. **Use `<Button variant="primary" prefixIcon={HouseIcon}>`** (per user's choice — option A in brainstorming).
   - Stays inside the design system — no custom CSS, no new variant.
   - The reference's dark gradient button + animated arrow are not reproduced; they don't fit Naab's palette/components and would require either inline styles (violating rules) or a new variant (out of scope).
4. **Subtle entry motion only** (per user's choice).
   - Wrap the inner stack in a single `motion.div` with a gentle fade + slight upward translate (~0.5s, `[0.22, 1, 0.36, 1]` easing — same easing curve already used in the project).
   - Image: small fade-in only (no float, no parallax).
   - Honors `prefers-reduced-motion` automatically because `src/styles.css` already neutralises animations under that media query.
5. **Typography & color use design tokens only.** No `font-mondwest`, no `font-af`, no `text-neutral-*`, no `var(--neutral-700)`. Use `text-text-primary` / `text-text-secondary` and the body font (Tajawal in RTL, Geist in LTR) inherited from `<body>`.
6. **No ARIA in our JSX.** Per global rule §2.3.
7. **`max-w-[500px]`** is allowed even though arbitrary values are usually avoided — it's the canonical container width from the reference and there is no `max-w-*` token that maps to it. This single arbitrary value is acceptable.
8. **Image handling** mirrors the existing `WaitlistScreenMock` pattern: `draggable={false}`, `decoding="async"`, with a `[-webkit-user-drag:none]` className for iOS Safari.

### Files touched

| File                                                | Change      | Notes                                                                                                                                            |
| --------------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `src/components/core/not-found.tsx`                 | **Rewrite** | Drop floating-teeth background, glitch digits, hero tooth SVG, `MOLAR_PATH`, all related helpers. Keep the named `export function NotFound() {}` |
| `src/@types/core/components/not-found.ts`           | **Delete**  | Defines `FloatingTooth` only — unused after rewrite.                                                                                             |
| `src/assets/core/not-found/404stamp.webp`           | _no change_ | Already in repo (61 KB).                                                                                                                         |
| `src/integrations/i18n/locales/{ar,en}.json`        | _no change_ | Existing keys are reused.                                                                                                                        |
| `src/routes/__root.tsx`                             | _no change_ | Still imports and renders `<NotFound />` as `notFoundComponent`.                                                                                 |

### Data flow & dependencies

- The component is purely presentational — no API calls, no Zustand state, no permissions check.
- One side effect: navigation on button click (`router.navigate({ to: '/' })`) using `useRouter()` from `@tanstack/react-router` (same as today).
- No new dependencies are added.

### Error handling

- Component cannot throw. The image import is static — Vite will fail the build at compile time if the asset is missing, so there is nothing to handle at runtime.
- The component is itself the global "not found" fallback rendered by the root route, so it must not be able to error; the rewrite is intentionally a single render path with no async work.

### Testing / validation

- No automated test framework exists in this repo (per `AGENTS.md`). Validation is:
  1. `bun run tsc` — must pass (0 type errors).
  2. `bun run lint` — must pass.
  3. `bun run format:check` — must pass (or `bun run format` to fix formatting).
  4. Manual verification: visit any unknown route in the dev server (e.g. `/this-page-does-not-exist`) and confirm:
     - Image renders centered with the "404stamp" stamp.
     - Title and description appear in Tajawal (Arabic) / Geist (English) using `text-text-primary` / `text-text-secondary`.
     - Primary blue button with house icon and "Go to home" / "العودة إلى الرئيسية" label.
     - Clicking the button navigates to `/`.
     - Subtle fade-in motion runs once on mount.
     - Page works in both RTL (Arabic) and LTR (English).
     - Page works in light and dark mode (image is on a transparent webp; verify it reads on `--background-base` in both themes — if contrast is poor in dark mode, we'll surface that during execution).

## Pseudocode for the new `not-found.tsx`

```tsx
import { HouseIcon } from '@phosphor-icons/react';
import { useRouter } from '@tanstack/react-router';
import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import notFoundStamp from '@/assets/core/not-found/404stamp.webp';
import { Button } from '@/components/ui/button';

export function NotFound() {
  const { t } = useTranslation();
  const router = useRouter();

  const handleGoHome = () => {
    void router.navigate({ to: '/' });
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background-base px-4">
      <motion.div
        className="mx-auto flex max-w-[500px] flex-col items-center gap-6 text-center"
        initial={{ y: 12, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      >
        <img
          src={notFoundStamp}
          alt=""
          draggable={false}
          decoding="async"
          className="mx-auto h-auto w-full max-w-[500px] select-none [-webkit-user-drag:none]"
        />
        <div className="flex flex-col gap-4">
          <h1 className="text-[28px] font-semibold leading-[110%] tracking-[-0.56px] text-text-primary sm:text-[32px]">
            {t('errors.notFoundPage.title')}
          </h1>
          <p className="text-[15px] font-medium leading-[140%] tracking-[-0.15px] text-text-secondary">
            {t('errors.notFoundPage.description')}
          </p>
        </div>
        <Button
          variant="primary"
          size="xl"
          prefixIcon={HouseIcon}
          onClick={handleGoHome}
        >
          {t('errors.notFoundPage.goHome')}
        </Button>
      </motion.div>
    </div>
  );
}
```

(Final file may differ in small ways during execution; this is the design intent.)

## Risks / open questions

- **Dark-mode contrast of the stamp image.** The webp is a "stamp" graphic. If it has dark ink on a transparent background it may not read on `--background-base: #0e0e0e` (dark mode). If it does fail contrast, we'll need a second asset or a wrapper background — flagging now, will verify at execution time.
- **Image weight on first paint.** The asset is 61 KB which is fine; the import is static so it's bundle-included. No further work needed.

## Acceptance criteria

- [ ] Visiting an unknown route shows the new layout (image, title, description, primary button) with no console errors.
- [ ] No `font-mondwest`, no `font-af`, no inline hex colors, no `aria-*` in the new file.
- [ ] `bun run tsc`, `bun run lint`, `bun run format:check` all pass.
- [ ] `src/@types/core/components/not-found.ts` is removed and no remaining import references it.
- [ ] Layout works in both RTL/LTR and both light/dark themes.
