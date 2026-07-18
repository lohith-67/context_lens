import { readFile } from 'node:fs/promises';
import type { FileEntry } from '../config/types.js';

// path pattern → role label
const ROLES: Array<{ role: string; paths: RegExp[]; content?: RegExp[] }> = [
  { role: 'CLI entry point', paths: [/cli\.(ts|js)$/i, /bin\/[^/]+\.(ts|js)$/] },
  { role: 'API route handler', paths: [/routes?\/[^/]+\.(ts|js)$/i, /api\/[^/]+\.(ts|js)$/i, /controllers?\/[^/]+\.(ts|js)$/i] },
  { role: 'React component', paths: [/components?\/[^/]+\.(tsx|jsx)$/i, /pages?\/[^/]+\.(tsx|jsx)$/i] },
  { role: 'Data model', paths: [/models?\/[^/]+\.(ts|js)$/i, /schemas?\/[^/]+\.(ts|js)$/i, /entities\/[^/]+\.(ts|js)$/i] },
  { role: 'Migration', paths: [/migrations?\/[^/]+\.(ts|js|sql)$/i] },
  { role: 'Middleware', paths: [/middleware\/[^/]+\.(ts|js)$/i] },
  { role: 'Service', paths: [/services?\/[^/]+\.(ts|js)$/i] },
  { role: 'Utility', paths: [/utils?\/[^/]+\.(ts|js)$/i, /helpers?\/[^/]+\.(ts|js)$/i, /lib\/[^/]+\.(ts|js)$/i] },
  { role: 'Test', paths: [/\.(test|spec)\.(ts|js|tsx|jsx)$/i, /__tests__\//i] },
  { role: 'Config', paths: [/\.config\.(ts|js|mjs|cjs)$/i, /config\/[^/]+\.(ts|js|json|ya?ml)$/i] },
  { role: 'Types', paths: [/types?\.(ts|d\.ts)$/i, /\.d\.ts$/] },
  { role: 'Barrel', paths: [/index\.(ts|js)$/], content: [/^export\s+(\{.*\}|.*)\s+from\s+/m] },
  { role: 'Styles', paths: [/\.(css|scss|less|sass)$/i] },
  { role: 'Docs', paths: [/README/i, /CHANGELOG/i, /\.md$/] },
];

export async function summarizeFile(file: FileEntry): Promise<string | null> {
  const p = file.path.replace(/\\/g, '/');

  for (const { role, paths, content } of ROLES) {
    if (!paths.some(rx => rx.test(p))) continue;

    // if there are content checks, verify at least one matches
    if (content) {
      try {
        const src = await readFile(file.absolutePath, 'utf-8');
        if (content.some(rx => rx.test(src))) return role;
      } catch { /* fall through */ }
    }
    return role;
  }

  // fallback: try to grab a leading comment
  try {
    const src = await readFile(file.absolutePath, 'utf-8');
    return extractLeadComment(src);
  } catch { return null; }
}

export async function summarizeFiles(files: FileEntry[]): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  for (const f of files) {
    const s = await summarizeFile(f);
    if (s) out.set(f.path, s);
  }
  return out;
}

function extractLeadComment(src: string): string | null {
  const lines = src.split('\n');
  const first = lines[0]?.trim() ?? '';

  // JSDoc / block comment
  if (first.startsWith('/**') || first.startsWith('/*')) {
    for (const line of lines) {
      const t = line.trim().replace(/^\/?\*+\s?/, '').replace(/\*\/\s*$/, '').trim();
      if (t && !t.startsWith('@')) return t.length > 80 ? t.slice(0, 77) + '...' : t;
      if (line.trim() === '*/') break;
    }
  }

  // hash comment (python, ruby, shell)
  const start = first.startsWith('#!') ? 1 : 0;
  if (lines[start]?.trim().startsWith('#')) {
    const t = lines[start].trim().replace(/^#\s?/, '').trim();
    if (t) return t.length > 80 ? t.slice(0, 77) + '...' : t;
  }

  // python docstring
  if (first.startsWith('"""') || first.startsWith("'''")) {
    const q = first.slice(0, 3);
    const after = first.slice(3).trim();
    if (after && after.endsWith(q)) return after.slice(0, -3).trim();
    if (after) return after;
    for (let i = 1; i < lines.length; i++) {
      const t = lines[i].trim();
      if (t === q) break;
      if (t) return t.length > 80 ? t.slice(0, 77) + '...' : t;
    }
  }

  return null;
}
