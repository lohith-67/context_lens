# 📦 ContextPack

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![TypeScript](https://img.shields.io/badge/language-TypeScript-blue.svg)
![Node](https://img.shields.io/badge/node-%3E%3D20.0.0-green.svg)

**ContextPack** is a lightning-fast, intelligent CLI tool designed to bundle your entire codebase into a single, highly-optimized Markdown file. It's built specifically to provide maximum context to Large Language Models (LLMs) like ChatGPT, Claude, and Gemini without blowing up your token budget.

Instead of blindly copying files, ContextPack understands your project. It detects your stack, reads your `.gitignore`, analyzes your Git history, and prioritizes the most important files (like entry points, configs, and frequently edited files) while leaving behind the noise.

## ✨ Features

- **🧠 Token-Aware Budgeting**: Set a hard limit on tokens (e.g., `128000` for GPT-4). ContextPack fits the most critical parts of your app first, dropping low-priority files to stay within the limit.
- **🔍 Smart Prioritization**: Entry points (`main.ts`, `app.tsx`), configuration files, and `package.json` are prioritized over tests, lockfiles, and deep utilities.
- **🌳 Git History Integration**: ContextPack checks your git history to find out which files change most frequently and bumps their priority. It automatically ignores noisy commits (like dependency bumps or merges).
- **🛠️ Zero-Config Framework Detection**: Automatically detects 30+ frameworks and languages (Next.js, React, Django, Rust, Go, FastAPI, etc.) and shapes the output accordingly.
- **⚡ Blazing Fast**: Fully local. No API calls. Ignores binaries, respects `.gitignore`, and handles huge monorepos with ease.

---

## 🚀 Installation

You can run ContextPack directly without installing it:

```bash
npx contextpack generate
```

Or install it globally for frequent use:

```bash
npm install -g contextpack
```

## 💻 Usage

Run `contextpack` in the root of any project directory.

```bash
# Basic usage — scans current directory and writes to contextpack-output.md
contextpack generate

# Specify a strict token budget (e.g., 50,000 tokens)
contextpack generate --budget 50000

# Specify a custom output file
contextpack generate -o my-app-context.md

# Skip Git analysis (faster generation)
contextpack generate --no-git

# Skip file summaries
contextpack generate --no-summaries
```

### Watching for Changes

Working with an LLM and want your context file to stay up to date? Run the watcher. It automatically regenerates the output file every time you make a git commit.

```bash
contextpack watch
```

## ⚙️ Configuration

ContextPack works beautifully out of the box, but you can customize it by running:

```bash
contextpack init
```

This generates a `.contextpack.yml` file in your project root:

```yaml
# Target token limit (default is 128,000 for standard LLMs)
# Use 200,000 for Claude 3 or 1,000,000 for Gemini 1.5 Pro
maxTokens: 128000

# Output file path
output: contextpack-output.md

# Maximum depth for directory scanning
maxDepth: 20

# Additional glob patterns to exclude (in addition to .gitignore)
exclude:
  - "*.test.ts"
  - "__tests__/**"
  - "docs/**"
```

## 🧠 How the Prioritization Works

When you have a massive codebase but a limited token window, not all files are created equal. ContextPack ranks your files using a dynamic scoring system:

1. **Top Priority**: Entry points (`src/index.ts`, `main.go`, `manage.py`), `README.md`
2. **High Priority**: Package manifests (`package.json`, `Cargo.toml`), Configuration files (`tsconfig.json`, `vite.config.ts`)
3. **Boosted**: Files that are frequently modified in Git (these are usually the core feature files).
4. **Normal Priority**: Standard source code files.
5. **Low Priority**: Test files, Type definition files (`.d.ts`).
6. **Lowest Priority / Penalized**: Lockfiles (`package-lock.json`), and unusually large source files (>100KB).

ContextPack starts filling the token budget from the top of this list and works its way down.

## 🔒 Privacy

ContextPack runs **100% locally**. It never sends your code to any external servers, APIs, or telemetry services. Your code stays on your machine.

## 🤝 Contributing

Contributions are welcome! Feel free to open an issue or submit a pull request if you want to add support for a new framework, language, or improve the token allocator.

## 📄 License

MIT
