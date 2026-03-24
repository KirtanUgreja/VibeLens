# VibeLens — Product & Architecture Bible
> "The X-Ray Vision for Vibe-Coded Projects"
> Version 1.0 | March 2026 | Confidential — Internal Use

---

## 1. Executive Summary

VibeLens is an open-source npm CLI tool that gives vibe coders — students, hackathon participants, and self-taught developers — instant visual understanding of any AI-generated codebase. With one command (`npx vibelens`), a localhost dev server opens a browser tab showing an interactive n8n-style node graph of the entire project: every file, React component, API route, and import/export dependency becomes a clickable node. Clicking any node surfaces a static summary of the functions and methods inside — or an AI-generated deep explanation if the user provides their own API key (BYOK).

The problem is validated and massive: 40%+ of junior developers admit to deploying AI-generated code they don't fully understand (2025 Medium analysis), 25% of Y Combinator's Winter 2025 batch had codebases that were 95% AI-generated (TechCrunch 2025), and the "vibe coding hangover" was formally named by Fast Company in September 2025. VibeLens is the antidote — not a code linter, not a quality tool, but a **comprehension layer** that makes AI-generated projects legible to the humans who shipped them.

---

## 2. Problem Statement — With Real Statistics

| Stat | Source | Implication |
|------|--------|-------------|
| 41% of all code being written is now AI-generated | Medium, Oct 2025 | Most student projects are substantially AI-authored |
| 40%+ of junior devs deploy code they don't understand | Medium analysis, 2025 | Core user pain confirmed |
| 25% of YC W25 startups had ~95% AI-generated codebases | TechCrunch, March 2025 | Even funded teams have this problem |
| AI-generated code has 2.4x more abstraction layers than human code | Medium, 2025 | Code is structurally harder to read |
| "Vibe coding hangover" reported among senior engineers in "development hell" | Fast Company, Sept 2025 | The pain scales up |
| AI co-authored code has 1.7x more major issues vs human-written code | CodeRabbit analysis, Dec 2025 | Students can't even identify what's wrong |
| 63% of developers spend more time debugging AI code than it would have taken to write it themselves | Medium, 2025 | Comprehension gap = time loss |

**The Core Pain:** A student uses Bolt, Lovable, Cursor, or Replit to vibe-code a project. 48 hours later they have a working app they can demo — but when someone asks "how does the login work?" or "where does the API get called?", they have no answer. They can't debug it, can't extend it, and can't explain it. Existing tools (madge, arkit, dependency-cruiser) produce static SVG diagrams that require Graphviz installation, are not interactive, show no summaries, and feel like engineering artifacts rather than learning tools.

---

## 3. Target Users & Personas

**Persona 1 — The Hackathon Hustler**
- Name: Arjun, 20, Pune
- Job: 3rd-year CS engineering student
- Device: MacBook Air M2
- Pain: Built a full-stack app at HackMIT in 36 hours using Cursor + Claude. Won the round but can't present the architecture to judges or explain what any file does.
- Workaround: Pastes code into ChatGPT and asks "what does this file do?" one by one — takes 45 mins and loses context
- Goal: Understand the project structure well enough to demo confidently and extend the app post-hackathon

**Persona 2 — The Bootcamp Graduate**
- Name: Priya, 24, Bengaluru  
- Job: Self-taught developer, 6 months into her first dev job
- Device: Windows laptop + Chrome
- Pain: Inherits a Next.js + Prisma codebase at work that was partially vibe-coded by her team. Has no idea which API routes connect to which components, or what the middleware chain looks like.
- Workaround: Manually reads each file top-to-bottom, makes notes in Notion — takes 3+ days
- Goal: Get a bird's-eye view in under 5 minutes so she can start contributing

**Persona 3 — The CS Professor's Student**
- Name: Ravi, 21, IIT Kharagpur
- Job: Final-year student, working on a minor project with AI tools
- Device: Ubuntu laptop
- Pain: Professor asks "walk me through your code architecture" in viva. Ravi built it with Replit Agent and can only say "the AI did it."
- Workaround: None — he's just guessing
- Goal: A tool he can actually point to during presentations that explains his own project

---

## 4. Market Research — TAM/SAM/SOM

**Developer Tools Market (Global)**
- TAM: $28.7 Billion (2025, Allied Market Research — global developer tools market)
- Growth Rate: 22.4% CAGR through 2030

**Vibe Coding Tools Segment (Global)**
- By March 2026, over 100 million developers globally use AI coding tools regularly (GitHub Copilot has 77M users alone)
- Vibe coding tools (Bolt, Lovable, Cursor, Replit) collectively saw billions in valuation in 2025
- The comprehension/visualization layer for this segment is essentially **uncaptured whitespace**

**Student Developer Market (India)**
- India produces 1.5 million engineering graduates per year (AICTE 2024)
- ~60% of CS students now use AI coding tools regularly (estimated from industry reports)
- ~900,000 potential Indian student users in Year 1 addressable set

**VibeLens SAM (Global npm-installing developers who vibe-code):**
- ~15 million active developers who regularly use AI coding tools and ship personal/student projects
- SAM = 15M developers × realistic OSS penetration of 0.5% = **75,000 active users Year 1** (conservative)

**SOM (Realistic 18-month target):**
- 5,000–15,000 GitHub stars
- 2,000–8,000 weekly npm downloads
- This is achievable: `madge` (basic dependency graph, no AI, no UI) has 4,300+ GitHub stars from organic dev community growth

---

## 5. Competitive Analysis

| Tool | What It Does | Interactive? | AI Summaries? | CLI Install? | Vibe-Coder Friendly? | Funding |
|------|-------------|:---:|:---:|:---:|:---:|--------|
| **arkit** | Generates SVG/PNG architecture diagrams from JS/TS | ❌ Static | ❌ | ✅ npx | ❌ | OSS |
| **madge** | Module dependency graph, finds circular deps | ❌ Static | ❌ | ✅ | ❌ | OSS |
| **dependency-cruiser** | Validates + visualizes deps, CI-focused | ❌ | ❌ | ✅ | ❌ | OSS |
| **CodeCharta** | 3D city-map of codebase metrics | ✅ 3D | ❌ | Complex setup | ❌ | OSS/Enterprise |
| **CodeGraph (npm)** | Semantic knowledge graph for AI agents | ❌ (for AI) | ❌ | ✅ | ❌ | OSS |
| **Lucidchart** | Manual diagram creation, collaborative | ✅ | ❌ | ❌ (web) | ❌ | $200M+ funded |
| **CodeFlower** | D3 tree viz of file sizes | ✅ | ❌ | ❌ (web) | ❌ | OSS |
| **VibeLens** ⭐ | Live n8n-style interactive graph, BYOK AI summaries | ✅ | ✅ BYOK | ✅ npx | ✅ Built for this | OSS |

**The Gap VibeLens Fills:** Every existing tool is either (a) static output requiring additional software, (b) not interactive in a browser, (c) has no AI comprehension layer, or (d) is built for senior devs doing architecture reviews — not for students trying to understand what they shipped.

---

## 6. Product Vision & North Star Metric

**Vision:** VibeLens is the "readme that writes itself" — every vibe-coded project becomes instantly explainable, navigable, and presentable, without any manual documentation effort.

**North Star Metric:** **Weekly Active Projects Analyzed** — the number of unique project directories that run `vibelens` in a given week. This reflects genuine value delivery better than downloads (which include one-time tries).

**Secondary Metrics:**
- GitHub Stars (community health)
- npm weekly downloads (adoption)
- AI key activation rate (BYOK usage = proxy for depth of engagement)
- Average session time on the graph UI (comprehension quality)

---

## 7. MVP Feature List

| Feature | Description | Priority | Est. Build Time |
|---------|-------------|----------|----------------|
| CLI entry point (`npx vibelens`) | Zero-install, runs in any project directory | P0 | 3 days |
| AST parser — JS/TS | Parse files using @babel/parser + detect imports/exports | P0 | 5 days |
| File & folder node graph | Render project structure as interactive ReactFlow nodes | P0 | 5 days |
| Import/export edge connections | Draw edges between files based on import statements | P0 | 4 days |
| Static node summary on click | Show file name, exports, functions, line count in side panel | P0 | 3 days |
| Local dev server (Express) | Serve the React graph UI on localhost:4242 | P0 | 2 days |
| Auto-open browser | Open the graph URL automatically after `npx vibelens` | P0 | 1 day |
| React component detection | Identify React components + their props in JSX/TSX files | P1 | 4 days |
| API route detection | Detect Express routes + Next.js API routes as special nodes | P1 | 3 days |
| BYOK AI summary | On click, call OpenAI/Anthropic API with file context | P1 | 4 days |
| Mini-map + zoom/pan | Navigation controls for large codebases | P1 | 2 days |
| Dark/light mode | Respect system preference | P2 | 1 day |
| Search nodes | Filter nodes by filename or function name | P2 | 2 days |
| Python support (FastAPI/Flask) | AST parsing for .py files | P2 | 5 days |

**MVP Total (P0 features only): ~23 developer-days ≈ 4–5 weeks for a 2-person team.**

---

## 8. Product Roadmap

### Phase 1 — Foundation (Month 1–3): "It Works"
- Ship P0 MVP: `npx vibelens` works on any JS/TS project
- Support Next.js, React, Express, Node.js projects
- Static summaries on node click
- GitHub repo + README + demo GIF
- Launch on Product Hunt, Hacker News (Show HN), Reddit r/webdev

### Phase 2 — Intelligence (Month 4–9): "It Understands"
- BYOK AI summaries (OpenAI + Anthropic API support)
- React component tree with prop flow visualization
- API route → handler → database call tracing
- Python support (FastAPI, Flask)
- VS Code extension companion (open file from node click)
- Multi-root monorepo support
- Searchable node panel

### Phase 3 — Ecosystem (Month 10–18): "It's a Platform"
- Plugin API for custom analyzers
- GitHub Action: auto-generate architecture diagram in PRs
- Share-able read-only graph links (hosted, optional)
- Education partnerships: embed in coding bootcamp curricula
- Community templates for common project types

---

## 9. User Journey Map

| Step | Action | Emotion |
|------|--------|---------|
| 1 | Student finishes vibe-coding their project, it runs but they don't understand it | 😰 Anxious |
| 2 | They find VibeLens on GitHub/Product Hunt/a Reddit post | 🤔 Curious |
| 3 | Run `npx vibelens` in their project — no installation needed | 😮 Impressed ("that's it?") |
| 4 | Browser opens showing their project as a beautiful node graph | 🤩 Delighted |
| 5 | Click on a component node — see its props, functions, and what it imports | 💡 "Oh! NOW I get it" |
| 6 | Add their API key, click again — get a plain-English explanation of the file | 🧠 Genuinely learning |
| 7 | Share the graph with teammates / professors | 😎 Confident |
| 8 | Star the repo, share on Twitter | 🙏 Grateful |

---

## 10. Data Model (Local — No Database Needed)

VibeLens is fully local and stateless. The "data model" is an in-memory JSON structure generated at analysis time:

```typescript
// Core graph data structure (held in memory, served to browser)
interface ProjectGraph {
  metadata: {
    projectName: string;
    framework: "nextjs" | "react" | "express" | "node" | "unknown";
    analyzedAt: Date;
    totalFiles: number;
    totalNodes: number;
  };
  nodes: GraphNode[];
  edges: GraphEdge[];
}

interface GraphNode {
  id: string;                    // file path as unique ID
  type: "file" | "component" | "apiRoute" | "util" | "page" | "hook";
  data: {
    label: string;               // filename
    filePath: string;            // relative path
    exports: string[];           // exported functions/classes/consts
    imports: string[];           // what this file imports
    functions: FunctionInfo[];   // all functions found
    linesOfCode: number;
    aiSummary?: string;          // populated if BYOK used
  };
  position: { x: number; y: number }; // auto-layout via dagre
}

interface GraphEdge {
  id: string;
  source: string;        // importing file id
  target: string;        // imported file id
  type: "import" | "apiCall" | "componentUsage";
}

interface FunctionInfo {
  name: string;
  params: string[];
  isAsync: boolean;
  lineStart: number;
  lineEnd: number;
  jsdoc?: string;        // extracted if present
}
```

**Key Design Decision:** No database, no cloud, no accounts. All analysis runs locally. AI summaries are fetched on-demand via user's own API key. No user data ever leaves their machine unless they explicitly add a key.

---

## 11. API Design Overview

VibeLens has one internal API: the local Express server that the CLI spins up:

```
GET  /api/graph          → Returns full ProjectGraph JSON
GET  /api/node/:id       → Returns single node details  
POST /api/ai-summary     → Body: {nodeId, apiKey, provider} → Returns AI explanation
GET  /api/health         → Ping endpoint
GET  /                   → Serves the React UI (static build bundled with package)
```

The CLI analyzer writes to an in-memory store, the Express server reads from it, the React UI fetches via these endpoints. No persistence between sessions.

---

## 12. Production Architecture

> Note: VibeLens is a local CLI tool — there is no "production server" in the traditional sense. The "production architecture" applies to the npm package itself and any future hosted/cloud features.

### 12.1 — Architecture Principles (5 Laws for VibeLens)

1. **Local-First, Always**: No user code ever leaves the machine without explicit consent. Zero telemetry by default. Privacy is a feature, not a policy page.
2. **Zero-Config Launch**: `npx vibelens` must work in any JS/TS project without config files, without Graphviz, without Docker. If it requires setup, students won't use it.
3. **Incremental Analysis**: Large codebases (5,000+ files) must stream nodes progressively. Never block the UI waiting for full analysis — show partial graph immediately.
4. **Framework Agnostic, Framework Aware**: Detect the framework automatically and surface framework-specific node types (Next.js pages vs Express routes vs React components) without any user configuration.
5. **AI as Enhancement, Not Dependency**: The tool must be fully useful without any API key. AI summaries are a power-up, not the core. A student with no API key gets 90% of the value.

### 12.2 — System Overview

```
[User Terminal]
      │
      ▼ npx vibelens
[CLI Entry Point — Commander.js]
      │
      ├──► [File Walker — fast-glob]
      │         │ Scans project directory
      │         ▼
      │    [AST Parser — @babel/parser]
      │         │ Parses JS/TS/JSX/TSX
      │         ▼
      │    [Analyzer Modules]
      │         ├── ImportExportAnalyzer
      │         ├── ComponentDetector
      │         ├── APIRouteDetector
      │         └── FunctionExtractor
      │         │
      │         ▼
      │    [Graph Builder — dagre layout]
      │         │ Assigns x,y positions to nodes
      │         ▼
      │    [In-Memory Store]
      │
      └──► [Express Server — port 4242]
                │
                ├── GET /api/graph ──────────► [React UI — @xyflow/react]
                ├── POST /api/ai-summary ────► [OpenAI / Anthropic API via BYOK]
                └── GET / ──────────────────► [Bundled React static files]
```

### 12.3 — Layer-by-Layer Breakdown

#### CLI Layer
- **Tool**: Commander.js v12 + Node.js 18+
- **Why**: Lightest CLI framework. Zero dependencies beyond Node. `npx` support is native.
- **Entry command**: `vibelens [directory] [--port 4242] [--ignore node_modules,dist]`
- **Package size target**: < 5MB total (including bundled React UI)

#### File Analysis Layer
- **File Walker**: `fast-glob` — 3–5x faster than Node's native fs.readdir for large directories. Respects .gitignore automatically.
- **AST Parser**: `@babel/parser` + `@babel/traverse` — parses JS, JSX, TS, TSX without needing a TypeScript compiler installed. No peer dependencies on the user's project.
- **Why Babel over TypeScript Compiler API**: TypeScript compiler API requires the user's tsconfig.json to be valid and all dependencies installed. Babel parser runs on raw source text — works even on broken codebases.
- **Framework Detection**: Reads `package.json` → detects `next`, `react`, `express`, `fastapi` etc. Applies framework-specific analyzers.

#### Graph Rendering Layer (Browser)
- **Framework**: React 18 + Vite (bundled into the npm package as pre-built static files)
- **Graph Library**: `@xyflow/react` v12 — the exact library that powers n8n, used by Stripe and Typeform, MIT licensed, 22k+ GitHub stars
- **Layout Engine**: `dagre` — auto-positions nodes in a directed acyclic graph layout. Hierarchical left-to-right layout puts root files at left, leaves at right.
- **Why ReactFlow over Cytoscape.js**: ReactFlow has better React integration, superior node customization, built-in minimap/controls, and is actively maintained. Cytoscape is framework-agnostic but heavier.
- **Bundle size**: Target < 2MB gzipped for the UI (React + ReactFlow + minimal styling)

#### Local Server Layer
- **Tool**: Express.js 4.x (already in the npm ecosystem, adds ~500KB)
- **Port**: Default 4242 (configurable, avoids conflicts with 3000/8080)
- **Auto-open browser**: `open` npm package (cross-platform, 5KB)
- **Hot reload**: Express watches the in-memory store; React polls `/api/graph` every 2s for changes if user modifies code while vibelens is running.

#### AI Summary Layer
- **Providers**: OpenAI (gpt-4o-mini as default — cheap, fast) + Anthropic (claude-haiku-4-5 as default)
- **BYOK Flow**: User runs `vibelens --key sk-...` OR sets `OPENAI_API_KEY` / `ANTHROPIC_API_KEY` env vars. Key is held in process memory only, never written to disk.
- **Prompt Template**: "You are a code explainer for students. Explain this file in 3 bullet points: what it does, what functions it exports, and how it connects to the rest of the project. Keep it under 150 words. Code: [file contents]"
- **Cost per explanation**: ~$0.001 (gpt-4o-mini) to $0.003 (claude-haiku) per node. A 50-file project fully AI-explained costs < $0.15.

#### Observability (OSS project)
- **Error tracking**: Sentry free tier (optional, user opt-in only)
- **Download stats**: npm download count (public)
- **Community health**: GitHub Stars, Issues, PRs, Discord server

### 12.4 — Scaling Roadmap

| Stage | Users/Week | Architecture | Monthly Cost |
|-------|-----------|--------------|------|
| Launch | 0–500 | Pure npm package, zero server needed | ₹0 |
| Growth | 500–5K | GitHub Actions for CI, GitHub Pages for docs | ₹0 |
| Community | 5K–50K | Optional hosted share feature on Railway | ₹1,500–8,000 |
| Platform | 50K+ | Hosted cloud tier, Vercel/Railway, Supabase | ₹8,000–60,000 |

### 12.5 — Top 5 Bottlenecks for THIS Product

| # | Bottleneck | When It Hits | Fix |
|---|-----------|-------------|-----|
| 1 | **Large monorepos (10K+ files)** | Any project with node_modules not ignored | Stream nodes in batches of 100, show progress bar, auto-ignore `node_modules`, `dist`, `.next` |
| 2 | **Circular imports causing infinite loops** | Common in vibe-coded projects | Detect cycles with DFS before rendering, show them as red edges with a warning badge |
| 3 | **Babel parser failing on edge-case syntax** | Projects using obscure TS decorators or Stage-3 proposals | Graceful degradation: show the file as a node with "parse error" but don't crash the whole graph |
| 4 | **ReactFlow performance with 500+ nodes** | Large projects | Implement node virtualization — only render nodes in the current viewport. ReactFlow supports this natively. |
| 5 | **BYOK API rate limits** | User clicks AI summary on 20 nodes in quick succession | Client-side debounce (500ms) + queue with max 3 concurrent AI calls |

---

## 13. India-Specific Tech Choices

VibeLens is a pure OSS developer tool — India-specific payment or compliance integrations are not applicable at launch. However:

- **CDN for npm**: npm registry automatically CDN-serves globally via Fastly. Indian developers will get < 50ms install times from Mumbai CDN nodes.
- **GitHub Pages for docs**: GitHub serves from India-region CDN automatically.
- **Community channels**: WhatsApp groups for college coding clubs + Discord are the primary Indian dev community channels (not Slack, which has low Indian student adoption).
- **Language**: All documentation in plain English — not Indian languages — as the dev community is English-first.
- **Demo video**: Host on YouTube (widely accessible in India, unlike Loom which is blocked in some college networks).

---

## 14. Security & Compliance

Since VibeLens is a local CLI tool with no server, compliance is simple:

| Item | Status |
|------|--------|
| User code never leaves device | ✅ By design — no server, no telemetry |
| API keys never written to disk | ✅ Held only in process memory |
| DPDP Act 2023 | ✅ N/A — no personal data collected |
| No tracking/analytics by default | ✅ Opt-in Sentry only |
| npm package security | Action: Enable `npm audit` in CI, use Snyk free tier for dependency scanning |
| Supply chain attack surface | Use `lockfile-lint` to validate package-lock.json integrity |
| Responsible disclosure | Add SECURITY.md with contact email before public launch |

---

## 15. Observability & Incident Response

For an OSS CLI tool, "observability" means monitoring the health of the package itself:

- **npm download stats**: Monitor via npm trends weekly
- **GitHub Issues SLA**: Respond to bug reports within 48 hours (set in CONTRIBUTING.md)
- **CI/CD**: GitHub Actions runs tests + build on every PR
- **Release pipeline**: Semantic versioning (semver). Patch on bugfix, minor on new features, major on breaking changes.
- **Error reporting**: If tool crashes, output a clean error with `--debug` flag showing full stack trace. Never crash silently.

---

## 16. Cost Estimates

| Stage | Monthly Infra Cost (₹) | What's Running |
|-------|----------------------|----------------|
| Launch (0–1K users/week) | ₹0 | Pure npm, GitHub free, GitHub Pages |
| Early Growth (1K–10K) | ₹0–1,500 | Add Sentry free tier, Railway for optional hosted feature |
| Traction (10K–50K) | ₹1,500–8,000 | Railway Pro + Supabase for share feature |
| Scale (50K+) | ₹8,000–40,000 | Vercel + Supabase Pro + CDN |

**Build Cost (2-person team, no salary — pure tooling):**
- Domain (vibelens.dev or similar): ~₹1,500/year (Namecheap)
- GitHub Pro: ₹0 (free for public repos)
- NPM publishing: ₹0
- CI/CD (GitHub Actions): ₹0 (free for public repos)
- **Total Year 1 infra cost: < ₹5,000**

---

## 17. Tech Stack Summary Table

| Layer | Technology | Free Tier? | Cost at Scale |
|-------|-----------|:---:|------|
| CLI framework | Commander.js | ✅ | ₹0 |
| File walker | fast-glob | ✅ | ₹0 |
| AST parser | @babel/parser + @babel/traverse | ✅ | ₹0 |
| Graph layout | dagre | ✅ | ₹0 |
| Local server | Express.js | ✅ | ₹0 |
| Graph UI | React 18 + @xyflow/react v12 | ✅ MIT | ₹0 |
| UI build | Vite | ✅ | ₹0 |
| AI (BYOK) | OpenAI gpt-4o-mini / Claude Haiku | User pays | User pays |
| Package registry | npm | ✅ | ₹0 |
| Source control | GitHub | ✅ | ₹0 |
| CI/CD | GitHub Actions | ✅ | ₹0 |
| Docs | GitHub Pages / Docusaurus | ✅ | ₹0 |
| Error tracking | Sentry (opt-in) | ✅ | ₹0–1,500 |
| Domain | Namecheap | ❌ | ₹1,500/yr |

---

## 18. Team Structure

### MVP Phase (Today — 2 people)
- **Person 1**: CLI + AST analysis + Express server (Backend/Node focus)
- **Person 2**: React UI + ReactFlow graph + BYOK AI integration (Frontend focus)
- Both share: GitHub issues, testing, documentation, community management

### Post-Launch — if community grows (virtual contributors)
- Open source contributors handle: additional language parsers, new framework detectors, UI themes
- Community manager role (0.5 FTE): Handles Discord, GitHub issues, Twitter

### If Monetized Later (Seed stage)
- CTO: Architecture + code review
- Frontend Lead: Graph UI + design system  
- Backend Lead: Hosted cloud feature + auth
- DevRel: Community, content, conferences

---

## 19. Go-to-Market Strategy

**Channel 1 — GitHub + Hacker News (Global, Free)**
- Ship the MVP with an excellent README with a demo GIF showing the tool on a real Next.js project
- Post "Show HN: VibeLens — a CLI that turns any vibe-coded project into a clickable node map"
- Target: 200+ upvotes → 500+ GitHub stars in Week 1
- Timeline: Week 1 of launch

**Channel 2 — Reddit + Dev.to (Community, Free)**
- Post on r/webdev, r/learnprogramming, r/reactjs with real before/after screenshots
- Write a dev.to article: "I built a tool that finally helped me understand the code I vibe-coded"
- Target: 50K post impressions, 1K+ GitHub stars Month 1
- Timeline: Week 1–4 post-launch

**Channel 3 — Indian College Coding Clubs + Hackathons**
- Reach hackathon organizers (HackMIT India equivalents: Hack36, DevHack, InOut) — offer VibeLens as the "official project visualizer" for their events
- Reach college coding clubs via WhatsApp and Discord
- Target: 10 college clubs in Month 1, 50 by Month 3
- Timeline: Month 1–3

---

## 20. Technical Risk Register

| Risk | Likelihood | Impact | Mitigation | Owner |
|------|-----------|--------|------------|-------|
| Babel parser fails on complex TypeScript | High | Medium | Graceful degradation — show node without functions | Backend dev |
| ReactFlow too slow for 1000+ node projects | Medium | High | Implement viewport culling + node clustering | Frontend dev |
| Another OSS project ships same idea first | Low | High | Ship fast. Get to GitHub stars before others. Speed is the moat. | Both |
| BYOK API key accidentally logged to console | Low | Critical | Never log request bodies; audit all console.log before release | Both |
| npm package gets abandoned (maintainer burnout) | Medium | Medium | Document codebase well so community can fork + continue | Both |
| Framework detection wrong (React vs Next.js) | High | Low | Fall back to generic file nodes if detection fails | Backend dev |

---

## 21. Glossary

- **Vibe Coding**: Programming by describing intent in natural language to an AI, accepting generated code without fully reviewing it (coined by Andrej Karpathy, Feb 2025)
- **AST (Abstract Syntax Tree)**: A tree representation of source code that lets programs analyze code structure without executing it
- **BYOK (Bring Your Own Key)**: A pattern where users supply their own AI API key — the tool doesn't pay for or proxy AI calls
- **ReactFlow / @xyflow/react**: An open-source React library for building interactive node-based editors and flow charts — the same library used by n8n
- **dagre**: A JavaScript library for laying out directed graphs automatically in a readable hierarchical structure
- **Node (graph)**: A box in the visual graph, representing a file, component, or API route
- **Edge (graph)**: A line connecting two nodes, representing an import/dependency relationship
- **TAM/SAM/SOM**: Total Addressable Market / Serviceable Addressable Market / Serviceable Obtainable Market
