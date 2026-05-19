export function createPdfLazyAction<TArgs>(
  loadModule: () => Promise<{ run: (args: TArgs) => Promise<void> }>
): (args: TArgs) => Promise<void> {
  return async (args: TArgs) => {
    const module = await loadModule();

    return module.run(args);
  };
}
