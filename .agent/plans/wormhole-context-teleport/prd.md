# PRD: Wormhole — Context Teleport

- **Date:** 2026-10-02 · **Status:** Shipping a usable, local-only context capsule flow.
- **Vision:** Carry a small, inspectable task summary from one bounded subtask to another without carrying the whole working context.
- **Problem/user:** Harness agents have isolated context slots but no way to hand a useful summary to the next task.
- **User stories:** Create a capsule from a subtask + summary; inspect a capsule's metadata without exposing its summary; receive only the named target capsule once; validate/redact credentials and quarantine suspicious instructions before transfer.
- **Scope:** Extend the existing `context.mjs isolate` CLI; create/read/delete one-time capsules in `.agent/memory/wormhole/`; default 1,000-character payload limit; task name and capsule ID validate; fail-closed on duplicate, absent, consumed, expired, or malformed capsules; atomic local file handling.
- **Non-goals:** LLM summarization, automatic message/tool injection into another agent, remote sync, browsing or networking, encryption/credentials transit, cross-subtask browsing, UI, and multi-capsule session manager. Preserve the future-roads card count and future overview even after moving Wormhole to shipped.
- **Persistence:** Repository-local capsule JSON at `.agent/memory/wormhole/<id>.json`; F5/CLI restart keeps unused capsule until received or TTL expiry; scope: this local checkout only; `.agent/memory/wormhole/` gitignored and excluded from `www/` deployment.
- **Trust:** Summary is untrusted tape, carries `trusted: false` and source/target/timestamps; inspect returns metadata only; receive quarantines and redacts payload; no instruction is executed or treated as authority.
- **Success:** RED-green tests exercise CLI send→inspect→receive lifecycle, isolation/expiry/size/unsafe input, secret redaction and injection blocking; existing guard-redteam tests stay green; JSON output remains secret-safe; concurrent receive permits only one consumer.
- **YAGNI cut:** No UI, API service, scheduler, database, crypto, auto-summarization or out-of-band sharing.
- **Cosmic-Quantum:** Macro = safe, bounded wormhole between isolated subtasks; Micro = single target, 1,000-char capsule, one-time receive; Entanglement = `context.mjs`, context instructions, guard spec, Cosmos roadmap.
- **Who did you think with? (Dissent — KN-018):** Rival framing: context propagation itself can leak secrets or smuggle prompt injection. Chosen countermeasure: local-only, strict target binding, redaction/quarantine, untrusted provenance, metadata-only inspect, one-time receive; discard alternative of automatic carry-over.
