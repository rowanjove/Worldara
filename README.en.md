# Worldara

> Structured worldbuilding and canon governance platform for novelists, screenwriters, world architects, and TRPG game masters.

[简体中文 README](./README.md) · Current Version `v1.1.0`

[Windows x64 installer](https://github.com/rowanjove/Worldara/releases/download/v1.1.0/Worldara_1.1.0_x64-setup.exe) · [SHA-256](https://github.com/rowanjove/Worldara/releases/download/v1.1.0/Worldara_1.1.0_x64-setup.exe.sha256)

Requires WebView2. Verify the checksum before opening the unsigned installer.

Worldara is a standalone workspace engineered for expansive narratives and deep worldbuilding. Characters, timelines, territories, magic systems, factions, and manuscript chapters are organized into structured data models—continually checked for logical consistency and chronological continuity as you write.

---

## Interface Preview

The following screenshots are captured from the built-in demo world `The Amber Coast`.

| Overview | Entities |
| --- | --- |
| ![Overview](docs/screenshots/01-overview.png) | ![Entities](docs/screenshots/02-entities.png) |

| Relationship Graph | Chronological Timeline |
| --- | --- |
| ![Graph](docs/screenshots/03-graph.png) | ![Timeline](docs/screenshots/04-timeline.png) |

| World Map & Territories | Canon Integrity Validation |
| --- | --- |
| ![Map](docs/screenshots/05-map.png) | ![Canon](docs/screenshots/06-canon.png) |

| Knowledge Claims & Branches | Manuscript Workspace |
| --- | --- |
| ![Knowledge](docs/screenshots/07-knowledge.png) | ![Manuscript](docs/screenshots/08-manuscript.png) |

| Creative Proposals | Schema & Rule Builder |
| --- | --- |
| ![Proposals](docs/screenshots/09-proposals.png) | ![Schema](docs/screenshots/10-schema.png) |

| System & Themes |
| --- |
| ![Settings](docs/screenshots/11-settings.png) |

---

## Key Capabilities

### 1. Structured Entities & Relationship Topology
- **Granular Entity Schemas**: Built-in archetypes for Characters, Factions, Locations, Concepts, and Relics, with fully customizable custom fields, tags, and lifespans.
- **Topological Networks**: Bidirectional and unidirectional relations (lineage, alliance, allegiance, enmity) visualizable via graph networks.
- **Bidirectional Wiki Links & Hover Cards**: Use `[[Entity Name]]` syntax within any description or manuscript with instant auto-completion and rich preview cards.

### 2. Spatiotemporal Chronicles & Multi-Calendar Engine
- **Tick-Based Timeline**: Every historical event is pinned to an exact `World Tick` coordinate, supporting multi-POV progression and What-If branches.
- **Custom Calendar Support**: Define fictional epochs, year lengths, month cycles, and celestial periods with automatic cross-calendar conversion.
- **Multi-Grid Cartography**: Built-in canvas supporting Hexagonal, Square, and Triangular grids with multi-layer overlays, polygon boundaries, and coordinate distance calculation.

### 3. Canon Firewall & Deterministic Conflict Detection
- **Strict Canon vs. Draft Boundary**: New ideas, historical amendments, and AI-suggested content remain as reviewable proposals until explicitly approved into Canon.
- **Deterministic Rules Engine**: Automatically flags posthumous appearances, impossible travel speeds across spatial coordinates, and orphaned references.
- **Visual Rule Builder**: Build validation rules using an intuitive drag-and-drop builder without writing complex DSL code manually.

### 4. Manuscript Management & Foreshadowing Tracker
- **Hierarchical Manuscript Tree**: Organize long-form work across Works → Chapters → Scenes with POV tags, locations, and time anchors.
- **Foreshadowing Lifecycle Radar**: Track setup clues, narrative development, and resolution/abandonment to prevent dropped plot threads.
- **Character Presence Matrix**: Analyze character scene frequency and character-pair interactions across every chapter.

### 5. Full Data Ownership & World Bible Export
- **100% Private & Local**: Stores data in local SQLite or self-hosted PostgreSQL without mandatory cloud sync or tracking.
- **Publication-Ready World Bible**: One-click export into formatted Markdown books, portable JSON backups, or static read-only wikis.
- **Selective AI Collaboration**: Connect to any OpenAI-compatible API for brainstorming; AI suggestions are always strictly confined to draft proposals.

---

## Getting Started

### Method 1: Desktop Application (Recommended)

Worldara includes a bundled desktop experience built with Tauri v2 and Node SEA (Single Executable Application).
The Fastify backend launches silently with the application and terminates upon exit with zero configuration required.

#### Building Desktop Binary:
```powershell
# 1. Install dependencies
pnpm install

# 2. Package and build native desktop binary
pnpm desktop:build
```
Compiled binaries will be generated under `src-tauri/target/release/`.

---

### Method 2: Web Development Mode

For local browser development or LAN hosting.

#### Prerequisites:
- Node.js 20+
- pnpm 11+
- Windows PowerShell / Linux Bash / macOS Zsh

```powershell
# Install dependencies
pnpm install

# Start development servers (runs on local SQLite out-of-the-box)
pnpm dev
```
- Web Application: `http://localhost:3000`
- Backend API: `http://127.0.0.1:4000` (Health: `http://127.0.0.1:4000/health`)

#### Optional PostgreSQL Setup:
```powershell
# Start local Docker database
docker compose -f infra/compose/docker-compose.yml up -d

# Set environment and run migrations
$env:DATABASE_URL = 'postgres://worldcodex:worldcodex@localhost:54329/worldcodex'
$env:MIGRATE_ON_START = '1'
pnpm db:migrate

# Start servers
pnpm dev
```

---

## Monorepo Architecture

```text
├── apps/
│   ├── web/          # Next.js 15 workbench UI (React 19 / Konva Canvas / CSS Modules)
│   ├── api/          # Fastify 5 core HTTP API
│   ├── worker/       # Asynchronous task runner & outbox processor
│   └── mcp/          # Model Context Protocol (MCP) stdio server
├── packages/
│   ├── domain/       # Core domain types, relations, and schema migrations
│   ├── application/  # Application services (canon, temporal, validation orchestration)
│   ├── validator/    # Deterministic rule engine & DSL parser
│   ├── database-sqlite/ # SQLite local persistence adapter
│   ├── database/     # PostgreSQL adapter & Kysely migrations
│   ├── calendar/     # Fictional calendar conversion engine
│   ├── snapshot/     # Full-history world state snapshot generator
│   └── portable/     # JSON / ZIP / Markdown / GeoJSON import-export
├── src-tauri/        # Tauri v2 desktop shell & lifecycle supervisor
├── scripts/          # Desktop bundling & SEA blob generation scripts
└── docs/screenshots/ # Real application screenshots referenced in README
```

---

## Verification & Testing

```powershell
# Run workspace-wide typechecking and linting
pnpm check

# Execute automated test suites
pnpm test

# Production build test
pnpm build
```

---

## Related Projects

- **[INKREST](https://github.com/rowanjove/INKREST)**: Worldara focuses on structured worldbuilding, custom calendars, and grid maps (experimental). For end-to-end multi-agent long-form manuscript drafting, quality gates, and DOCX/EPUB/PDF publishing, see INKREST.

## License

Licensed under the [Apache License 2.0](./LICENSE).
The Worldara name, logo, and associated branding are proprietary.
