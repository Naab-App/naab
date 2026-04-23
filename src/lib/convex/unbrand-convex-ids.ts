/**
 * Replaces branded Convex `Id<"table">` with `string` in object/array shapes
 * (route and URL params). Used by loose React hook wrappers in `convex-loose-client-hooks.ts`.
 */
export type UnbrandConvexIds<T> = [T] extends [never]
  ? T
  : T extends string & { __tableName: string }
    ? string
    : T extends ReadonlyArray<infer U>
      ? UnbrandConvexIds<U>[]
      : T extends object
        ? { [K in keyof T]: UnbrandConvexIds<T[K]> }
        : T;
