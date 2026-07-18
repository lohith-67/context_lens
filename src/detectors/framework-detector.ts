import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { FileEntry } from '../config/types.js';

interface StackInfo {
  framework: string | null;
  packageManager: string | null;
  runtime: string | null;
}

type Detector = (content: string, files: FileEntry[]) => StackInfo | null;

// order matters — first match wins
const RULES: Array<{ file: string; detect: Detector }> = [
  {
    file: 'package.json',
    detect: (raw, files) => {
      try {
        const pkg = JSON.parse(raw);
        const deps = { ...pkg.dependencies, ...pkg.devDependencies };

        let pm = 'npm';
        if (files.some(f => f.path === 'pnpm-lock.yaml' || f.path === 'pnpm-workspace.yaml')) pm = 'pnpm';
        else if (files.some(f => f.path === 'yarn.lock')) pm = 'yarn';
        else if (files.some(f => f.path === 'bun.lockb' || f.path === 'bun.lock')) pm = 'bun';

        const r = (fw: string): StackInfo => ({ framework: fw, packageManager: pm, runtime: 'Node.js' });

        if (deps['next']) return r('Next.js');
        if (deps['nuxt'] || deps['nuxt3']) return r('Nuxt');
        if (deps['@remix-run/react']) return r('Remix');
        if (deps['@sveltejs/kit']) return r('SvelteKit');
        if (deps['astro']) return r('Astro');
        if (deps['@angular/core']) return r('Angular');
        if (deps['vue']) return r('Vue');
        if (deps['svelte']) return r('Svelte');
        if (deps['react']) return r('React');
        if (deps['express']) return r('Express');
        if (deps['fastify']) return r('Fastify');
        if (deps['hono']) return r('Hono');
        if (deps['@nestjs/core']) return r('NestJS');
        if (deps['electron']) return r('Electron');

        return r('Node.js');
      } catch { return null; }
    },
  },
  {
    file: 'requirements.txt',
    detect: (c) => {
      const pm = 'pip';
      if (/django/i.test(c)) return { framework: 'Django', packageManager: pm, runtime: 'Python' };
      if (/flask/i.test(c)) return { framework: 'Flask', packageManager: pm, runtime: 'Python' };
      if (/fastapi/i.test(c)) return { framework: 'FastAPI', packageManager: pm, runtime: 'Python' };
      return { framework: 'Python', packageManager: pm, runtime: 'Python' };
    },
  },
  {
    file: 'pyproject.toml',
    detect: (c) => {
      const pm = c.includes('[tool.poetry]') ? 'poetry' : 'pip';
      if (/django/i.test(c)) return { framework: 'Django', packageManager: pm, runtime: 'Python' };
      if (/fastapi/i.test(c)) return { framework: 'FastAPI', packageManager: pm, runtime: 'Python' };
      return { framework: 'Python', packageManager: pm, runtime: 'Python' };
    },
  },
  {
    file: 'Cargo.toml',
    detect: (c) => {
      if (c.includes('actix-web')) return { framework: 'Actix', packageManager: 'cargo', runtime: 'Rust' };
      if (c.includes('axum')) return { framework: 'Axum', packageManager: 'cargo', runtime: 'Rust' };
      return { framework: 'Rust', packageManager: 'cargo', runtime: 'Rust' };
    },
  },
  {
    file: 'go.mod',
    detect: (c) => {
      if (c.includes('gin-gonic')) return { framework: 'Gin', packageManager: 'go modules', runtime: 'Go' };
      if (c.includes('labstack/echo')) return { framework: 'Echo', packageManager: 'go modules', runtime: 'Go' };
      if (c.includes('gofiber')) return { framework: 'Fiber', packageManager: 'go modules', runtime: 'Go' };
      return { framework: 'Go', packageManager: 'go modules', runtime: 'Go' };
    },
  },
  { file: 'pom.xml', detect: (c) => ({ framework: c.includes('spring-boot') ? 'Spring Boot' : 'Java/Maven', packageManager: 'maven', runtime: 'Java' }) },
  { file: 'build.gradle', detect: (c) => ({ framework: c.includes('spring-boot') ? 'Spring Boot' : 'Java/Gradle', packageManager: 'gradle', runtime: 'Java' }) },
  {
    file: 'Gemfile',
    detect: (c) => {
      if (/['"]rails['"]/.test(c)) return { framework: 'Rails', packageManager: 'bundler', runtime: 'Ruby' };
      return { framework: 'Ruby', packageManager: 'bundler', runtime: 'Ruby' };
    },
  },
  {
    file: 'composer.json',
    detect: (c) => {
      try {
        const pkg = JSON.parse(c);
        const deps = { ...pkg.require, ...pkg['require-dev'] };
        if (deps['laravel/framework']) return { framework: 'Laravel', packageManager: 'composer', runtime: 'PHP' };
        return { framework: 'PHP', packageManager: 'composer', runtime: 'PHP' };
      } catch { return { framework: 'PHP', packageManager: 'composer', runtime: 'PHP' }; }
    },
  },
  { file: 'pubspec.yaml', detect: (c) => ({ framework: c.includes('flutter:') ? 'Flutter' : 'Dart', packageManager: 'pub', runtime: 'Dart' }) },
  { file: 'mix.exs', detect: (c) => ({ framework: c.includes(':phoenix') ? 'Phoenix' : 'Elixir', packageManager: 'mix', runtime: 'Elixir' }) },
];

export async function detectFramework(root: string, files: FileEntry[]): Promise<StackInfo> {
  for (const rule of RULES) {
    if (!files.some(f => f.path === rule.file)) continue;
    try {
      const content = await readFile(join(root, rule.file), 'utf-8');
      const result = rule.detect(content, files);
      if (result) return result;
    } catch { /* skip */ }
  }

  return { framework: null, packageManager: null, runtime: null };
}
