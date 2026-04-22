---
name: api-rules
description: Legacy reference for the app data layer (formerly src/api). New work should use Convex; remaining HTTP + react-query-compat patterns live under src/lib/app-data.
metadata:
  short-description: App data layer (lib/app-data) — legacy / transitional
---

# App data layer (historical: `src/api/`)

> **Migration note:** The HTTP OpenAPI + TanStack-style surface was removed as `src/api/`; it now lives under `src/lib/app-data/`. The **@tanstack/react-query** package was removed; a small in-repo `react-query-compat` layer is used for incremental migration. Prefer **Convex** for new data flows.

The following documents the **old** structure for reference. Replace `src/api/` with `src/lib/app-data/` when reading paths.

---

## 1. Architecture Overview (legacy)

The app data layer used **TanStack-style queries** (compat) with **openapi-fetch** where HTTP remains. Shared DTO types live under `src/lib/domain-types/`.

```
src/lib/app-data/   (was: src/api/)
├── index.ts                    # Main export aggregating all domains
├── openapi-instance.ts         # API client configuration
├── common/                     # Shared utilities
│   ├── index.ts
│   ├── constants.ts            # STALE_TIME, GC_TIME constants
│   └── cache-utils-factory.ts  # Generic cache utility factory
└── [domain]/                   # Feature domains (patients, invoices, etc.)
    ├── index.ts                # Re-exports all modules
    ├── keys.ts                 # Query key factories
    ├── types.ts                # TypeScript types from OpenAPI
    ├── requests.ts             # Raw API request functions
    ├── query-options.ts        # TanStack queryOptions factories
    ├── hooks.ts                # useQuery/useMutation hooks
    └── cache-utils.ts          # Optimistic update helpers
```

---

## 2. Creating a New API Domain

When creating a new API domain (e.g., `appointments`), create files in this exact order:

1. `types.ts` - Define types from OpenAPI spec
2. `keys.ts` - Create query key factory
3. `requests.ts` - Implement request functions
4. `query-options.ts` - Create queryOptions factories
5. `hooks.ts` - Create query and mutation hooks
6. `cache-utils.ts` - Add optimistic update helpers (if needed)
7. `index.ts` - Export everything
8. Update `src/api/index.ts` - Add to main API object

---

## 3. Type Definitions (`types.ts`)

### 3.1 Import Pattern

```typescript
import type { paths } from '@/@types/generated/api';
import type { UseQueryOptions } from '@tanstack/react-query';
```

### 3.2 Response Types

Extract response types from the `paths` object:

```typescript
// List response
export type PatientListResponse =
  paths['/api/v1/patients']['get']['responses']['200']['content']['application/json'];

// Detail response
export type PatientResponse =
  paths['/api/v1/patients/{patientId}']['get']['responses']['200']['content']['application/json'];

// List item type (extracted from list response)
export type PatientListItem = PatientListResponse['data'][number];

// Nested types
export type PatientAppointment = NonNullable<
  PatientResponse['appointments']
>[number];
```

### 3.3 Request Types

```typescript
// Create request body
export type CreatePatientRequest = NonNullable<
  paths['/api/v1/patients']['post']['requestBody']
>['content']['application/json'];

// Create response
export type CreatePatientResponse =
  paths['/api/v1/patients']['post']['responses']['201']['content']['application/json'];

// Update request body
export type UpdatePatientRequest = NonNullable<
  paths['/api/v1/patients/{patientId}']['patch']['requestBody']
>['content']['application/json'];

// Update response
export type UpdatePatientResponse =
  paths['/api/v1/patients/{patientId}']['patch']['responses']['200']['content']['application/json'];
```

### 3.4 Query Parameters

```typescript
export type GetPatientsQueryParams =
  paths['/api/v1/patients']['get']['parameters']['query'];
```

### 3.5 Custom Query Options Type

Always include this for hook options:

```typescript
export type PatientsQueryOptions<TData> = Omit<
  UseQueryOptions<TData, unknown>,
  'queryFn' | 'queryKey'
>;
```

---

## 4. Query Keys (`keys.ts`)

### 4.1 Naming Convention

- Factory object: `{domain}Keys` (e.g., `patientsKeys`, `invoicesKeys`)
- Use plural domain name

### 4.2 Key Structure

```typescript
import type { GetPatientsQueryParams } from './types';

export const patientsKeys = {
  // Root key for the entire domain
  all: ['patients'] as const,

  // List queries (hierarchical)
  lists: () => [...patientsKeys.all, 'list'] as const,
  list: (params?: GetPatientsQueryParams) =>
    [...patientsKeys.lists(), params] as const,

  // Detail queries (hierarchical)
  details: () => [...patientsKeys.all, 'detail'] as const,
  detail: (patientId: string) =>
    [...patientsKeys.details(), patientId] as const,

  // Mutation keys (static arrays for tracking)
  create: ['patients', 'create'] as const,
  update: ['patients', 'update'] as const,
  delete: ['patients', 'delete'] as const
};
```

### 4.3 Nested Resources

For nested resources, extend the pattern:

```typescript
export const patientsKeys = {
  // ... base keys ...

  // Nested appointments
  appointments: () => [...patientsKeys.all, 'appointments'] as const,
  appointmentLists: () => [...patientsKeys.appointments(), 'list'] as const,
  appointmentList: (
    patientId: string,
    params?: GetPatientAppointmentsQueryParams
  ) => [...patientsKeys.appointmentLists(), patientId, params] as const,

  // Nested mutation keys
  appointmentCreate: ['patients', 'appointments', 'create'] as const,
  appointmentUpdate: ['patients', 'appointments', 'update'] as const,
  appointmentDelete: ['patients', 'appointments', 'delete'] as const
};
```

### 4.4 Rules

- Always use `as const` for type inference
- Keys must be deterministic (same input = same key)
- Include `params` in list keys to differentiate cached queries
- Mutation keys are flat arrays (not functions)

---

## 5. Request Functions (`requests.ts`)

### 5.1 Import Pattern

```typescript
import { apiClient } from '@/api/openapi-instance';

import type {
  CreatePatientRequest,
  CreatePatientResponse,
  GetPatientsQueryParams,
  UpdatePatientRequest,
  UpdatePatientResponse
} from './types';
```

### 5.2 Naming Convention

- Format: `{action}{Entity}Fn`
- Examples: `getPatientsFn`, `getPatientFn`, `createPatientFn`, `updatePatientFn`, `deletePatientFn`

### 5.3 GET Request (List)

```typescript
export async function getPatientsFn(params?: GetPatientsQueryParams) {
  const response = await apiClient.GET('/api/v1/patients', {
    params: { query: params }
  });

  if (response.data === undefined) {
    throw new Error('No data returned from get patients');
  }

  return response.data;
}
```

### 5.4 GET Request (Detail)

```typescript
export async function getPatientFn(patientId: string) {
  const response = await apiClient.GET('/api/v1/patients/{patientId}', {
    params: { path: { patientId } }
  });

  if (response.data === undefined) {
    throw new Error('No data returned from get patient');
  }

  return response.data;
}
```

### 5.5 POST Request (Create)

```typescript
export async function createPatientFn(body: CreatePatientRequest) {
  const response = await apiClient.POST('/api/v1/patients', { body });

  if (response.data === undefined) {
    throw new Error('No data returned from create patient');
  }

  return response.data as CreatePatientResponse;
}
```

### 5.6 PATCH Request (Update)

```typescript
export async function updatePatientFn(
  patientId: string,
  body: UpdatePatientRequest
) {
  const response = await apiClient.PATCH('/api/v1/patients/{patientId}', {
    params: { path: { patientId } },
    body
  });

  if (response.data === undefined) {
    throw new Error('No data returned from update patient');
  }

  return response.data as UpdatePatientResponse;
}
```

### 5.7 DELETE Request

```typescript
export async function deletePatientFn(patientId: string) {
  const response = await apiClient.DELETE('/api/v1/patients/{patientId}', {
    params: { path: { patientId } }
  });

  return response;
}
```

### 5.8 Rules

- Always check `response.data === undefined` and throw descriptive error
- Use `as TypeName` for type assertion on responses when needed
- Path parameters go in `params: { path: { ... } }`
- Query parameters go in `params: { query: ... }`
- Body goes directly in `{ body }`

---

## 6. Query Options (`query-options.ts`)

### 6.1 Import Pattern

```typescript
import { queryOptions } from '@tanstack/react-query';

import { patientsKeys } from './keys';
import { getPatientFn, getPatientsFn } from './requests';
import type { GetPatientsQueryParams } from './types';
```

### 6.2 Naming Convention

- Format: `{entity}{Type}QueryOptions`
- Examples: `patientsListQueryOptions`, `patientDetailQueryOptions`

### 6.3 List Query Options

```typescript
export function patientsListQueryOptions(params?: GetPatientsQueryParams) {
  return queryOptions({
    queryKey: patientsKeys.list(params),
    queryFn: () => getPatientsFn(params)
  });
}
```

### 6.4 Detail Query Options

```typescript
export function patientDetailQueryOptions(patientId: string) {
  return queryOptions({
    queryKey: patientsKeys.detail(patientId),
    queryFn: () => getPatientFn(patientId)
  });
}
```

### 6.5 Usage

Query options are used with `useSuspenseQuery` in route loaders:

```typescript
// In route file
export const Route = createFileRoute('/_app/patients/$patientId')({
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(
      patientDetailQueryOptions(params.patientId)
    )
});
```

---

## 7. Hooks (`hooks.ts`)

### 7.1 Import Pattern

```typescript
import {
  type UseMutationOptions,
  useMutation,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';

import { onSettledPatient } from './cache-utils';
import { patientsKeys } from './keys';
import {
  createPatientFn,
  deletePatientFn,
  getPatientFn,
  getPatientsFn,
  updatePatientFn
} from './requests';
import type {
  CreatePatientRequest,
  CreatePatientResponse,
  GetPatientsQueryParams,
  PatientsQueryOptions,
  UpdatePatientRequest,
  UpdatePatientResponse
} from './types';
```

### 7.2 Structure

All hooks are methods on a single exported object named after the domain:

```typescript
const STALE_TIME = 1000 * 60 * 5; // 5 minutes

export const patients = {
  useGetPatients: (...) => { ... },
  useGetPatient: (...) => { ... },
  useCreatePatient: (...) => { ... },
  useUpdatePatient: (...) => { ... },
  useDeletePatient: (...) => { ... }
};
```

### 7.3 Query Hook (List)

```typescript
useGetPatients: (
  params?: GetPatientsQueryParams,
  options?: PatientsQueryOptions<Awaited<ReturnType<typeof getPatientsFn>>>
) => {
  return useQuery({
    queryKey: patientsKeys.list(params),
    queryFn: () => getPatientsFn(params),
    staleTime: STALE_TIME,
    ...options
  });
},
```

### 7.4 Query Hook (Detail)

```typescript
useGetPatient: (
  patientId: string,
  options?: PatientsQueryOptions<Awaited<ReturnType<typeof getPatientFn>>>
) => {
  return useQuery({
    queryKey: patientsKeys.detail(patientId),
    queryFn: () => getPatientFn(patientId),
    enabled: !!patientId,
    staleTime: STALE_TIME,
    ...options
  });
},
```

### 7.5 Mutation Hook (Create)

```typescript
useCreatePatient: (
  options?: UseMutationOptions<CreatePatientResponse, Error, CreatePatientRequest>
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: patientsKeys.create,
    mutationFn: createPatientFn,
    ...options,
    onSuccess: (data, variables, context) => {
      onSettledPatient(queryClient);
      options?.onSuccess?.(data, variables, context);
    }
  });
},
```

### 7.6 Mutation Hook (Update)

```typescript
useUpdatePatient: (
  options?: UseMutationOptions<
    UpdatePatientResponse,
    Error,
    { patientId: string; body: UpdatePatientRequest }
  >
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: patientsKeys.update,
    mutationFn: ({ patientId, body }) => updatePatientFn(patientId, body),
    ...options,
    onSuccess: (data, variables, context) => {
      onSettledPatient(queryClient, variables.patientId);
      options?.onSuccess?.(data, variables, context);
    }
  });
},
```

### 7.7 Mutation Hook (Delete)

```typescript
useDeletePatient: (options?: UseMutationOptions<void, Error, string>) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: patientsKeys.delete,
    mutationFn: async (patientId: string) => {
      await deletePatientFn(patientId);
    },
    ...options,
    onSuccess: (data, patientId, context) => {
      onSettledPatient(queryClient, patientId);
      queryClient.removeQueries({ queryKey: patientsKeys.detail(patientId) });
      options?.onSuccess?.(data, patientId, context);
    }
  });
},
```

### 7.8 Rules

- Always use `STALE_TIME` constant (default: 5 minutes)
- Detail queries should have `enabled: !!id`
- Mutations must call cache invalidation in `onSuccess`
- Always spread user options: `...options`
- Call user's callbacks after internal logic: `options?.onSuccess?.(data, variables, context)`
- For update mutations, wrap params in object: `{ id: string; body: UpdateRequest }`

---

## 8. Cache Utilities (`cache-utils.ts`)

### 8.1 Import Pattern

```typescript
import type { QueryClient } from '@tanstack/react-query';

import { patientsKeys } from './keys';
import type {
  CreatePatientRequest,
  PatientListResponse,
  PatientResponse,
  UpdatePatientRequest
} from './types';
```

### 8.2 Optimistic Context Interface

```typescript
export interface PatientOptimisticContext {
  previousPatient: PatientResponse | undefined;
  previousList: PatientListResponse | undefined;
}
```

### 8.3 onMutate Functions (Optimistic Updates)

```typescript
export async function onMutateUpdatePatient(
  queryClient: QueryClient,
  patientId: string,
  updates: Partial<UpdatePatientRequest>
): Promise<PatientOptimisticContext> {
  // Cancel outgoing queries
  await queryClient.cancelQueries({ queryKey: patientsKeys.detail(patientId) });
  await queryClient.cancelQueries({ queryKey: patientsKeys.lists() });

  // Snapshot previous values
  const previousPatient = queryClient.getQueryData<PatientResponse>(
    patientsKeys.detail(patientId)
  );
  const previousList = queryClient.getQueryData<PatientListResponse>(
    patientsKeys.lists()
  );

  // Optimistically update detail
  if (previousPatient) {
    queryClient.setQueryData<PatientResponse>(patientsKeys.detail(patientId), {
      ...previousPatient,
      ...updates
    } as PatientResponse);
  }

  return { previousPatient, previousList };
}
```

### 8.4 onError Function (Rollback)

```typescript
export function onErrorPatient(
  queryClient: QueryClient,
  patientId: string | undefined,
  context: PatientOptimisticContext | undefined
): void {
  if (context?.previousPatient && patientId) {
    queryClient.setQueryData(
      patientsKeys.detail(patientId),
      context.previousPatient
    );
  }
  if (context?.previousList) {
    queryClient.setQueryData(patientsKeys.lists(), context.previousList);
  }
}
```

### 8.5 onSettled Function (Invalidation)

```typescript
export function onSettledPatient(
  queryClient: QueryClient,
  patientId?: string
): void {
  queryClient.invalidateQueries({ queryKey: patientsKeys.all });
  if (patientId) {
    queryClient.invalidateQueries({ queryKey: patientsKeys.detail(patientId) });
  }
}
```

### 8.6 Using Cache Utils Factory

For simpler domains, use the factory from `@/api/common`:

```typescript
import { createCacheUtils } from '@/api/common';

import { patientsKeys } from './keys';
import type {
  CreatePatientRequest,
  PatientListResponse,
  PatientResponse,
  UpdatePatientRequest
} from './types';

export const {
  onMutateCreate,
  onMutateUpdate,
  onMutateDelete,
  onError,
  onSettled
} = createCacheUtils<
  PatientResponse,
  PatientListResponse,
  CreatePatientRequest,
  UpdatePatientRequest
>({
  keys: patientsKeys
});
```

---

## 9. Index Exports

### 9.1 Domain Index (`[domain]/index.ts`)

```typescript
export * from './cache-utils';
export * from './hooks';
export * from './keys';
export * from './query-options';
export * from './requests';
export * from './types';
```

### 9.2 Main API Index (`src/api/index.ts`)

```typescript
import { appointments } from './appointments';
import { authClient } from './auth';
import { patients } from './patients';

// ... other domains

export const api = {
  appointments,
  auth: authClient,
  patients
  // ... other domains
};

export * from './appointments';
export * from './auth';
export * from './patients';
// ... other domains
export { apiClient } from './openapi-instance';
```

---

## 10. Common Utilities

### 10.1 Stale Time Constants (`common/constants.ts`)

```typescript
export const STALE_TIME = {
  DEFAULT: 1000 * 60 * 5, // 5 minutes
  SHORT: 1000 * 60 * 1, // 1 minute
  LONG: 1000 * 60 * 15, // 15 minutes
  HEALTH: 1000 * 30, // 30 seconds
  STATIC: 1000 * 60 * 30 // 30 minutes
} as const;

export const GC_TIME = {
  DEFAULT: 1000 * 60 * 30, // 30 minutes
  SHORT: 1000 * 60 * 5, // 5 minutes
  LONG: 1000 * 60 * 60 // 1 hour
} as const;
```

### 10.2 API Client (`openapi-instance.ts`)

The API client is pre-configured with:

- Base URL from `import.meta.env.VITE_API_BASE_URL`
- Credentials included (`credentials: 'include'`)
- JSON content type header
- Custom error handling that extracts message and code from response

---

## 11. Advanced Patterns

### 11.1 Optimistic Updates in Mutations

For complex mutations with optimistic updates:

```typescript
useCreateInvoice: (options?: UseMutationOptions<...>) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: invoicesKeys.create,
    mutationFn: createInvoiceFn,
    onMutate: async (variables) => {
      await queryClient.cancelQueries({ queryKey: invoicesKeys.lists() });

      const previousList = queryClient.getQueryData<InvoiceListResponse>(
        invoicesKeys.list({ patientId: variables.patientId })
      );

      // Create optimistic item
      const optimisticItem = {
        id: crypto.randomUUID(),
        ...variables,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      // Update cache optimistically
      queryClient.setQueriesData<InvoiceListResponse>(
        { queryKey: invoicesKeys.lists() },
        (old) => {
          if (!old) return old;
          return {
            ...old,
            data: [optimisticItem, ...old.data],
            meta: { ...old.meta, total: old.meta.total + 1 }
          };
        }
      );

      return { previousList };
    },
    onError: (error, variables, context) => {
      // Rollback on error
      if (context?.previousList) {
        queryClient.setQueryData(invoicesKeys.lists(), context.previousList);
      }
      options?.onError?.(error, variables, context);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: invoicesKeys.all });
    }
  });
},
```

### 11.2 Chained Mutations

When one action requires multiple API calls:

```typescript
mutationFn: async (body) => {
  const created = await createInvoiceFn(body);
  if (created.status === 'draft') {
    return issueInvoiceFn(created.id);
  }
  return created;
},
```

### 11.3 Cross-Domain Invalidation

When a mutation affects multiple domains:

```typescript
onSuccess: (data, variables, context) => {
  // Invalidate own domain
  queryClient.invalidateQueries({ queryKey: appointmentsKeys.all });
  // Invalidate related domain
  queryClient.invalidateQueries({ queryKey: patientsKeys.appointments() });
  options?.onSuccess?.(data, variables, context);
};
```

---

## 12. Anti-Patterns (DO NOT DO)

### 12.1 Type Anti-Patterns

```typescript
// ❌ WRONG: Using `any`
export type PatientResponse = any;

// ✅ CORRECT: Derive from OpenAPI types
export type PatientResponse =
  paths['/api/v1/patients/{patientId}']['get']['responses']['200']['content']['application/json'];
```

### 12.2 Key Anti-Patterns

```typescript
// ❌ WRONG: String keys
const queryKey = 'patients-list';

// ❌ WRONG: Non-deterministic keys
const queryKey = ['patients', Date.now()];

// ✅ CORRECT: Factory pattern with as const
export const patientsKeys = {
  list: (params) => ['patients', 'list', params] as const
};
```

### 12.3 Request Anti-Patterns

```typescript
// ❌ WRONG: Using fetch directly
const response = await fetch('/api/v1/patients');

// ❌ WRONG: Not checking for undefined data
const response = await apiClient.GET('/api/v1/patients');
return response.data; // Could be undefined!

// ✅ CORRECT: Use apiClient with undefined check
const response = await apiClient.GET('/api/v1/patients');
if (response.data === undefined) {
  throw new Error('No data returned');
}
return response.data;
```

### 12.4 Hook Anti-Patterns

```typescript
// ❌ WRONG: Exporting individual hooks
export function useGetPatients() { ... }
export function useCreatePatient() { ... }

// ❌ WRONG: Missing cache invalidation
useMutation({
  mutationFn: createPatientFn,
  onSuccess: () => {
    // Forgot to invalidate cache!
  }
});

// ✅ CORRECT: Single domain object with invalidation
export const patients = {
  useGetPatients: () => { ... },
  useCreatePatient: () => {
    return useMutation({
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: patientsKeys.all });
      }
    });
  }
};
```

### 12.5 Import Anti-Patterns

```typescript
// ❌ WRONG: Deep imports
// Then use: patients.useGetPatients()
// OR import from main api
import { api } from '@/api';
// ✅ CORRECT: Import from domain index
import { patients } from '@/api/patients';
import { useGetPatients } from '@/api/patients/hooks';

// Then use: api.patients.useGetPatients()
```

---

## 13. Checklist Before Submitting

When creating or modifying API code, verify:

- [ ] Types derived from `paths` in `@/@types/generated/api`
- [ ] No `any` types used
- [ ] Query keys use factory pattern with `as const`
- [ ] Request functions check `response.data === undefined`
- [ ] Request functions named `{action}{Entity}Fn`
- [ ] Hooks exported as methods on domain object
- [ ] Query hooks include `staleTime`
- [ ] Detail query hooks include `enabled: !!id`
- [ ] Mutation hooks include cache invalidation
- [ ] User options spread and callbacks called
- [ ] Domain index exports all modules
- [ ] Main API index updated if new domain
- [ ] Cross-domain invalidation handled if needed

---

## 14. Quick Reference

### Naming Conventions

| File               | Object/Function Naming                                                                         |
| ------------------ | ---------------------------------------------------------------------------------------------- |
| `types.ts`         | `{Entity}Response`, `Create{Entity}Request`, `Get{Entities}QueryParams`                        |
| `keys.ts`          | `{domain}Keys` with `all`, `lists()`, `list()`, `details()`, `detail()`                        |
| `requests.ts`      | `get{Entities}Fn`, `get{Entity}Fn`, `create{Entity}Fn`, `update{Entity}Fn`, `delete{Entity}Fn` |
| `query-options.ts` | `{entities}ListQueryOptions`, `{entity}DetailQueryOptions`                                     |
| `hooks.ts`         | `{domain}.useGet{Entities}`, `{domain}.useCreate{Entity}`, etc.                                |
| `cache-utils.ts`   | `onMutate{Action}{Entity}`, `onError{Entity}`, `onSettled{Entity}`                             |

### Import Paths

```typescript
// API client
// OpenAPI types
import type { paths } from '@/@types/generated/api';
// Main API object
import { api } from '@/api';
import { apiClient } from '@/api/openapi-instance';
// Domain hooks (preferred)
import { patients } from '@/api/patients';
// Query options for route loaders
import { patientDetailQueryOptions } from '@/api/patients';
```

### Usage Examples

```typescript
// In component
const { data, isLoading } = api.patients.useGetPatients({ limit: 10 });
const createMutation = api.patients.useCreatePatient({
  onSuccess: () => toast.success('Patient created!')
});

// In route loader
export const Route = createFileRoute('/_app/patients/$patientId')({
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(
      patientDetailQueryOptions(params.patientId)
    )
});
```
