const SOURCE_FILE_IGNORES = [
  'node_modules',
  'routeTree.gen',
  '@types/generated',
  'tsc-trace',
  '.opencode',
  '.github/skills'
];

export async function discoverSourceFiles(): Promise<string[]> {
  const glob = new Bun.Glob('src/**/*.{ts,tsx}');
  const files: string[] = [];

  for await (const path of glob.scan({ cwd: '.', onlyFiles: true })) {
    if (
      !SOURCE_FILE_IGNORES.some((segment) => path.includes(segment)) &&
      !path.includes('.test.') &&
      !path.includes('.spec.')
    ) {
      files.push(path);
    }
  }

  return files;
}

export function splitChunks<T>(items: T[], chunkCount: number): T[][] {
  const chunks: T[][] = Array.from({ length: chunkCount }, () => []);
  for (let index = 0; index < items.length; index++) {
    chunks[index % chunkCount].push(items[index]);
  }

  return chunks.filter((chunk) => chunk.length > 0);
}
