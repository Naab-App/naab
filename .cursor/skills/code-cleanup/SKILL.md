---
name: code-cleanup
description: Automatically clean up code after changes by removing TODO/FIXME/placeholder comments and enforcing global.mdc rules. Runs after every code modification to ensure consistency.
---

# Code Cleanup

This skill runs automatically after code changes to ensure clean, consistent code that follows project standards.

## When to Apply

Apply this cleanup process **after every code modification** including:

- Creating new files
- Editing existing files
- Refactoring code
- Adding new features

---

## Cleanup Checklist

After making code changes, verify and fix all items below:

---

### 1. Remove Placeholder Comments

Remove these types of comments:

- `// TODO` and `// TODO:` comments
- `// FIXME` and `// FIXME:` comments
- `// ...` or `// ... more code` placeholders
- `// Implementation here` type placeholders
- `/* TODO */` block variants

**Keep** these comments:

- JSDoc documentation (`/** */`)
- License headers
- ESLint directives (`// eslint-disable-next-line`)
- TypeScript directives (`// @ts-ignore`, `// @ts-expect-error`)

---

### 2. Props Handling (STRICT)

#### No Destructuring in Function Signature

```tsx
// ✅ Correct - no destructuring in signature
function Component(props: ComponentProps) {
  return <div>{props.name}</div>;
}

// ❌ Wrong - destructured in signature
function Component({ name }: ComponentProps) {
  return <div>{name}</div>;
}
```

#### Pass Entire Objects to Children

```tsx
// ✅ Correct
<ChildComponent props={props} />
<ChildComponent form={form} />

// ❌ Wrong
<ChildComponent name={props.name} age={props.age} />
```

---

### 3. Naming Conventions

| Type             | Convention                  | Example                      |
| ---------------- | --------------------------- | ---------------------------- |
| Files            | kebab-case                  | `sign-in-form.tsx`           |
| Components       | PascalCase                  | `SignInForm`                 |
| Hooks            | camelCase with `use` prefix | `useSignIn`                  |
| Hook variable    | hook name without `use`     | `const signIn = useSignIn()` |
| Types/Interfaces | PascalCase                  | `PatientCardProps`           |
| Constants        | kebab-case files            | `routes.ts`                  |

---

### 4. Exports

- Named exports ONLY - **no default exports**
- Use `export function` or `export const`

```ts
// ✅ Correct
export function SignIn(props: SignInProps) {}

// ❌ Wrong
export default function SignIn() {}
```

---

### 5. JSX Rules

- No blank lines between sibling JSX elements
- No inline comments in JSX

```tsx
// ✅ Correct
<div>
  <Header />
  <Main />
  <Footer />
</div>

// ❌ Wrong
<div>
  <Header />

  {/* Main section */}
  <Main />

  <Footer />
</div>
```

---

### 6. Import Organization

Imports must be grouped in this order:

1. External packages first
2. Internal modules second
3. Type imports use `import type`

```ts
// ✅ Correct
import { useState } from 'react';

import { usePatients } from '@/api/patients';
import type { Patient } from '@/api/patients';

import { Button } from '@/components/ui/button';
```

---

### 7. Styling Rules (RTL Support)

- Use `gap` instead of margins for flex/grid spacing
- Use `start`/`end` instead of `left`/`right` (RTL support)
- Avoid arbitrary values like `w-[123px]` - use design tokens
- Use Tailwind v4 syntax

```tsx
// ✅ Correct
<div className="flex gap-4">
  <Button className="ps-4 pe-2">Click</Button>
</div>

// ❌ Wrong
<div className="flex">
  <Button className="mr-4 ml-[13px] pl-4 pr-2">Click</Button>
</div>
```

---

### 8. Hook Pattern

- Component logic belongs in separate hook file
- Hook returns entire object, not destructured values
- Variable name = hook name without "use"

```tsx
// ✅ Correct
const signIn = useSignIn();
return <SignInForm signIn={signIn} />;

// ❌ Wrong
const { handleSubmit, isLoading } = useSignIn();
return <SignInForm onSubmit={handleSubmit} loading={isLoading} />;
```

---

### 9. TypeScript Rules

- Never use `any` - use `unknown` if truly unknown
- Use `interface` for object shapes
- Use `type` for unions/primitives
- Define prop types explicitly

```ts
// ✅ Correct
interface PatientCardProps {
  patient: Patient;
  onSelect: (id: string) => void;
}

// ❌ Wrong
type Props = any;
```

---

### 10. Component Architecture

#### Logic Separation (STRICT)

- **Component file** = JSX only, no business logic
- **Hook file** = All state, handlers, effects, queries

```
Component: components/pages/_app/sign-in/sign-in.tsx
Hook:      hooks/pages/_app/sign-in/sign-in.ts
```

#### Route Components

- Routes in `/routes` must be minimal—just layout and composition
- Move all complexity to sub-components in `components/pages/`

#### Dialogs

- Dialogs MUST have their own hooks
- NEVER pass dialog state from parent
- Dialog state lives in Zustand store or local hook

---

### 11. File Organization

#### Route-Level Grouping

All files related to a route mirror its path structure:

```
routes/_app/settings.tsx
  → components/pages/_app/settings/
  → hooks/pages/_app/settings/
  → constants/pages/_app/settings.ts
  → schemas/pages/_app/settings.ts
  → @types/pages/_app/settings.ts
```

#### File Levels

| Level    | Purpose             | Example                    |
| -------- | ------------------- | -------------------------- |
| `core`   | Used on every page  | header, sidebar, layout    |
| `pages`  | Specific to a route | login form, dashboard card |
| `common` | Reusable anywhere   | Button, Input, utilities   |

#### Nested Components

Group sub-components in folders with index:

```
components/pages/_app/assignments/
├── index.ts
├── assignments.tsx
├── assignment-card.tsx
└── assignment-filters.tsx
```

---

### 12. Index Files

#### When to Create

- ✅ Create `index.ts` for component/hook folders per route
- ❌ Do NOT create for: nested folders, individual files, utilities

#### Export Pattern

```ts
// index.ts
export * from './assignment-card';
export * from './assignment-list';
```

#### Importing

```ts
// ✅ Correct
import { AssignmentCard } from '@/components/pages/_app/assignments';

// ❌ Wrong
import { AssignmentCard } from '@/components/pages/_app/assignments/assignment-card';
```

---

### 13. TanStack Patterns

#### Typed Routes (STRICT)

Never use `string` for route paths. Always use `FileRouteTypes['fullPaths']` from TanStack Router:

```ts
import type { FileRouteTypes } from '@/routeTree.gen';

type Route = FileRouteTypes['fullPaths'];

// ✅ Correct - typed route
function navigateTo(path: Route) {
  router.navigate({ to: path });
}

// ❌ Wrong - string type
function navigateTo(path: string) {
  router.navigate({ to: path });
}
```

#### Query Hooks

```ts
// Always use queryOptions factory
export const patientQueryOptions = (id: string) =>
  queryOptions({
    queryKey: patientKeys.detail(id),
    queryFn: () => getPatient(id)
  });

// In components, use the options
const { data } = useSuspenseQuery(patientQueryOptions(id));
```

#### Mutations

```ts
// Mutations live in hooks.ts
export function useCreatePatient() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createPatient,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: patientKeys.all });
    }
  });
}
```

#### Forms (TanStack Form + Zod)

```ts
const form = useForm({
  defaultValues: { name: '' },
  validators: {
    onChange: patientSchema
  }
});
```

---

### 14. i18n Requirements

When adding ANY user-facing text:

1. Add key to `src/integrations/i18n/locales/ar.json`
2. Add key to `src/integrations/i18n/locales/en.json`
3. Use translation hook: `const { t } = useTranslation();`

```tsx
// ✅ Correct
<Button>{t('common.save')}</Button>

// ❌ Wrong
<Button>Save</Button>
```

#### Arabic Plural Forms

Arabic has 6 plural forms. i18next supports this via key suffixes:

| Form     | Rule             | Example Numbers         |
| -------- | ---------------- | ----------------------- |
| `_zero`  | n = 0            | 0                       |
| `_one`   | n = 1            | 1                       |
| `_two`   | n = 2            | 2                       |
| `_few`   | n % 100 = 3..10  | 3, 4, 5, 6, 7, 8, 9, 10 |
| `_many`  | n % 100 = 11..99 | 11, 12, 50, 99          |
| `_other` | Everything else  | 100, 200, 1000          |

**English only needs `_one` and `_other` forms.**

#### Using Plurals with t()

```tsx
// ✅ Correct - uses i18next plural resolution
t('patientDetail.attachments.count', { count: fileCount });

// ❌ Wrong - manual plural logic
count === 1 ? t('file') : t('files');
```

#### JSON Structure Example

```json
// ar.json
{
  "visitCount_zero": "لا توجد زيارات",
  "visitCount_one": "زيارة واحدة",
  "visitCount_two": "زيارتان",
  "visitCount_few": "{{count}} زيارات",
  "visitCount_many": "{{count}} زيارة",
  "visitCount_other": "{{count}} زيارة"
}

// en.json
{
  "visitCount_one": "{{count}} visit",
  "visitCount_other": "{{count}} visits"
}
```

---

### 15. Permissions & Authorization

#### Permission Format

Use constants from `@/constants/core/route-permissions.ts`:

```ts
import { PERMISSIONS } from '@/constants/core/route-permissions';

// ✅ Correct - use constants
hasPermission(PERMISSIONS.PATIENTS_CREATE);

// ❌ Wrong - hardcoded strings
hasPermission('patients:create');
```

#### usePermissions Hook

```ts
import { usePermissions } from '@/hooks/common';
import { PERMISSIONS } from '@/constants/core/route-permissions';

function PatientActions() {
  const { hasPermission, hasAnyPermission, isOwner } = usePermissions();

  const canCreate = hasPermission(PERMISSIONS.PATIENTS_CREATE);

  const canModify = hasAnyPermission([
    PERMISSIONS.PATIENTS_UPDATE,
    PERMISSIONS.PATIENTS_DELETE
  ]);

  return (
    <>
      {canCreate && <CreateButton />}
      {canModify && <EditMenu />}
    </>
  );
}
```

#### Permission Check Patterns

```tsx
// ✅ Conditional rendering
{
  hasPermission(PERMISSIONS.INVOICES_ISSUE) && <IssueInvoiceButton />;
}

// ✅ Disable instead of hide
<Button disabled={!hasPermission(PERMISSIONS.PAYMENTS_CREATE)}>
  Add Payment
</Button>;

// ❌ Wrong - checking permissions in useEffect
useEffect(() => {
  if (!hasPermission(PERMISSIONS.PATIENTS_READ)) {
    navigate('/dashboard');
  }
}, []);
```

---

### 16. Performance Guidelines

#### React Optimization

- Use `useMemo` for expensive calculations
- Use `useCallback` for callbacks passed to memoized children
- Prefer `useSuspenseQuery` for data fetching

#### Bundle Size

- Lazy load routes with `lazy(() => import(...))`
- Import only needed icons: `import { PlusIcon } from '@phosphor-icons/react'`

---

### 17. API Structure

Each API domain follows this pattern:

```
src/api/[domain]/
├── index.ts          # Re-exports
├── hooks.ts          # useQuery/useMutation hooks
├── keys.ts           # Query key factories
├── query-options.ts  # queryOptions definitions
├── requests.ts       # API request functions
├── types.ts          # TypeScript types
└── cache-utils.ts    # Cache invalidation helpers
```

---

### 18. Common Paths Reference

| What              | Path                           |
| ----------------- | ------------------------------ |
| UI Components     | `@/components/ui/`             |
| Common Components | `@/components/common/`         |
| API Hooks         | `@/api/[domain]/hooks.ts`      |
| Query Keys        | `@/api/[domain]/keys.ts`       |
| Schemas           | `@/schemas/`                   |
| Utils             | `@/lib/utils.ts`               |
| i18n              | `@/integrations/i18n/locales/` |

---

### 19. Route Loader Prefetching (STRICT)

All route loaders that prefetch query data MUST use `prefetchQueries` from `@/utils/core/route-guards`. Never use raw `queryClient.ensureQueryData` or `queryClient.prefetchQuery` in loaders except when a return value is required.

#### API

```ts
await prefetchQueries(permissionsData, [
  [PERMISSIONS.INVOICES_READ, apiDashboard.queryOptions.stats()],
  [null, apiBranches.queryOptions.list()]
]);
```

- **First element**: `Permission | null` — use `null` for ungated prefetches, or a permission constant for permission-gated prefetches
- **Second element**: Query options from `api.*.queryOptions.*()` — supports params: `apiVisits.queryOptions.list({ date: todayStr })`

#### When Inside `_app`

Use `getCachedAppData()` for `permissionsData` (parent loader already fetches session + permissions):

```ts
const { permissionsData } = getCachedAppData();
await prefetchQueries(permissionsData, [...]);
```

#### When Outside `_app` (e.g. `_auth` routes)

Pass `null` for permissions:

```ts
await prefetchQueries(null, [
  [null, apiClinics.queryOptions.list()],
  [null, apiClinics.queryOptions.userInvitations()]
]);
```

#### Exceptions

- **Return value required**: Use `queryClient.ensureQueryData` when the loader needs the returned data (e.g. for redirect logic, dependent prefetches, or `handleResourceNotFound`)
- **Root `_app` loader**: Sequential session → permissions flow and conditional fire-and-forget prefetches remain as-is

```ts
// ✅ Correct
await prefetchQueries(permissionsData, [
  [PERMISSIONS.PATIENTS_READ, apiPatients.queryOptions.list({ page: 1 })],
  [null, apiBranches.queryOptions.list()]
]);

// ❌ Wrong
await Promise.all([
  queryClient.ensureQueryData(apiPatients.queryOptions.list()),
  queryClient.ensureQueryData(apiBranches.queryOptions.list())
]);
```

---

## Quick Verification Checklist

After cleanup, confirm ALL items:

### Code Quality

- [ ] No TODO/FIXME comments remain
- [ ] No placeholder comments (`// ...`)
- [ ] No `any` types
- [ ] Code is complete - no truncation

### Props & Hooks

- [ ] Props not destructured in function signatures
- [ ] Hooks return full objects, not destructured
- [ ] Hook variable name = hook name without "use"
- [ ] Pass entire objects to children

### Exports & Imports

- [ ] Named exports only (no `export default`)
- [ ] Imports grouped: external → internal → types
- [ ] Uses existing utilities from `@/lib/utils`

### JSX & Styling

- [ ] No blank lines between JSX siblings
- [ ] No inline comments in JSX
- [ ] Uses `start`/`end` not `left`/`right`
- [ ] Uses `gap` for spacing, not margins
- [ ] No arbitrary Tailwind values

### i18n

- [ ] All user-facing text uses `t()` function
- [ ] Keys added to both `ar.json` and `en.json`
- [ ] Plurals use `count` parameter, not manual logic

### Permissions

- [ ] Permission checks use `PERMISSIONS` constants
- [ ] UI elements gated by permissions use `usePermissions` hook
- [ ] No hardcoded permission strings

### Architecture

- [ ] Component has no business logic (moved to hook)
- [ ] Dialog state managed by its own hook
- [ ] Route components are minimal (composition only)
- [ ] Files follow route-level grouping structure

### TanStack Patterns

- [ ] Queries use `queryOptions` factory
- [ ] Mutations invalidate relevant queries
- [ ] Forms use TanStack Form + Zod validators
- [ ] Route loaders use `prefetchQueries`, not raw `ensureQueryData`/`prefetchQuery` (except when return value needed)
