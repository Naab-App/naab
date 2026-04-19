const file =
  'src/components/common/data-table/advanced-filters/advanced-filter-builder.tsx';
const content = await Bun.file(file).text();

const re =
  /(\bfrom\s+|\bimport\s*\(\s*|\brequire\s*\(\s*|\bimport\s+)(['"])([^'"\n]+)\2/g;

let m: RegExpExecArray | null;
const specs: string[] = [];
while ((m = re.exec(content)) !== null) {
  specs.push(m[3]);
}

console.log('total imports found:', specs.length);
console.log('hooks-related specs:');
for (const s of specs) {
  if (s.includes('hooks')) console.log('  -', s);
}
console.log('use-advanced-filters present?', content.includes('use-advanced-filters'));
console.log('first 1500 chars:');
console.log(content.slice(0, 1500));
