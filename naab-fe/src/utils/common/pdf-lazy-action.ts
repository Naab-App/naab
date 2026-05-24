export function createPdfLazyAction<TArgs>(
  loadRun: () => Promise<(args: TArgs) => Promise<void>>
): (args: TArgs) => Promise<void> {
  return async (args) => {
    const run = await loadRun();
    await run(args);
  };
}
