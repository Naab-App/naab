# 404 Page Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the heavy animated `NotFound` component with a clean, image-led layout (`404stamp.webp` + title + description + primary CTA) that uses Naab's design tokens and reusable `Button`.

**Architecture:** Single presentational component, no state, no async work. One static image import, one TanStack Router navigation handler, one Framer Motion entry transition. The `FloatingTooth` type used only by the old component becomes unused and is deleted in a separate task.

**Tech Stack:** React 19, TanStack Router (`useRouter`), `motion/react` (entry animation only), `react-i18next` (existing keys), `@phosphor-icons/react` (`HouseIcon`), Tailwind v4 (design tokens).

**Reference spec:** `docs/superpowers/specs/2026-05-01-not-found-redesign-design.md`

**Commit policy:** Per `tone_and_style`, commits are NOT auto-created. The "Commit" step in each task is **optional** and should only run if the user explicitly asks. Otherwise stop after the verification step.

---

## File map

| File                                                   | Action     | Notes                                                                                            |
| ------------------------------------------------------ | ---------- | ------------------------------------------------------------------------------------------------ |
| `src/components/core/not-found.tsx`                    | **Rewrite** | Reduce ~220 lines → ~40 lines. Drop `FloatingTeethBackground`, `HeroTooth`, `GlitchDigit`, `MOLAR_PATH`, `ToothSvg`, `generateTeeth`, `useId`, `useEffect`, `useState`, `useCallback`, `useMemo` imports. Keep named export `NotFound`. |
| `src/@types/core/components/not-found.ts`              | **Delete** | Defines `FloatingTooth` only — last consumer is removed in Task 1.                              |
| `src/assets/core/not-found/404stamp.webp`              | _no change_ | Already in repo (61 KB).                                                                        |
| `src/integrations/i18n/locales/{ar,en}.json`           | _no change_ | Reuses `errors.notFoundPage.{title,description,goHome}`.                                        |
| `src/routes/__root.tsx`                                | _no change_ | Continues to import and render `<NotFound />` as `notFoundComponent`.                           |

---

## Task 1: Rewrite the `NotFound` component

**Files:**
- Modify: `src/components/core/not-found.tsx` (full rewrite of all 222 lines)

- [ ] **Step 1: Replace the entire file contents**

Replace `src/components/core/not-found.tsx` with this code:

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

Notes for the implementer:
- The image uses `alt=""` because the title text immediately below conveys the same meaning — the image is decorative. Empty `alt` is correct HTML for decorative images and is **not** an ARIA attribute (so it does not violate global rule §2.3).
- `max-w-[500px]` is intentional and acceptable for this single layout — there is no equivalent `max-w-*` token. Do not introduce a new token.
- `text-[28px]`, `text-[15px]`, `tracking-[-0.56px]`, `tracking-[-0.15px]` mirror the reference. They're arbitrary but specific to this page; do not extract them into utilities.
- `[-webkit-user-drag:none]` is intentional and matches the existing `WaitlistScreenMock` image pattern.
- The motion wrapper covers the whole stack so the image fades in with the rest. No per-element animation is needed.

- [ ] **Step 2: Verify TypeScript compiles**

Run: `bun run tsc`
Expected: Exit code 0, no errors. (If errors mention `FloatingTooth` being unused, ignore — Task 2 deletes that file.)

- [ ] **Step 3: Verify lint passes**

Run: `bun run lint`
Expected: Exit code 0, no warnings/errors in `src/components/core/not-found.tsx`. Pre-existing warnings elsewhere are out of scope.

- [ ] **Step 4: Verify formatting passes (or auto-fix)**

Run: `bun run format:check`
- If exit code 0: done.
- If non-zero and the only failing file is `src/components/core/not-found.tsx`, run: `bun run format` and re-run `bun run format:check` to confirm.
- If other files are flagged: leave them alone (pre-existing drift documented in `AGENTS.md`).

- [ ] **Step 5: (Optional, only if user asks) Commit**

```bash
git add src/components/core/not-found.tsx
git commit -m "$(cat <<'EOF'
Redesign 404 page with stamp image and primary CTA
EOF
)"
```

---

## Task 2: Delete the unused `FloatingTooth` type file

**Files:**
- Delete: `src/@types/core/components/not-found.ts`

This task depends on Task 1 being complete (so the only consumer of `FloatingTooth` is gone).

- [ ] **Step 1: Verify no remaining consumers**

Search the entire `src/` tree for any reference to the file:

Run (PowerShell): `rg "@/@types/core/components/not-found" src/`
Expected: No matches. If any match exists, **stop** — Task 1 was incomplete or another consumer was missed; investigate before deleting.

- [ ] **Step 2: Delete the file**

Use the file deletion tool to delete `src/@types/core/components/not-found.ts`.

- [ ] **Step 3: Verify TypeScript still compiles**

Run: `bun run tsc`
Expected: Exit code 0, no errors.

- [ ] **Step 4: (Optional, only if user asks) Commit**

```bash
git add src/@types/core/components/not-found.ts
git commit -m "$(cat <<'EOF'
Remove unused FloatingTooth type after 404 page redesign
EOF
)"
```

---

## Task 3: Manual visual verification

**Files:** none

This task is the canonical "did the change actually work" check. There is no test framework in this repo (per `AGENTS.md`).

- [ ] **Step 1: Ensure the dev server is running**

Check the terminals folder first; do not spawn a duplicate. If no dev server is running, start one:

Run (background): `bun run dev`
Expected: server listening on `http://localhost:3000`. Wait for the `Local:` line in the output.

- [ ] **Step 2: Light-mode, English (LTR) verification**

Open `http://localhost:3000/this-route-does-not-exist` in a browser (or via the chrome-devtools MCP if available).
Expected to see, in order from top to bottom, centered horizontally and vertically:
1. The 404 stamp image (rendered at up to 500×500, scaled to viewport).
2. Heading: "Page not found" in `text-text-primary`, semibold, ~28–32 px.
3. Description: "The page you're looking for doesn't exist or may have been moved." in `text-text-secondary`, 15 px.
4. Primary blue button with house icon and label "Go to home".

Also confirm:
- Subtle fade + slight upward translate runs once on mount, then settles.
- No console errors in DevTools.

- [ ] **Step 3: Dark-mode verification (RISK CHECK)**

Toggle dark mode (settings → appearance, or whatever the app's switch is — look for `.dark` class on `<html>` in DevTools).
Expected: same layout, same readability.

**If the stamp image has poor contrast on `--background-base: #0e0e0e`** (it appears washed out, invisible, or gives a "dark blob on dark bg" effect):
- Stop here.
- Do **not** commit.
- Report the issue back to the user with a screenshot if possible.
- Two possible fixes for the user to choose between (both are out of scope for this plan, would require a follow-up):
  - (a) Provide a second asset (e.g. `404stamp-dark.webp`) and switch via `useTheme()` / dark-mode-aware `<picture>` element.
  - (b) Wrap the image in a light-colored panel (`bg-background-overlay` or similar) so the stamp always sits on a light background.

If contrast is fine, continue.

- [ ] **Step 4: Arabic (RTL) verification**

Switch app language to Arabic (the app's language switcher; usually in the user menu).
Expected:
- Heading: "الصفحة غير موجودة" in Tajawal font.
- Description: "الصفحة التي تبحث عنها غير موجودة أو قد تم نقلها." in Tajawal.
- Button label: "العودة إلى الرئيسية", icon position adapts naturally (the Button component handles direction internally).
- Layout is still centered and the image still mirrors correctly (it's just an `<img>`, no directional logic, so this should "just work").

- [ ] **Step 5: Navigation verification**

Click the "Go to home" / "العودة إلى الرئيسية" button.
Expected: app navigates to `/` (the root route). If user is authenticated this should land on the dashboard; if unauthenticated, on the sign-in page. Either is acceptable — the button only triggers navigation, the destination is determined by route guards which are out of scope.

---

## Self-review

**1. Spec coverage:**
- "Replace `not-found.tsx`" → Task 1 ✅
- "Delete `@types/core/components/not-found.ts`" → Task 2 ✅
- "Use `404stamp.webp`" → Task 1, image import ✅
- "Existing i18n keys" → Task 1, three `t(...)` calls ✅
- "`Button variant='primary'` with `HouseIcon` prefix" → Task 1, exact JSX ✅
- "Subtle fade-in only" → Task 1, single `motion.div` wrapper with `[0.22, 1, 0.36, 1]` easing ✅
- "Tokens only — no `font-mondwest` / `font-af` / inline hex / ARIA" → Task 1 code uses only design tokens; lint check in Task 1.3 catches violations ✅
- "RTL/LTR + light/dark validation" → Task 3 ✅
- "Dark-mode contrast risk" → Task 3 step 3 explicitly handles this ✅
- "`bun run tsc` / `lint` / `format:check` all pass" → Task 1 steps 2–4 ✅

**2. Placeholder scan:** No "TBD", no "TODO", no "implement later". Every code-touching step contains the actual code. The optional dark-mode fallback in Task 3 is intentionally a follow-up suggestion, not a placeholder for this plan.

**3. Type/identifier consistency:** Component name `NotFound` is consistent across spec, plan, and `__root.tsx` consumer. Asset import name `notFoundStamp` is used consistently in the single place it appears. Translation keys are spelled identically to the existing JSON files.

No issues found.
