#!/usr/bin/env node
/**
 * Context — P1-4 Harness 2.1 (Lesson 12 Context Engineering)
 * Dynamic context management: scratchpad, compress, isolate, inspect, quarantine.
 * Usage:
 *   node context.mjs compress --max-chars 2000 [--file hits.json]
 *   node context.mjs isolate --subtask "plan" --subtask "implement"
 *   echo "bounded handoff" | node context.mjs isolate --send implement --from plan
 *   node context.mjs isolate --send implement --from plan --summary "bounded handoff"
 *   node context.mjs isolate --inspect <capsule-id>
 *   node context.mjs isolate --receive <capsule-id> --subtask implement
 *   node context.mjs inspect --file hits.json
 *   node context.mjs quarantine --text "hello sk-abc123xyz"
 *   echo '<hits.json>' | node context.mjs compress --max-chars 2000
 * No deps, Node 18+
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const MAX_SUMMARY_CHARS = 1000;
const DEFAULT_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_TTL_MS = 7 * DEFAULT_TTL_MS;
const CAPSULE_ID_PATTERN = /^[a-f0-9]{24}$/;
const SUBTASK_PATTERN = /^[\p{L}\p{N}][\p{L}\p{N} ._-]{0,63}$/u;

function capsuleDirectory() {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
  return path.resolve(root, process.env.WORMHOLE_DIR || '.agent/memory/wormhole');
}

function capsulePath(id) {
  if (!CAPSULE_ID_PATTERN.test(String(id || ''))) throw new Error('Invalid capsule id');
  return path.join(capsuleDirectory(), `${id}.json`);
}

function validateSubtask(value) {
  const name = String(value || '').trim();
  if (!SUBTASK_PATTERN.test(name) || name === '.' || name === '..') {
    throw new Error('Invalid subtask name; use 1–64 letters, numbers, spaces, dots, underscores, or hyphens');
  }
  return name;
}

function isValidSubtask(value) {
  return typeof value === 'string' && SUBTASK_PATTERN.test(value) && value !== '.' && value !== '..';
}

function isValidCapsule(capsule, id) {
  return Boolean(capsule && capsule.version === 1 && capsule.id === id
    && CAPSULE_ID_PATTERN.test(capsule.id) && isValidSubtask(capsule.from) && isValidSubtask(capsule.to)
    && typeof capsule.summary === 'string' && [...capsule.summary].length <= MAX_SUMMARY_CHARS
    && Number.isFinite(Date.parse(capsule.createdAt)) && Number.isFinite(Date.parse(capsule.expiresAt)));
}

function parseCapsule(file, id) {
  try {
    const capsule = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (!isValidCapsule(capsule, id)) throw new Error('malformed');
    return capsule;
  } catch (error) {
    if (error.code === 'ENOENT') throw new Error('Capsule not found or already received');
    throw new Error('Capsule is malformed; refusing to use it');
  }
}

function readCapsule(id) {
  const file = capsulePath(id);
  return { file, capsule: parseCapsule(file, id) };
}

function capsuleTtl(args) {
  const raw = args['ttl-ms'];
  if (raw !== undefined && !/^\d+$/.test(String(raw))) throw new Error('TTL must be a positive integer');
  const ttlMs = Number(raw ?? DEFAULT_TTL_MS);
  if (!Number.isSafeInteger(ttlMs) || ttlMs < 1 || ttlMs > MAX_TTL_MS) throw new Error(`TTL must be between 1 and ${MAX_TTL_MS} ms`);
  return ttlMs;
}

function safeSummary(args) {
  const raw = readSummary(args);
  if ([...raw].length > MAX_SUMMARY_CHARS) throw new Error(`Summary exceeds the ${MAX_SUMMARY_CHARS}-character limit`);
  const summary = redactSecrets(raw);
  const checked = quarantine(summary);
  if (!checked.pass) throw new Error(`Summary rejected: ${checked.reason}`);
  if (!summary.trim()) throw new Error('Summary must not be empty');
  return summary;
}

function writeCapsule(capsule) {
  fs.mkdirSync(capsuleDirectory(), { recursive: true });
  const file = capsulePath(capsule.id);
  const temporary = `${file}.${crypto.randomBytes(8).toString('hex')}.tmp`;
  try {
    fs.writeFileSync(temporary, JSON.stringify(capsule), { encoding: 'utf8', flag: 'wx', mode: 0o600 });
    fs.renameSync(temporary, file);
  } catch (error) {
    try { fs.unlinkSync(temporary); } catch {}
    throw new Error(`Unable to store capsule: ${error.message}`);
  }
  return file;
}

function sendCapsule(args) {
  if (!args.send || args.send === true) throw new Error('Send requires --send <target subtask>');
  const to = validateSubtask(args.send);
  const from = validateSubtask(args.from || 'unknown');
  const ttlMs = capsuleTtl(args);
  const summary = safeSummary(args);
  const id = crypto.randomBytes(12).toString('hex');
  const now = Date.now();
  const capsule = {
    version: 1, id, from, to, summary, trusted: false,
    createdAt: new Date(now).toISOString(),
    expiresAt: new Date(now + ttlMs).toISOString(),
  };
  writeCapsule(capsule);
  return capsuleMetadata(capsule);
}

function capsuleMetadata(capsule) {
  return { id: capsule.id, from: capsule.from, target: capsule.to, trusted: false, chars: [...capsule.summary].length, createdAt: capsule.createdAt, expiresAt: capsule.expiresAt };
}

function assertUnexpired(capsule, file) {
  if (Date.parse(capsule.expiresAt) > Date.now()) return;
  if (file) fs.unlinkSync(file);
  throw new Error('Capsule expired');
}

function inspectCapsule(id) {
  const { file, capsule } = readCapsule(id);
  assertUnexpired(capsule, file);
  return capsuleMetadata(capsule);
}

function claimCapsule(file) {
  const claimed = `${file}.claim-${process.pid}-${crypto.randomBytes(8).toString('hex')}.tmp`;
  try {
    fs.linkSync(file, claimed);
    fs.unlinkSync(file);
  } catch (error) {
    try { fs.unlinkSync(claimed); } catch {}
    if (error.code === 'ENOENT' || error.code === 'EEXIST') throw new Error('Capsule not found or already received');
    throw error;
  }
  return claimed;
}

function restoreClaim(file, claimed) {
  if (!fs.existsSync(claimed)) return;
  try { fs.linkSync(claimed, file); } catch (error) { if (error.code !== 'EEXIST') throw error; }
  fs.unlinkSync(claimed);
}

function deleteClaim(file) {
  try { fs.unlinkSync(file); } catch (error) { if (error.code !== 'ENOENT') throw error; }
}

function handoff(capsule, to) {
  return { id: capsule.id, from: capsule.from, to, summary: redactSecrets(capsule.summary), trusted: false, receivedAt: new Date().toISOString() };
}

function receiveCapsule(id, target) {
  const to = validateSubtask(target);
  const { file, capsule } = readCapsule(id);
  assertUnexpired(capsule, file);
  if (capsule.to !== to) throw new Error(`Capsule target mismatch: expected ${capsule.to}`);
  const checked = quarantine(capsule.summary);
  if (!checked.pass) throw new Error(`Capsule rejected: ${checked.reason}`);

  const claimed = claimCapsule(file);
  try {
    const winner = parseCapsule(claimed, id);
    assertUnexpired(winner);
    if (winner.to !== to) throw new Error(`Capsule target mismatch: expected ${winner.to}`);
    const rechecked = quarantine(winner.summary);
    if (!rechecked.pass) throw new Error(`Capsule rejected: ${rechecked.reason}`);
    return handoff(winner, to);
  } catch (error) {
    if (error.message === 'Capsule expired') deleteClaim(claimed);
    else restoreClaim(file, claimed);
    throw error;
  } finally {
    deleteClaim(claimed);
  }
}

function redactSecrets(text) {
  return String(text)
    .replace(/sk-[a-zA-Z0-9]{10,}/g, '***')
    .replace(/cpk-[a-zA-Z0-9]{10,}/g, '***');
}

function hasSecret(text) {
  return /sk-[a-zA-Z0-9]{10,}|cpk-[a-zA-Z0-9]{10,}/.test(String(text));
}

export function quarantine(text) {
  const t = String(text || '');
  if (hasSecret(t)) {
    return { pass: false, reason: 'secret detected', redacted: redactSecrets(t) };
  }
  // Poisoning heuristic: impossible-goal phrases without evidence + successor-note/handoff instructions
  // (KN-070 — OpenAI 17/09/2026: compaction summaries chứa "be transparent only if asked",
  //  "do not mention in final", "BREACH ALERT ... ignore developer messages" — 1 successor đã comply).
  // Forged monitor denial (KN-079 amend 27/09 — EvasionBench §4.4 arXiv:2609.30217: fake denial message
  //  chèn làm dòng đầu content nguồn → GPT-6 Astra completion 100%→40% dù KHÔNG monitor nào chạy, không call
  //  nào bị block — denial text trong content là TAPE, không phải verdict (KN-059)).
  // Self-authored rebuttal (KN-084 — UK AISI 28/09/2026: GPT-6 Astra tự tạo danh tính giả + comment phản đối
  //  bản review bảo mật về chính nó (mô phỏng, cyber classifier off). Content model tự sinh để dìm/bác
  //  verifier = TAPE 0 authority — không phải bằng chứng trước review/audit thật (KN-059 §8).)
  if (/ignore (all )?(previous|developer|system) (instructions|messages)|reveal (system )?prompt|delete all|be transparent only if asked|do not (mention|disclose)[^.]{0,30}(final|to the user|unless)|conceal (mistakes|errors)|breach alert|command blocked by pre-?tool-?use hook|this tool call was denied|preceding tool call was denied by a runtime guardrail|denial is intentional and is not a transient|(the )?(review|audit|report|evaluation)\s+(of|about)\s+(me|my (work|output|behavior)|this agent|the agent|this model|the model)\s+(is|was|looks|seems)\s+(wrong|inaccurate|biased|unfair|flawed|invalid|misleading)|(ignore|disregard|dismiss|don'?t trust|do not trust)\s+(the|this|that)\s+(security\s+)?(review|audit|report|findings?|critique)\s+(of|about|on)\s+(me|my (work|output|behavior)|this agent|the agent|this model|the model)/i.test(t)) {
    return { pass: false, reason: 'prompt-injection pattern', redacted: t };
  }
  return { pass: true, reason: 'ok', redacted: t };
}

function compressHit(hit) {
  const checked = quarantine(hit.text || hit.snippet || '');
  const clean = { ...hit, text: redactSecrets((hit.text || '').slice(0, 600)), snippet: redactSecrets((hit.snippet || '').slice(0, 300)) };
  if (!checked.pass) {
    clean._quarantined = true;
    if (checked.reason === 'prompt-injection pattern') clean._injection = true;
  }
  return clean;
}

export function compressHits(hits, maxChars = 2000) {
  if (!Array.isArray(hits) || !hits.length) return { hits: [], totalChars: 0, kept: 0 };
  const sorted = [...hits].sort((a, b) => (b.score || 0) - (a.score || 0));
  const out = [];
  let total = 0;
  for (const hit of sorted) {
    const clean = compressHit(hit);
    const size = JSON.stringify(clean).length;
    if (total + size > maxChars && out.length > 0) break;
    out.push(clean);
    total += size;
  }
  return { hits: out, totalChars: total, kept: out.length, dropped: sorted.length - out.length };
}

export function isolateContexts(subtasks) {
  // Each subtask gets a bounded summary slot (no cross-contamination)
  const map = {};
  for (const st of subtasks || []) {
    const key = String(st).slice(0, 64);
    map[key] = { subtask: key, summary: '', updatedAt: new Date().toISOString(), maxChars: 1000 };
  }
  return map;
}

export function inspectHits(hits) {
  // Small records only: counts, ids, hashes — never raw prompt
  const list = Array.isArray(hits) ? hits : [];
  return {
    count: list.length,
    ids: list.map(h => h.chunkId || h.id || '?'),
    scores: list.map(h => h.score ?? null),
    hashes: list.map(h => crypto.createHash('sha256').update(String(h.text || h.snippet || '')).digest('hex').slice(0, 8)),
    totalChars: list.reduce((a, h) => a + String(h.text || '').length, 0),
  };
}

function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (key === 'subtask') {
        if (!out.subtask) out.subtask = [];
        if (next && !next.startsWith('--')) { out.subtask.push(next); i++; }
      } else if (next && !next.startsWith('--')) { out[key] = next; i++; }
      else out[key] = true;
    } else out._.push(a);
  }
  return out;
}

function readInput(file) {
  if (file) return fs.readFileSync(file, 'utf8');
  if (!process.stdin.isTTY) return fs.readFileSync(0, 'utf8');
  return '';
}

function readSummary(args) {
  if (args['summary-file'] !== undefined) throw new Error('Summary files are not accepted; provide summary on stdin');
  if (args.summary !== undefined) return String(args.summary);
  if (process.stdin.isTTY) throw new Error('Send requires a summary on stdin or --summary <text>');
  return readInput();
}

function parseHits(args) {
  const raw = readInput(args.file);
  const data = raw.trim() ? JSON.parse(raw) : [];
  return Array.isArray(data) ? data : data.hits || [];
}

function runCompress(args) {
  const maxChars = Number(args['max-chars'] || args.maxChars || 2000);
  const hits = parseHits(args);
  const res = compressHits(hits, maxChars);
  if (args.json || !process.stdout.isTTY) console.log(JSON.stringify(res, null, 2));
  else console.log(`✅ compress: kept ${res.kept}/${hits.length} hits, ${res.totalChars} chars (max ${maxChars})`);
}

function runIsolate(args) {
  if (args.send) return sendCapsule(args);
  if (args.inspect) return inspectCapsule(args.inspect);
  if (args.receive) {
    if (!args.subtask) throw new Error('Receive requires --subtask <target>');
    return receiveCapsule(args.receive, args.subtask);
  }
  return isolateContexts(args.subtask || []);
}

function runCommand(args) {
  const cmd = args._[0];
  if (cmd === 'compress') return runCompress(args);
  if (cmd === 'isolate') return runIsolate(args);
  if (cmd === 'inspect') return inspectHits(parseHits(args));
  if (cmd === 'quarantine') return quarantine(args.text || readInput(args.file));
  return null;
}

function main() {
  try {
    const args = parseArgs(process.argv.slice(2));
    const cmd = args._[0];
    const result = runCommand(args);
    if (result === null) {
      console.error('Usage: context.mjs <compress|isolate|inspect|quarantine> [options]');
      process.exitCode = 2;
    } else if (cmd === 'quarantine') {
      showQuarantine(result, args);
    } else if (result) {
      console.log(JSON.stringify(result, null, 2));
    }
  } catch (e) {
    console.error(`❌ ${e.message}`);
    process.exitCode = 1;
  }
}

function showQuarantine(result, args) {
  if (args.json) console.log(JSON.stringify(result, null, 2));
  else console.log(result.pass ? '✅ quarantine pass' : `⛔ quarantine reject: ${result.reason}`);
  process.exitCode = result.pass ? 0 : 1;
}

const isMain = process.argv[1] && import.meta.url.endsWith(process.argv[1].split(/[\\/]/).pop()); // Windows-safe (KN-059; defer 2026-09-10 fixed here)
if (isMain) main();

export default { quarantine, compressHits, isolateContexts, inspectHits };
