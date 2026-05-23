import { extname, join, resolve } from 'node:path';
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
const dialogsRoot = join(srcRoot, 'components', 'dialogts');
const dialogsStoreRoot = join(srcRoot, 'stores', 'dialogs');

const DIALOG_EXTENSIONS = new Set(['.tsx', '.jsx']);

type CandidateKind = 'dialog' | 'support';

interface Candidate {
  file: string;
  kind: CandidateKind;
  incoming: string[];
  reachable: boolean;
}

const cliArgv = process.argv.slice(2);
const options = {
  json: cliArgv.includes('--json'),
  includeSupport: cliArgv.includes('--include-support'),
  verbose: cliArgv.includes('--verbose')
};

const rel = (filePath: string) => formatRelative(repoRoot, filePath);
const isDialogFile = (filePath: string) => DIALOG_EXTENSIONS.has(extname(filePath));
const isInsideDialogs = (filePath: string) => isUnderDirectory(dialogsRoot, filePath);
const isInsideDialogsStore = (filePath: string) =>
  isUnderDirectory(dialogsStoreRoot, filePath);
const isUsageRoot = (filePath: string) =>
  !isInsideDialogs(filePath) || isInsideDialogsStore(filePath);

function formatCandidate(candidate: Candidate): string {
  const refs =
    candidate.incoming.length > 0
      ? ` (${candidate.incoming.length} dead ref${candidate.incoming.length === 1 ? '' : 's'})`
      : '';

  return `- ${rel(candidate.file)} [${candidate.kind === 'dialog' ? 'dialog' : 'support'}]${refs}`;
}

const graph = await buildDeadFileGraph(repoRoot, srcRoot);
const usageRoots = graph.codeFiles.filter(isUsageRoot).sort();
const reachable = computeReachable(graph.graph, usageRoots);
const dialogFiles = graph.codeFiles.filter(isInsideDialogs);
const candidates = dialogFiles
  .map<Candidate>((filePath) => ({
    file: filePath,
    kind: isDialogFile(filePath) ? 'dialog' : 'support',
    incoming: (graph.reverseGraph.get(filePath) ?? [])
      .filter((importer) => !reachable.has(importer))
      .sort(),
    reachable: reachable.has(filePath)
  }))
  .filter((candidate) => !candidate.reachable)
  .filter((candidate) => options.includeSupport || candidate.kind === 'dialog')
  .sort((left, right) => left.file.localeCompare(right.file));

if (options.json) {
  console.log(
    JSON.stringify(
      {
        repoRoot: toPosix(repoRoot),
        totalFiles: graph.codeFiles.length,
        totalDialogs: dialogFiles.filter(isDialogFile).length,
        usageRootCount: usageRoots.length,
        usageRoots: usageRoots.map(rel),
        dialogStoreRoots: graph.codeFiles.filter(isInsideDialogsStore).map(rel),
        unresolvedDynamicImporters: [...graph.unresolvedDynamicImporters].sort(),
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
} else {
  const byKind = {
    dialog: candidates.filter((candidate) => candidate.kind === 'dialog'),
    support: candidates.filter((candidate) => candidate.kind === 'support')
  };

  console.log(
    `Usage roots: ${usageRoots.length} files outside src/components/dialogts | scanned dialog files: ${dialogFiles.filter(isDialogFile).length}`
  );
  console.log(
    `Unused dialog files: ${byKind.dialog.length}${
      options.includeSupport
        ? ` | unused support files: ${byKind.support.length}`
        : ''
    }`
  );

  if (graph.unresolvedDynamicImporters.size > 0) {
    console.log();
    console.log(
      `Non-literal dynamic import sites: ${graph.unresolvedDynamicImporters.size}. These are treated conservatively by only reporting files with no static/import-glob path from usage roots.`
    );
    if (options.verbose) {
      for (const importer of [...graph.unresolvedDynamicImporters].sort()) {
        console.log(`- ${importer}`);
      }
    }
  }

  console.log();

  if (byKind.dialog.length === 0) {
    console.log('No unused dialog files found under src/components/dialogts.');
  } else {
    console.log('Unused dialog files under src/components/dialogts:');
    for (const candidate of byKind.dialog) {
      console.log(formatCandidate(candidate));
    }
  }

  if (options.includeSupport && byKind.support.length > 0) {
    console.log();
    console.log('Unused support files under src/components/dialogts:');
    for (const candidate of byKind.support) {
      console.log(formatCandidate(candidate));
    }
  }
}
