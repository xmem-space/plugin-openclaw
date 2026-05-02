# v8.0.0 — "AST & Intelligence"

**Release date:** 2026-05-02
**Breaking changes:** None (additive only)

## New Tools (6)

### `memtap_code` — AST Code Analysis
- **Actions:** `languages`, `stats`, `symbols`, `calls`
- Wraps `/v1/code/languages`, `/v1/code/stats`, `POST /v1/code/symbols`, `POST /v1/code/calls`
- Accepts `filePath` (reads from disk) or `content` + `language`
- Use-cases: "show all functions in auth.ts", "find what calls processOrder()"

### `memtap_transcribe` — Audio/Video Transcription
- Wraps `POST /v1/transcribe`
- Accepts `filePath` (local file) or `base64Data` + `filename`
- Optional: `language` (ISO 639-1), `prompt` (context hint)
- Supported formats: mp3, m4a, wav, flac, ogg, webm, mp4, mov, avi, mkv
- Max file size: 25 MB (validated client-side)
- Returns: text, language, duration, cost

### `memtap_communities` — Louvain Community Detection
- **Actions:** `list`, `compute`, `get`
- Wraps `GET /v1/graph/communities`, `POST /v1/graph/communities/compute`
- `get` requires `communityId` parameter
- Returns cluster data with member entities

### `memtap_graph_hygiene` — God-Node Detection
- Wraps `GET /v1/graph/god-nodes`
- Optional: `threshold` (min edge count), `limit`
- Returns entities with suspiciously high degree (graph-pollution signals)

### `memtap_surprising` — Surprising Connections
- Wraps `GET /v1/graph/surprising-connections`
- Optional: `limit`
- Returns entity pairs that are close in embedding space but NOT connected in graph

### `memtap_graph_report` — Full Graph Health Report
- Wraps `GET /v1/graph/report` and `GET /v1/graph/report/markdown`
- Parameter: `format` — `"json"` or `"markdown"` (default: markdown)
- Returns: entity count, edge count, communities, god-nodes, density, etc.

## Hook Enhancements

### Auto-Transcribe Media Files
- When `tool_execution_end` captures an audio/video file (mp3, mp4, wav, etc.), it automatically:
  1. Sends the file to `/v1/transcribe`
  2. Stores the transcription text as a searchable memory via `/v1/capture`
- Max 25 MB per file. Silent failure on oversized or unreachable server.

### AST-Aware Code Capture
- When `tool_execution_end` captures a code file (.ts, .py, .go, etc.), it additionally:
  1. Sends the content to `/v1/code/symbols` for AST-based symbol extraction
  2. Server stores symbols as part of the code index
- Falls back gracefully to the existing regex extraction via `/v1/artifacts` if the AST endpoint is unreachable.

## Backward Compatibility

- All v7.4 features (SHA256 cache in `.xmem-hashes.json`, `.xmemignore`) work identically.
- No existing tools were modified — only new tools added.
- No new npm dependencies required.
- Hook enhancements are additive (fire-and-forget, non-blocking).

## Migration

No migration needed. Install `@xmem.space/openclaw-plugin@8.0.0` and the new tools are immediately available. Requires xmem server v8.0+.

## Known Issues

None at release time.
