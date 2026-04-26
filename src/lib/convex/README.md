# Convex Frontend Workflow

- Use `useQuery` from `@/lib/convex/convex-react-bindings` for subscribed UI reads.
- Use `useMutation` from the same binding for direct Convex mutations.
- Use `useConvexMutationRequest` when callers need the legacy mutation state contract (`mutate`, `mutateAsync`, `isPending`, `status`, `reset`) but the hook can still call one direct Convex mutation.
- Keep `useAsyncRequest` for orchestration, uploads/downloads, multi-step flows, or one-shot work that is not a direct `FunctionReference`.
- Use `convexClient.query` / `convexClient.mutation` only for non-React code, route guards, auth/bootstrap flows, or other one-off imperative paths.
- Use `'skip'` only when a query is genuinely not runnable yet, such as a closed dialog, disabled hook, or missing required id.
- The loose client bindings intentionally accept plain string ids from routes and URLs instead of requiring branded `Id<>` types everywhere.
