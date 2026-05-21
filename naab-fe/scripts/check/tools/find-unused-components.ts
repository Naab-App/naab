import { extname, join, resolve } from 'node:path';
import {
  buildDeadFileGraph,
  computeReachable,
  findNearestLiveAncestors,
  formatRelative,
  isUnderDirectory,
  toPosix,
  type DeadFileGraph
} from './shared/dead-file-graph';

const repoRoot = resolve('.');
const srcRoot = join(repoRoot, 'src');
const componentsRoot = join(srcRoot, 'components');
const COMPONENT_EXTENSIONS = new Set(['.tsx', '.jsx']);

type CandidateKind = 'component' | 'support';

interface Candidate {
  file: string;
  kind: CandidateKind;
  incoming: string[];
  reachable: boolean;
}

interface CliOptions {
  json: boolean;
  includeSupport: boolean;
  verbose: boolean;
}

const options: CliOptions = {
  json: process.argv.includes('--json'),
  includeSupport: process.argv.includes('--include-support'),
  verbose: process.argv.includes('--verbose')
};

const rel = (filePath: string) => formatRelative(repoRoot, filePath);
const isComponentFile = (filePath: string) =>
  COMPONENT_EXTENSIONS.has(extname(filePath));
const candidateKind = (filePath: string): CandidateKind =>
  isComponentFile(filePath) ? 'component' : 'support';
const deadRefSuffix = (count: number) =>
  count > 0
    ? ` (${count} dead ref${count === 1 ? '' : 's'})`
    : '';

function buildCandidates(
  graph: DeadFileGraph,
  reachable: Set<string>
): Candidate[] {
  return graph.codeFiles
    .filter((filePath) => isUnderDirectory(componentsRoot, filePath))
    .map((filePath) => ({
      file: filePath,
      kind: candidateKind(filePath),
      incoming: (graph.reverseGraph.get(filePath) ?? [])
        .filter((importer) => !reachable.has(importer))
        .sort(),
      reachable: reachable.has(filePath)
    }))
    .filter((candidate) => !candidate.reachable)
    .filter(
      (candidate) => options.includeSupport || candidate.kind === 'component'
    )
    .sort((left, right) => left.file.localeCompare(right.file));
}

function printJson(
  graph: DeadFileGraph,
  componentFiles: string[],
  usageRoots: string[],
  reachable: Set<string>,
  candidates: Candidate[]
): void {
  console.log(
    JSON.stringify(
      {
        repoRoot: toPosix(repoRoot),
        totalFiles: graph.codeFiles.length,
        totalComponents: componentFiles.filter(isComponentFile).length,
        usageRootCount: usageRoots.length,
        usageRoots: usageRoots.map(rel),
        unresolvedDynamicImporters: [
          ...graph.unresolvedDynamicImporters
        ].sort(),
        unused: candidates.map((candidate) => ({
          file: rel(candidate.file),
          kind: candidate.kind,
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
}

function printText(
  graph: DeadFileGraph,
  componentFiles: string[],
  usageRoots: string[],
  candidates: Candidate[]
): void {
  const byKind = {
    component: candidates.filter((candidate) => candidate.kind === 'component'),
    support: candidates.filter((candidate) => candidate.kind === 'support')
  } as const;
  const componentCount = componentFiles.filter(isComponentFile).length;

  console.log(
    `Usage roots: ${usageRoots.length} non-component source files | scanned component files: ${componentCount}`
  );
  console.log(
    `Unused component files: ${byKind.component.length}${
      options.includeSupport
        ? ` | unused support files: ${byKind.support.length}`
        : ''
    }`
  );

  if (graph.unresolvedDynamicImporters.size > 0) {
    console.log();
    console.log(
      `Non-literal dynamic import sites: ${graph.unresolvedDynamicImporters.size}. These are treated conservatively by only reporting files with no static/import-glob path from non-component source files.`
    );
    if (options.verbose) {
      for (const importer of [...graph.unresolvedDynamicImporters].sort()) {
        console.log(`- ${importer}`);
      }
    }
  }

  console.log();

  if (byKind.component.length === 0) {
    console.log('No unused component files found under src/components.');
  } else {
    console.log('Unused component files under src/components:');
    for (const candidate of byKind.component) {
      console.log(
        `- ${rel(candidate.file)} [component]${deadRefSuffix(candidate.incoming.length)}`
      );
    }
  }

  if (options.includeSupport && byKind.support.length > 0) {
    console.log();
    console.log('Unused support files under src/components:');
    for (const candidate of byKind.support) {
      console.log(
        `- ${rel(candidate.file)} [support]${deadRefSuffix(candidate.incoming.length)}`
      );
    }
  }
}

const graph = await buildDeadFileGraph(repoRoot, srcRoot);
const usageRoots = graph.codeFiles
  .filter((filePath) => !isUnderDirectory(componentsRoot, filePath))
  .sort();
const reachable = computeReachable(graph.graph, usageRoots);
const componentFiles = graph.codeFiles.filter((filePath) =>
  isUnderDirectory(componentsRoot, filePath)
);
const candidates = buildCandidates(graph, reachable);

if (options.json) {
  printJson(graph, componentFiles, usageRoots, reachable, candidates);
} else {
  printText(graph, componentFiles, usageRoots, candidates);
}
