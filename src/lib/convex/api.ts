/**
 * Convex client surface for the frontend:
 * - `api` / `internal` are generated in `naab-be-convex` (see `convex-server-api.ts`).
 * - Shared DTO-style names used by hooks and pages: `convex-inference` (inferred) + `convex-dto-types` (args/options where not 1:1 with a single function).
 * - Convex hook options: `ui-query-options` (`enabled`, `staleWhileRevalidate`).
 */
export { api, internal } from './convex-server-api';
export * from './ui-query-options';
export * from './convex-inference';
export * from './convex-dto-types';
