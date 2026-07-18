import type { DirNode } from '../config/types.js';

interface TreeOptions {
  maxDepth?: number;
}

export function generateTree(node: DirNode, opts: TreeOptions = {}, prefix = '', depth = 0): string {
  if (opts.maxDepth !== undefined && depth > opts.maxDepth) return '';

  let out = depth === 0 ? '.\n' : '';
  const children = node.children || [];

  for (let i = 0; i < children.length; i++) {
    const child = children[i];
    const isLast = i === children.length - 1;
    const marker = isLast ? '└── ' : '├── ';
    
    out += `${prefix}${marker}${child.name}${child.isDirectory ? '/' : ''}\n`;
    
    if (child.isDirectory) {
      const childPrefix = prefix + (isLast ? '    ' : '│   ');
      out += generateTree(child, opts, childPrefix, depth + 1);
    }
  }

  return out.trimEnd() + (depth === 0 ? '\n' : '');
}
