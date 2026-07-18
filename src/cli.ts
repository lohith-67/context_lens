import { Command } from 'commander';
import chalk from 'chalk';
import ora from 'ora';
import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { loadConfig } from './config/loader.js';
import { walk } from './scanner/walker.js';
import { IgnoreFilter } from './scanner/ignore-filter.js';
import { detectLanguage } from './detectors/language-detector.js';
import { detectFramework } from './detectors/framework-detector.js';
import { detectEntryPoints, detectConfigFiles } from './detectors/entry-point-detector.js';
import { exportMarkdown } from './output/markdown-exporter.js';
import { summarizeFiles } from './summarizer/heuristic-summarizer.js';
import { prioritize, sortByPriority } from './budget/prioritizer.js';
import { allocate } from './budget/allocator.js';
import { countTokens } from './budget/counter.js';
import { getCommits, formatCommits } from './git/history.js';
import { getFileFrequency } from './git/frequency.js';

const program = new Command();

program
  .name('contextpack')
  .description('Generate a clean, token-optimized context file for LLMs')
  .version('0.1.0');

program
  .command('generate')
  .description('Generate context from current dir')
  .option('-o, --output <path>', 'Output file path')
  .option('-b, --budget <tokens>', 'Maximum tokens', parseInt)
  .option('-d, --max-depth <depth>', 'Max depth', parseInt)
  .option('--no-git', 'Skip git analysis')
  .option('--no-summaries', 'Skip summarization')
  .action(async (opts) => {
    const rootDir = resolve('.');
    const spin = ora({ text: 'Loading...', color: 'cyan' }).start();

    try {
      const conf = await loadConfig(rootDir, {
        output: opts.output,
        maxTokens: opts.budget,
        maxDepth: opts.maxDepth,
      });

      spin.text = 'Scanning files...';
      const ig = new IgnoreFilter(rootDir, conf.exclude ?? []);
      await ig.loadGitignore(rootDir);

      const res = await walk(rootDir, conf.maxDepth ?? 20, ig);
      spin.text = `Found ${res.files.length} files`;

      spin.text = 'Analyzing stack...';
      const det = {
        language: detectLanguage(res.files),
        ...await detectFramework(rootDir, res.files),
        entryPoints: detectEntryPoints(res.files),
        configFiles: detectConfigFiles(res.files),
      };

      let sums: Map<string, string> | undefined;
      if (opts.summaries !== false) {
        spin.text = 'Summarizing files...';
        sums = await summarizeFiles(res.files);
      }

      let gitCtx: string | undefined;
      let gitFreq: Map<string, number> | undefined;
      if (opts.git !== false) {
        spin.text = 'Checking git history...';
        const [commits, freqs] = await Promise.all([getCommits(rootDir), getFileFrequency(rootDir)]);
        gitFreq = freqs;
        if (commits.length) gitCtx = formatCommits(commits);
      }

      spin.text = 'Applying token budget...';
      const prioritized = res.files.map(f => prioritize(f, det, gitFreq, sums?.get(f.path)));
      const sorted = sortByPriority(prioritized);

      let alloc;
      let outFiles = res.files;
      if (conf.maxTokens) {
        alloc = await allocate(sorted, conf.maxTokens);
        outFiles = alloc.included.map(p => p.file);
      }

      spin.text = 'Generating markdown...';
      const md = await exportMarkdown({
        det, files: outFiles, tree: res.tree,
        scanned: res.totalScanned, excluded: res.totalExcluded,
        summaries: sums, alloc, git: gitCtx,
      });

      const outPath = resolve(conf.output ?? 'contextpack-output.md');
      await writeFile(outPath, md, 'utf-8');
      const totalTokens = countTokens(md);

      spin.succeed(chalk.green('Done!'));
      console.log(`\n  Language: ${det.language}`);
      if (det.framework) console.log(`  Framework: ${det.framework}`);
      console.log(`  Files: ${outFiles.length} included, ${res.totalExcluded}${alloc ? ` (+${alloc.excluded.length} over budget)` : ''} excluded`);
      console.log(`  Tokens: ${totalTokens.toLocaleString()}${conf.maxTokens ? ` / ${conf.maxTokens.toLocaleString()} budget` : ''}`);
      console.log(`  Output: ${outPath}\n`);
    } catch (err) {
      spin.fail(chalk.red('Failed'));
      console.error(err);
      process.exit(1);
    }
  });

program
  .command('init')
  .description('Create .contextpack.yml')
  .action(async () => {
    const conf = `maxTokens: 128000\noutput: contextpack-output.md\nmaxDepth: 20\n# exclude:\n#   - "*.test.ts"\n`;
    await writeFile(resolve('.contextpack.yml'), conf, 'utf-8');
    console.log(chalk.green('✓ Created .contextpack.yml'));
  });

program
  .command('watch')
  .description('Auto-regenerate on git commit')
  .action(async () => {
    console.log(chalk.cyan('Watching for git commits... (Ctrl+C to stop)'));
    await program.parseAsync(['node', 'contextpack', 'generate']);

    const { stat } = await import('node:fs/promises');
    const { join } = await import('node:path');
    const root = resolve('.');
    let last = 0;
    
    try { last = (await stat(join(root, '.git/HEAD'))).mtimeMs; } catch {}

    const timer = setInterval(async () => {
      try {
        const s = await stat(join(root, '.git/refs/heads'));
        if (s.mtimeMs > last) {
          last = s.mtimeMs;
          console.log(chalk.cyan('\n↻ Regenerating...'));
          await program.parseAsync(['node', 'contextpack', 'generate']);
        }
      } catch {}
    }, 3000);

    process.on('SIGINT', () => { clearInterval(timer); process.exit(0); });
  });

// default
program.action(() => program.help());

program.parse();
