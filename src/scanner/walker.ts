import { readdir, stat, realpath } from 'node:fs/promises';
import { join, relative, extname } from 'node:path';
import type { FileEntry, DirNode } from '../config/types.js';
import { IgnoreFilter } from './ignore-filter.js';
import { isBinaryExt } from './binary-detector.js';

export interface WalkResult {
  files: FileEntry[];
  tree: DirNode;
  totalScanned: number;
  totalExcluded: number;
}

const MAX_FILE_SIZE = 1_048_576; // 1MB

export async function walk(
  rootDir: string,
  maxDepth: number,
  filter: IgnoreFilter,
): Promise<WalkResult> {
  const files: FileEntry[] = [];
  const visited = new Set<string>();
  let excluded = 0;

  async function recurse(dir: string, depth: number): Promise<DirNode> {
    const name = dir === rootDir ? '.' : relative(rootDir, dir).split(/[\\/]/).pop()!;
    const node: DirNode = { name, path: relative(rootDir, dir) || '.', isDirectory: true, children: [] };

    if (depth > maxDepth) return node;

    // cycle detection
    try {
      const real = await realpath(dir);
      if (visited.has(real)) return node;
      visited.add(real);
    } catch { return node; }

    let entries;
    try { entries = await readdir(dir, { withFileTypes: true }); }
    catch { return node; }

    // load nested .gitignore
    await filter.loadGitignore(dir);

    // sort: dirs first, then alpha
    entries.sort((a, b) => {
      if (a.isDirectory() !== b.isDirectory()) return a.isDirectory() ? -1 : 1;
      return a.name.localeCompare(b.name);
    });

    for (const entry of entries) {
      const fullPath = join(dir, entry.name);
      const rel = relative(rootDir, fullPath).replace(/\\/g, '/');

      if (filter.ignored(rel) || filter.ignored(entry.isDirectory() ? rel + '/' : rel)) {
        excluded++;
        continue;
      }

      if (entry.isDirectory()) {
        node.children.push(await recurse(fullPath, depth + 1));
      } else if (entry.isFile() || entry.isSymbolicLink()) {
        if (isBinaryExt(entry.name)) { excluded++; continue; }

        try {
          const s = await stat(fullPath);
          if (s.size > MAX_FILE_SIZE) { excluded++; continue; }

          const file: FileEntry = {
            path: rel,
            absolutePath: fullPath,
            extension: extname(entry.name).slice(1).toLowerCase(),
            size: s.size,
            isDirectory: false,
          };
          files.push(file);
          node.children.push({ name: entry.name, path: rel, isDirectory: false, children: [], size: s.size });
        } catch { excluded++; }
      }
    }
    return node;
  }

  const tree = await recurse(rootDir, 0);
  return { files, tree, totalScanned: files.length + excluded, totalExcluded: excluded };
}
