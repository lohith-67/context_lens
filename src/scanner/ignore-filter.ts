import { readFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import ignore, { type Ignore } from 'ignore';
import { SKIP_DIRS } from '../config/types.js';

export class IgnoreFilter {
  private root: Ignore;
  private custom: Ignore;
  private rootDir: string;
  private nested = new Map<string, Ignore>();

  constructor(rootDir: string, excludes: string[] = []) {
    this.rootDir = rootDir;
    this.root = ignore();
    this.custom = ignore();

    // always skip these
    for (const d of SKIP_DIRS) this.root.add(d);
    if (excludes.length) this.custom.add(excludes);
  }

  async loadGitignore(dir: string): Promise<void> {
    try {
      const content = await readFile(join(dir, '.gitignore'), 'utf-8');
      const rules = content.split('\n').filter(l => l.trim() && !l.startsWith('#'));

      if (dir === this.rootDir) {
        this.root.add(rules);
      } else {
        this.nested.set(relative(this.rootDir, dir), ignore().add(rules));
      }
    } catch {
      // no .gitignore here, that's fine
    }
  }

  ignored(relPath: string): boolean {
    if (this.root.ignores(relPath) || this.custom.ignores(relPath)) return true;

    for (const [dir, ig] of this.nested) {
      if (relPath.startsWith(dir + '/') && ig.ignores(relPath.slice(dir.length + 1))) {
        return true;
      }
    }
    return false;
  }
}
