# Changelog

All notable changes to **vouyce** will be documented in this file.

## [0.1.0] — 2026-03-08

### Added
- Core voice profile management (create, list, show, edit, delete)
- SQLite database with versioned migrations
- Content checking against voice profiles (vocabulary, tone, style rules)
- Style guide generation (HTML + markdown)
- Commander.js CLI with `--json` support
- Profile import/export (JSON)
- Seed profiles: CubiCrew brand voice, Vince LinkedIn voice
- MCP server (stdio JSON-RPC)
- Vitest test suite
- CI pipeline (Node 18/20/22)
