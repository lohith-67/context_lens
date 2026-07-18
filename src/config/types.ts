export interface ContextPackConfig {
  include?: string[];
  exclude?: string[];
  maxTokens?: number;
  output?: string;
  format?: 'markdown' | 'xml';
  maxDepth?: number;
}

export interface FileEntry {
  path: string;
  absolutePath: string;
  extension: string;
  size: number;
  isDirectory: boolean;
  content?: string;
}

export interface DirNode {
  name: string;
  path: string;
  isDirectory: boolean;
  children: DirNode[];
  size?: number;
}

export interface Detection {
  language: string;
  framework: string | null;
  packageManager: string | null;
  runtime: string | null;
  entryPoints: string[];
  configFiles: string[];
}

export interface ScanResult {
  files: FileEntry[];
  tree: DirNode;
  totalScanned: number;
  totalIncluded: number;
  totalExcluded: number;
}

export const DEFAULTS: ContextPackConfig = {
  include: [],
  exclude: [],
  maxTokens: 128_000,
  output: 'contextpack-output.md',
  format: 'markdown',
  maxDepth: 20,
};

// extensions we always skip — not useful as LLM context
export const BINARY_EXTS = new Set([
  'png', 'jpg', 'jpeg', 'gif', 'bmp', 'ico', 'svg', 'webp', 'tiff', 'avif',
  'mp3', 'mp4', 'wav', 'avi', 'mov', 'mkv', 'flac', 'ogg', 'webm',
  'zip', 'tar', 'gz', 'bz2', 'rar', '7z', 'xz', 'zst',
  'exe', 'dll', 'so', 'dylib', 'o', 'obj', 'class', 'pyc', 'wasm',
  'ttf', 'otf', 'woff', 'woff2', 'eot',
  'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx',
  'sqlite', 'db', 'sqlite3',
  'jar', 'war', 'gem', 'nupkg',
  'bin', 'dat', 'iso', 'dmg', 'img',
  'lock',
]);

// dirs we never descend into
export const SKIP_DIRS = [
  'node_modules', '.git', '.svn', '.hg',
  'dist', 'build', 'out', 'coverage',
  '.next', '.nuxt', '.output',
  '__pycache__', '.pytest_cache', '.mypy_cache',
  'target', 'vendor',
  '.terraform', '.cache', '.parcel-cache', '.turbo',
];
