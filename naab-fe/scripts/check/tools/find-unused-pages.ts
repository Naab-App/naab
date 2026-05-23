import { join, resolve } from 'node:path';
import {
  buildDeadFileGraph,
  computeReachable,
  findNearestLiveAncestors,
  formatRelative,
  isUnderDirectory,
  toPosix
} from './shared/dead-file-graph';

const repoRoot = resolve('.');
const srcRoot = join(repoRoot, 'src');
const pagesRoot = join(srcRoot, 'pages');
const routesRoot = join(srcRoot, 'routes');
const mainEntry = join(srcRoot, 'main.tsx');

interface Candidate {
  file: string;
  incoming: string[];
  reachable: boolean;
}

const options = {
  json: process.argv.includes('--json'),
  verbose: process.argv.includes('--verbose')
};

const rel = (filePath: string) => formatRelative(repoRoot, filePath);

const graph = await buildDeadFileGraph(repoRoot, srcRoot);
const routeFiles = graph.codeFiles.filter((file) => isUnderDirectory(routesRoot, file));
const usageRoots = [
  ...routeFiles,
  ...(graph.codeFileSet.has(mainEntry) ? [mainEntry] : [])
].sort();
const reachable = computeReachable(graph.graph, usageRoots);
const pageFiles = graph.codeFiles.filter((file) => isUnderDirectory(pagesRoot, file));
const candidates = pageFiles
  .map<Candidate>((filePath) => ({
    file: filePath,
    incoming: (graph.reverseGraph.get(filePath) ?? [])
      .filter((importer) => !reachable.has(importer))
      .sort(),
    reachable: reachable.has(filePath)
  }))
  .filter((candidate) => !candidate.reachable)
  .sort((left, right) => left.file.localeCompare(right.file));

if (options.json) {
  console.log(
    JSON.stringify(
      {
        repoRoot: toPosix(repoRoot),
        totalFiles: graph.codeFiles.length,
        totalPageFiles: pageFiles.length,
        usageRootCount: usageRoots.length,
        usageRoots: usageRoots.map(rel),
        unresolvedDynamicImporters: [...graph.unresolvedDynamicImporters].sort(),
        unused: candidates.map((candidate) => ({
          file: rel(candidate.file),
          deadIncoming: candidate.incoming.map(rel),
          nearestLiveAncestors: findNearestLiveAncestors(
            candidate.file,
            graph.reverseGraph,
            reachable
          ).map(rel)
        }))
      },
      null,
      2
    )
  );
} else {
  console.log(
    `Usage roots: ${usageRoots.length} route files + main.tsx | scanned page files: ${pageFiles.length}`
  );
  console.log(`Unused page files: ${candidates.length}`);

  if (graph.unresolvedDynamicImporters.size > 0) {
    console.log();
    console.log(
      `Non-literal dynamic import sites: ${graph.unresolvedDynamicImporters.size}. These are treated conservatively by only reporting page files with no static/import-glob path from usage roots.`
    );
    if (options.verbose) {
      for (const importer of [...graph.unresolvedDynamicImporters].sort()) {
        console.log(`- ${importer}`);
      }
    }
  }

  console.log();

  if (candidates.length === 0) {
    console.log('No unused page files found under src/pages.');
  } else {
    console.log('Unused page files under src/pages:');
    for (const candidate of candidates) {
      const refs =
        candidate.incoming.length > 0
          ? ` (${candidate.incoming.length} dead ref${candidate.incoming.length === 1 ? '' : 's'})`
          : '';
      console.log(`- ${rel(candidate.file)}${refs}`);
    }
  }
}
