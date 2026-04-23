---
name: api-rules
description: App data uses Convex. Use `convex/react` (`useQuery`, `useMutation`) and `src/lib/convex/data/` (hooks) plus `src/lib/convex/data/requests/` for imperative `convexClient` calls. There is no separate TanStack Query cache or `src/lib/app-data/` tree.
metadata:
  short-description: Data layer is Convex — see lib/convex/data
---

# Data layer (Convex)

- **Hooks & shared logic:** `src/lib/convex/data/<domain>.ts` (exports `hooks`, etc. where applicable).
- **Imperative calls:** `src/lib/convex/data/requests/<domain>.ts` (`functions` for `convexClient`).
- **Types:** `src/lib/convex/api.ts`, `api-types.ts`, and domain modules under `src/lib/convex/`.
- **Auth / session:** `src/lib/convex/auth-*.ts`, `use-authed-query-skip`, etc.

Do not reintroduce query-key factories, `cache-utils`, or a parallel client-side query cache; Convex subscriptions are the source of truth.
