import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import yaml from 'js-yaml';
import { type ContextPackConfig, DEFAULTS } from './types.js';

const CONFIG_FILES = ['.contextpack.yml', '.contextpack.yaml', '.contextpack.json'];

export async function loadConfig(
  root: string,
  overrides: Partial<ContextPackConfig> = {},
): Promise<ContextPackConfig> {
  let fromFile: Partial<ContextPackConfig> = {};

  for (const name of CONFIG_FILES) {
    try {
      const raw = await readFile(join(root, name), 'utf-8');
      fromFile = name.endsWith('.json')
        ? JSON.parse(raw)
        : (yaml.load(raw) as Partial<ContextPackConfig>) ?? {};
      break;
    } catch {
      // not found, try next
    }
  }

  // strip undefined so spread doesn't clobber real values
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(overrides)) {
    if (v !== undefined) clean[k] = v;
  }

  return { ...DEFAULTS, ...fromFile, ...clean };
}
