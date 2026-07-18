import type { FileEntry } from '../config/types.js';

const EXT_MAP: Record<string, string> = {
  ts: 'TypeScript', tsx: 'TypeScript', js: 'JavaScript', jsx: 'JavaScript',
  mjs: 'JavaScript', cjs: 'JavaScript',
  py: 'Python', pyw: 'Python', pyi: 'Python',
  rs: 'Rust', go: 'Go',
  java: 'Java', kt: 'Kotlin', kts: 'Kotlin',
  c: 'C', h: 'C', cpp: 'C++', cxx: 'C++', cc: 'C++', hpp: 'C++',
  cs: 'C#', rb: 'Ruby', php: 'PHP', swift: 'Swift', dart: 'Dart',
  ex: 'Elixir', exs: 'Elixir', scala: 'Scala', r: 'R',
  sh: 'Shell', bash: 'Shell', lua: 'Lua', pl: 'Perl',
  hs: 'Haskell', clj: 'Clojure', zig: 'Zig',
};

// these don't count toward "primary language"
const SKIP = new Set([
  'md', 'txt', 'yml', 'yaml', 'json', 'toml', 'xml', 'html', 'htm',
  'css', 'scss', 'less', 'sass', 'svg', 'graphql', 'sql', 'prisma', 'proto',
  'env', 'gitignore', 'dockerignore', 'editorconfig',
]);

export function detectLanguage(files: FileEntry[]): string {
  const counts = new Map<string, number>();

  for (const f of files) {
    if (SKIP.has(f.extension)) continue;
    const lang = EXT_MAP[f.extension];
    if (lang) counts.set(lang, (counts.get(lang) ?? 0) + 1);
  }

  let best = 'Unknown';
  let max = 0;
  for (const [lang, n] of counts) {
    if (n > max) { max = n; best = lang; }
  }
  return best;
}
