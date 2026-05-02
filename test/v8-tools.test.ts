/**
 * v8.0 Tool Parameter Validation Tests
 * 
 * These tests verify that the new v8 tools are correctly defined in the plugin
 * with proper parameter schemas, required fields, and type constraints.
 * No API mocking — just structural/validation tests.
 */

import * as fs from 'fs';
import * as path from 'path';

const INDEX_PATH = path.join(__dirname, '..', 'index.ts');

// Read index.ts once
const indexSource = fs.readFileSync(INDEX_PATH, 'utf-8');

function assertContains(haystack: string, needle: string, label: string): void {
  if (!haystack.includes(needle)) {
    throw new Error(`FAIL: ${label} — expected source to contain "${needle}"`);
  }
}

function assertToolRegistered(name: string): void {
  assertContains(indexSource, `name: '${name}'`, `Tool ${name} is registered`);
}

// ── Test: All 6 new tools are registered ────────────────────────────────────

const NEW_TOOLS = [
  'memtap_code',
  'memtap_transcribe',
  'memtap_communities',
  'memtap_graph_hygiene',
  'memtap_surprising',
  'memtap_graph_report',
];

let passed = 0;
let failed = 0;

for (const tool of NEW_TOOLS) {
  try {
    assertToolRegistered(tool);
    console.log(`  ✅ ${tool} registered`);
    passed++;
  } catch (err: any) {
    console.error(`  ❌ ${err.message}`);
    failed++;
  }
}

// ── Test: memtap_code has correct action enum ───────────────────────────────

try {
  assertContains(indexSource, "'languages', 'stats', 'symbols', 'calls'", 'memtap_code action enum');
  console.log('  ✅ memtap_code action enum correct');
  passed++;
} catch (err: any) {
  console.error(`  ❌ ${err.message}`);
  failed++;
}

// ── Test: memtap_transcribe validates supported formats ─────────────────────

const EXPECTED_FORMATS = ['mp3', 'm4a', 'wav', 'flac', 'ogg', 'webm', 'mp4', 'mov', 'avi', 'mkv'];
try {
  for (const fmt of EXPECTED_FORMATS) {
    assertContains(indexSource, `'${fmt}'`, `transcribe supports ${fmt}`);
  }
  console.log('  ✅ memtap_transcribe supports all 10 formats');
  passed++;
} catch (err: any) {
  console.error(`  ❌ ${err.message}`);
  failed++;
}

// ── Test: memtap_transcribe has 25MB limit ──────────────────────────────────

try {
  assertContains(indexSource, '25 * 1024 * 1024', 'transcribe 25MB limit');
  console.log('  ✅ memtap_transcribe has 25MB limit');
  passed++;
} catch (err: any) {
  console.error(`  ❌ ${err.message}`);
  failed++;
}

// ── Test: memtap_communities has correct actions ────────────────────────────

try {
  assertContains(indexSource, "'list', 'compute', 'get'", 'memtap_communities action enum');
  console.log('  ✅ memtap_communities action enum correct');
  passed++;
} catch (err: any) {
  console.error(`  ❌ ${err.message}`);
  failed++;
}

// ── Test: memtap_graph_report has format param ──────────────────────────────

try {
  assertContains(indexSource, "'json', 'markdown'", 'memtap_graph_report format enum');
  console.log('  ✅ memtap_graph_report format enum correct');
  passed++;
} catch (err: any) {
  console.error(`  ❌ ${err.message}`);
  failed++;
}

// ── Test: Hook enhancements exist ───────────────────────────────────────────

try {
  assertContains(indexSource, 'auto-transcribe', 'auto-transcribe hook');
  assertContains(indexSource, '/code/symbols', 'AST capture hook');
  console.log('  ✅ Hook enhancements (auto-transcribe + AST capture) present');
  passed++;
} catch (err: any) {
  console.error(`  ❌ ${err.message}`);
  failed++;
}

// ── Test: Version header updated ────────────────────────────────────────────

try {
  assertContains(indexSource, 'v8.0.0', 'version header');
  console.log('  ✅ Version header updated to v8.0.0');
  passed++;
} catch (err: any) {
  console.error(`  ❌ ${err.message}`);
  failed++;
}

// ── Test: Existing tools still present ──────────────────────────────────────

const EXISTING_TOOLS = [
  'memtap_scan', 'memtap_recall', 'memtap_remember', 'memtap_health',
  'memtap_intent', 'memtap_manage', 'memtap_analyze', 'memtap_find_in_code',
  'memtap_files', 'memory_recall', 'memory_store', 'memory_forget', 'memory_search',
];

try {
  for (const tool of EXISTING_TOOLS) {
    assertToolRegistered(tool);
  }
  console.log(`  ✅ All ${EXISTING_TOOLS.length} existing tools still present`);
  passed++;
} catch (err: any) {
  console.error(`  ❌ ${err.message}`);
  failed++;
}

// ── Summary ─────────────────────────────────────────────────────────────────

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
