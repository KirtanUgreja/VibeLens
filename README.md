# 🔍 VibeLens

> **The X-Ray Vision for Vibe-Coded Projects**
> 
> VibeLens is a CLI tool that instantly visualizes any JS/TS codebase as a beautiful, interactive node graph with optional AI-powered explanations.

![VibeLens Demo](./demo.png) *(Add screenshot here later)*

## Features

- **Zero Config**: Run it in any React, Next.js, Express, or Node.js codebase.
- **Interactive Graph**: See files, components, and API routes as connected nodes.
- **Deep Analysis**: Extracts exports, imports, functions, hooks, and JSDoc.
- **Circular Dependency Detection**: Instantly see circular imports highlighted in red.
- **BYOK AI Summaries**: Plug in your OpenAI or Anthropic API key to get instant, plain-English explanations of any file.
- **Fully Local & Secure**: Your code never leaves your machine (unless you explicitly request an AI summary).

## Quick Start

```bash
# Run VibeLens in your current directory without installing anything
npx vibelens .
```

This will analyze the codebase, start a local server on port 4242, and automatically open the interactive graph in your browser.

## CLI Options

```bash
vibelens [directory] [options]

Options:
  --port <number>     Port for the local server (default: 4242)
  --ignore <patterns> Comma-separated glob patterns to ignore
  --key <api-key>     Optional: OpenAI/Anthropic API key for AI summaries
  --no-open           Do not automatically open the browser
  --debug             Enable verbose debug logging
  -h, --help          display help for command
```

## Contributing

1. Clone the repo
2. Run `npm install`
3. Run `npm run dev` to start the CLI in watch mode
4. In another terminal, run `cd ui && npm run dev` to start the React frontend
5. Go to `http://localhost:5173` for the UI UI development server

## License

MIT License
