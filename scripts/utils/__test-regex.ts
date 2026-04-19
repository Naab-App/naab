const content = `import {
  type UseAdvancedFiltersReturn,
  useAdvancedFiltersSelector
} from '@/hooks/common/use-advanced-filters';`;

const re =
  /(\bfrom\s+|\bimport\s*\(\s*|\brequire\s*\(\s*|\bimport\s+)(['"])([^'"\n]+)\2/g;

let m: RegExpExecArray | null;
while ((m = re.exec(content)) !== null) {
  console.log({ prefix: m[1], spec: m[3] });
}
