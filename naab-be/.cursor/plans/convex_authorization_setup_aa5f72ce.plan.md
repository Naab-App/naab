---
name: convex authorization setup
overview: "Port the old Better-Auth/Drizzle RBAC model to Convex using idiomatic patterns: model helpers, `convex-helpers` custom function wrappers, and an explicit `clinicId` argument on every scoped function. Full DB-backed RBAC with system roles, custom clinic-scoped roles, and per-member permission overrides. Includes the `my_visits` / `other_visits` split so normal dentists only see their own visits."
todos:
  - id: deps
    content: Add convex-helpers dependency and re-run codegen
    status: pending
  - id: schema
    content: Extend convex/schema.ts with clinics, branches, clinicMembers, permissions, roles, rolePermissions, memberPermissionOverrides, dentists, invitations + indexes
    status: pending
  - id: constants
    content: Port RESOURCES/ACTIONS/SYSTEM_ROLES/PERMISSIONS/DEFAULT_ROLE_PERMISSIONS catalog to convex/lib/rbac/constants.ts
    status: pending
  - id: model
    content: Build convex/model/authz/{membership,permissions,dentist}.ts with loadMemberContext, hasPermission, requireMember, visitScopeFor
    status: pending
  - id: wrappers
    content: Build convex/functions.ts with authedQuery/Mutation and clinicQuery/Mutation using convex-helpers customQuery/customMutation, plus withPermission helper
    status: pending
  - id: seed
    content: Write convex/internal/rbac/seed.ts internalMutation (idempotent upsert of permissions, system roles, role-permission mappings)
    status: pending
  - id: clinics
    content: Implement convex/clinics.ts (create / list / get) that provisions an owner clinicMember row on create
    status: pending
  - id: members
    content: Implement convex/clinicMembers.ts (list, updateRole, remove, getContext for FE usePermissions hook)
    status: pending
  - id: roles
    content: Implement convex/roles.ts (listForClinic, createCustom, updatePermissions, delete) guarding system roles
    status: pending
  - id: overrides
    content: Implement convex/memberPermissions.ts (upsertOverride, removeOverride)
    status: pending
  - id: tests
    content: Add tests/authz.test.ts covering owner wildcard, role perms, grant/revoke overrides, non-member rejection, visitScopeFor, idempotent seed
    status: pending
  - id: docs
    content: Update README.md with seed command + authorization model overview
    status: pending
isProject: false
---

## Convex authorization best practices (short version)

1. **Auth happens in code, not middleware.** Convex has no request pipeline, so every public `query` / `mutation` / `action` must call an auth helper as its first step. Forgetting one is the #1 Convex security bug.
2. **Put auth logic in `convex/model/`**, not inline in public functions. Public functions become thin wrappers that call typed model helpers — the same helpers are reused by tests and by internal mutations.
3. **Use `convex-helpers` custom function wrappers** (`customQuery` / `customMutation`) to build `authedQuery`, `clinicQuery`, etc. so every scoped function gets `currentUser`, `member`, `permissions`, `role`, `dentistId` injected into `ctx` automatically.
4. **Never trust client-supplied tenancy.** The client passes `clinicId`, but the server always re-checks `clinicMembers` on every call. Don't cache membership across requests — Convex already caches queries by args.
5. **Index every auth lookup.** `clinicMembers.by_user_and_clinic`, `clinicMembers.by_clinic`, `rolePermissions.by_role`, etc. Without indexes, auth becomes O(n) and slow.
6. **Deny-by-default.** If a user has no `clinicMembers` row for a clinic, throw `Forbidden`. Missing role/permission = deny.
7. **Owner bypass via wildcard** (`*`) kept in the permission set, matching the old BE. Checked in one place (`hasPermission`).
8. **Scope-based reads > post-filtering.** For `my_visits` vs `other_visits`, branch the Convex query itself (use a different index) so we never read docs we won't return. Do not read-then-filter.
9. **Seed system roles + permission catalog once** via an idempotent `internalMutation`, run from `bunx convex run`. Never let end users write into `permissions` or `isSystem=true` roles.
10. **Actions never touch the DB.** From an action, call an `internalQuery` or `internalMutation` that itself enforces auth — actions can lie about identity.

---

## Architecture

```mermaid
flowchart TD
    Client[Frontend request with args: clinicId plus payload] --> Fn["Public function e.g. visits.list"]
    Fn --> Wrapper["clinicQuery / clinicMutation wrapper"]
    Wrapper --> Auth["getAuthUserId, ctx.auth"]
    Wrapper --> Member["loadMemberContext user, clinic"]
    Member --> Role[roles + rolePermissions]
    Member --> Overrides[memberPermissionOverrides]
    Member --> Dentist[dentists]
    Wrapper -->|"ctx.currentUser, ctx.member, ctx.permissions, ctx.role, ctx.dentistId, ctx.isOwner"| Model["convex/model helpers"]
    Model --> DB[(Convex DB)]
```

Permission resolution order (inside `loadMemberContext`):

```mermaid
flowchart LR
    Start[Member loaded] --> IsOwner{role is 'owner'?}
    IsOwner -- yes --> Wildcard["permissions = { '*' }"]
    IsOwner -- no --> Role[Load rolePermissions for member.roleId]
    Role --> Grants[Apply memberPermissionOverrides grants]
    Grants --> Revokes[Remove memberPermissionOverrides revokes]
    Revokes --> Final[Final permission Set]
```

---

## Schema changes — [`convex/schema.ts`](convex/schema.ts)

Add these tables alongside the existing `users` and `helloWorld`:

- **`clinics`** — `{ name, slug, logo?, currency, ownerId: Id<'users'>, createdAt, updatedAt }`, index `by_slug`, index `by_owner`
- **`branches`** — `{ clinicId, name, code, phone?, email?, address?, city?, isMain, isActive, deletedAt?, createdAt, updatedAt }`, index `by_clinic`, index `by_clinic_code`
- **`clinicMembers`** — `{ userId, clinicId, roleId, invitedBy?, joinedAt, deletedAt? }`, indexes `by_user_and_clinic`, `by_clinic`, `by_user`
- **`permissions`** — catalog: `{ name: 'patients:create', resource, action, description? }`, index `by_name` (seeded, read-only to users)
- **`roles`** — `{ name, description?, clinicId: v.union(v.id('clinics'), v.null()), isSystem }`, indexes `by_clinic`, `by_name_and_clinic`
- **`rolePermissions`** — `{ roleId, permissionId }`, indexes `by_role`, `by_role_and_permission`
- **`memberPermissionOverrides`** — `{ memberId: Id<'clinicMembers'>, permissionId, effect: v.union(v.literal('grant'), v.literal('revoke')) }`, indexes `by_member`, `by_member_and_permission`
- **`dentists`** — `{ memberId, licenseNumber?, specialization?, color, commissionRate, deletedAt?, createdAt, updatedAt }`, index `by_member` (unique via validation)
- **`invitations`** — `{ email, clinicId, roleId, inviterId, status, expiresAt, tokenHash, createdAt }`, indexes `by_clinic_and_status`, `by_email`, `by_token`

Optional additive field on `users` (already extended): `activeClinicId?: Id<'clinics'>` as a client-side default — the server still requires `clinicId` as an explicit arg.

---

## Constants catalog — [`convex/lib/rbac/constants.ts`](convex/lib/rbac/constants.ts)

Port the old BE catalog verbatim so the FE `PERMISSIONS` strings keep matching:

- `RESOURCES` — `patients, dentists, branches, my_visits, other_visits, treatment_plans, invoices, payments, uploads, roles, staff, treasury, stock, expenses, subscription, notifications, allergies, medicines, families`
- `ACTIONS` — `create, read, update, delete, issue, cancel, manage`
- `SYSTEM_ROLES` — `owner, admin, dentist, receptionist, patient`
- `RBAC.OWNER_WILDCARD = '*'`
- `PERMISSIONS` — built via `${resource}:${action}` (the set used by [`.cursor/rules/global.mdc`](../naab-fe/.cursor/rules/global.mdc) on the FE)
- `DEFAULT_ROLE_PERMISSIONS` — per-role permission arrays (copy from [`c:\Development\Naab\naab-be\src\config\constants.ts`](../naab-be/src/config/constants.ts))

Source: `naab-be/src/config/constants.ts` lines 345–639.

---

## Model layer — `convex/model/authz/`

- [`convex/model/authz/membership.ts`](convex/model/authz/membership.ts)
  - `loadMember(ctx, userId, clinicId): MemberDoc | null` — reads via `by_user_and_clinic`
  - `requireMember(ctx, clinicId): MemberCtx` — throws `ForbiddenError('Not a member of this clinic')` if missing/soft-deleted
- [`convex/model/authz/permissions.ts`](convex/model/authz/permissions.ts)
  - `loadMemberContext(ctx, userId, clinicId)` → `{ member, role, roleName, permissions: Set<string>, isOwner, dentistId, commissionRate }`
  - Applies the resolution order in the diagram above. Loads `rolePermissions` joined with `permissions`, then applies `memberPermissionOverrides` grants and revokes.
  - `hasPermission(set, perm)`, `hasAnyPermission`, `hasAllPermissions`, `requirePermission(set, perm)` — all wildcard-aware.
- [`convex/model/authz/dentist.ts`](convex/model/authz/dentist.ts)
  - `findDentistByMember(ctx, memberId)` — used by membership context.
  - `visitScopeFor(memberCtx)` → `'all' | 'own' | 'none'` — central place for the my/other-visits rule.

Nothing in this layer is directly exposed to clients.

---

## Custom function wrappers — [`convex/functions.ts`](convex/functions.ts)

Add `convex-helpers` to `package.json`, then:

```ts
export const authedQuery = customQuery(query, {
  args: {},
  input: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error('Not authenticated');
    const user = await ctx.db.get(userId);
    if (!user) throw new Error('Not authenticated');
    return { ctx: { ...ctx, userId, currentUser: user }, args: {} };
  }
});

export const clinicQuery = customQuery(query, {
  args: { clinicId: v.id('clinics') },
  input: async (ctx, { clinicId }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error('Not authenticated');
    const memberCtx = await loadMemberContext(ctx, userId, clinicId);
    if (!memberCtx) throw new Error('Not a member of this clinic');
    return { ctx: { ...ctx, userId, clinicId, ...memberCtx }, args: {} };
  }
});
```

Mirror `clinicMutation`, `authedMutation`. Expose a helper `withPermission(fn, perm)` that wraps a function body with `requirePermission(ctx.permissions, perm)` — this is how routes like `patients.create` will look:

```ts
export const create = clinicMutation({
  args: { /* ... */ },
  handler: withPermission(PERMISSIONS.PATIENTS_CREATE, async (ctx, args) => {
    return patientsModel.create(ctx, args);
  })
});
```

---

## Seeding — [`convex/internal/rbac/seed.ts`](convex/internal/rbac/seed.ts)

One idempotent `internalMutation` that:
1. Upserts every entry in `PERMISSIONS` into `permissions` (keyed by `name`).
2. Upserts the 5 `SYSTEM_ROLES` with `clinicId=null`, `isSystem=true`.
3. For each system role, reconciles `rolePermissions` to match `DEFAULT_ROLE_PERMISSIONS` (inserts missing, deletes extras).
4. Owner role stays empty in DB — the wildcard is applied at resolution time.

Run via `bunx convex run internal.rbac.seed:run`. Document this step in [`README.md`](README.md) under "Verification steps".

---

## Clinic + membership bootstrapping

- [`convex/clinics.ts`](convex/clinics.ts) — `create` (creates clinic + owner `clinicMembers` row linked to the system `owner` role + optional default main branch), `list` (clinics the current user belongs to), `get` (clinicQuery).
- [`convex/clinicMembers.ts`](convex/clinicMembers.ts) — `list` (needs `staff:read`), `updateRole`, `remove`. Invitations are out of scope for this slice but schema is ready.
- [`convex/roles.ts`](convex/roles.ts) — `listForClinic` (system roles + clinic-scoped roles), `createCustom` (requires `roles:create`, enforces `isSystem=false`, `clinicId = args.clinicId`), `updatePermissions`, `delete`. Guard against editing system roles.
- [`convex/memberPermissions.ts`](convex/memberPermissions.ts) — `upsertOverride`, `removeOverride` (requires `roles:update`).

---

## Visits scoping (forward-compatible stub)

Not building the full visits module in this slice, but wire up the decision point now:

- Keep `my_visits:*` and `other_visits:*` in the permission catalog.
- `visitScopeFor(memberCtx)` returns `'all'` if `other_visits:read` or wildcard, `'own'` if `my_visits:read` + `dentistId`, else `'none'` (throw).
- When visits are added, the list query uses `scope === 'own'` → `by_clinic_and_dentist` index; `scope === 'all'` → `by_clinic` index. Never read-then-filter.

---

## Tests — `tests/authz.test.ts`

Using existing `convex-test` setup in [`tests/`](tests/):

- `loadMemberContext` returns wildcard for owner role.
- `loadMemberContext` returns role permissions for dentist role.
- Grant override adds a permission above the role baseline.
- Revoke override removes a role-granted permission.
- Non-member → `requireMember` throws.
- `clinicQuery` wrapper rejects calls with unknown `clinicId`.
- `visitScopeFor` returns `'own'` for dentist, `'all'` for admin, `'none'` for patient.
- Seed mutation is idempotent (run twice → same row counts).

---

## Frontend contract (informational)

- All clinic-scoped TanStack Query calls pass `clinicId` as the first arg; Convex is the cache key. Keep `activeClinicId` in a Zustand store on the FE; persist via `users.setActiveClinic` mutation.
- The FE's `usePermissions` hook keeps its shape (see [`.cursor/rules/global.mdc`](../naab-fe/.cursor/rules/global.mdc) §15) but now sources its data from `convex/clinicMembers.getContext` — a `clinicQuery` that returns `{ role, permissions: string[], isOwner, dentistId, commissionRate }`.

---

## Out of scope for this slice (call out, not build)

- Invitation flow (email, accept/decline routes) — schema is reserved.
- Super-admin flag — not in the Convex users yet; add later if needed.
- Audit log of role/permission changes.
- Branch-level permissions (you confirmed clinic-level only for now).
- Subscription / billing gates (`conversionGuard` equivalent).