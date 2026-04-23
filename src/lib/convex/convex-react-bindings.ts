/**
 * Frontend Convex entrypoint:
 * - `useQuery` for subscribed UI reads
 * - `useMutation` for direct Convex mutations
 * - loose id typing so route params can stay as plain strings
 */
export { useMutation, useQuery } from '@/lib/convex/convex-loose-client-hooks';
