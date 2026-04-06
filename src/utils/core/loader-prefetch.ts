export interface LoaderPrefetchPlan<
  TCritical extends readonly Promise<unknown>[]
> {
  critical?: TCritical;
  deferred?: Promise<unknown>[];
}

type AwaitedTuple<T extends readonly unknown[]> = {
  [K in keyof T]: Awaited<T[K]>;
};

export async function runLoaderPrefetchPlan<
  TCritical extends readonly Promise<unknown>[]
>(plan: LoaderPrefetchPlan<TCritical>): Promise<AwaitedTuple<TCritical>> {
  const critical = (plan.critical ?? []) as TCritical;
  const deferred = plan.deferred ?? [];

  if (deferred.length > 0) {
    void Promise.allSettled(deferred);
  }

  return Promise.all(critical) as Promise<AwaitedTuple<TCritical>>;
}
