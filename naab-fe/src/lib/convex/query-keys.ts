export function isRefreshableConvexQueryKey(
  queryKey: readonly unknown[]
): boolean {
  const queryType = queryKey[0];

  return (
    (queryType === 'convexQuery' || queryType === 'convexAction') &&
    queryKey[2] !== 'skip'
  );
}
