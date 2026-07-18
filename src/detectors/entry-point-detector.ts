import type { FileEntry } from '../config/types.js';

// regex → priority. higher = more important
const ENTRY_PATTERNS: Array<[RegExp, number]> = [
  [/^src\/(index|main|app|server|cli)\.(ts|js|tsx|jsx)$/, 10],
  [/^(index|main|app|server)\.(ts|js|tsx|jsx|py|go|rs)$/, 9],
  [/^manage\.py$/, 9],
  [/^cmd\/[^/]+\/main\.go$/, 9],
  [/^src\/main\.rs$/, 10],
  [/^src\/lib\.rs$/, 9],
  [/^(src\/)?app\/(layout|page)\.(ts|js|tsx|jsx)$/, 8],
  [/^(src\/)?pages\/(_app|index)\.(ts|js|tsx|jsx|vue)$/, 8],
];

const CONFIG_PATTERNS: RegExp[] = [
  /^tsconfig(\..+)?\.json$/,
  /^(vite|vitest|webpack|rollup|tsup|next|nuxt|svelte|astro|tailwind|postcss)\.config\.(ts|js|mjs|cjs)$/,
  /^eslint\.config\.(ts|js|mjs|cjs)$/,
  /^\.(eslintrc|prettierrc)(\.(json|js|cjs|yml|yaml))?$/,
  /^biome\.json$/,
  /^(jest|vitest|playwright|cypress)\.config\.(ts|js|mjs)$/,
  /^Dockerfile$/,
  /^docker-compose\.(yml|yaml)$/,
  /^\.github\/workflows\/[^/]+\.ya?ml$/,
  /^Makefile$/,
  /^(package\.json|Cargo\.toml|go\.mod|requirements\.txt|pyproject\.toml|Gemfile|composer\.json|pubspec\.yaml)$/,
  /^(prisma\/)?schema\.prisma$/,
  /^drizzle\.config\.(ts|js)$/,
  /^README(\.(md|txt|rst))?$/i,
  /^CHANGELOG(\.(md|txt))?$/i,
];

export function detectEntryPoints(files: FileEntry[]): string[] {
  const hits: Array<{ path: string; pri: number }> = [];

  for (const f of files) {
    const p = f.path.replace(/\\/g, '/');
    for (const [rx, pri] of ENTRY_PATTERNS) {
      if (rx.test(p)) { hits.push({ path: f.path, pri }); break; }
    }
  }

  return hits.sort((a, b) => b.pri - a.pri).map(h => h.path);
}

export function detectConfigFiles(files: FileEntry[]): string[] {
  return files
    .filter(f => CONFIG_PATTERNS.some(rx => rx.test(f.path.replace(/\\/g, '/'))))
    .map(f => f.path);
}
