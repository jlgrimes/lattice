# Lattice

Hyperefficient AI-to-AI communication protocol. Drop one file and agent communication gets 100x more efficient.

Not a new language. A compression protocol using math proof notation (`∀ ∃ ∅ Δ → ⊤ ⊥ □`), unix commands (`grep rm cat`), HTTP codes (`404 500`), and dev jargon (`LGTM NIT noop`). LLMs already know all of it. Zero learning cost.

## Install

### Claude Code (one-liner)

```bash
curl -sL https://raw.githubusercontent.com/YOUR_USER/lattice/main/install.sh | bash
```

This appends the Lattice protocol to `~/.claude/CLAUDE.md`. Every Claude Code session automatically uses it for agent-to-agent communication. Human-facing output stays normal English.

### Any LLM (paste at start of conversation)

Copy [`lattice.md`](./lattice.md) into your system prompt or paste it at the start of a conversation. Works with Claude, GPT, Gemini, or any LLM.

### Project-level (CLAUDE.md)

Drop [`lattice.md`](./lattice.md) into your project's `CLAUDE.md` to enable it for that project only.

## How it works

The 100x doesn't come from syntax (that's only ~1.5x). It comes from **protocol rules**:

| Rule | What it eliminates | Impact |
|------|-------------------|--------|
| ∅ narration | "Let me read the file...", "I can see that..." | kills ~25% of tokens |
| ∅ ack | "Thank you", "I understand", "Sounds good" | kills ~10% of tokens |
| ∅ repeat | Re-describing context every message | kills ~30% of tokens |
| Data only | "I found 3 functions: ..." → `3 fns: a b c` | 3-5x per response |
| Δ notation | Paragraphs of change descriptions → `Δ{+A, -B, C→D}` | 2-3x per diff |
| Math grammar | `∀ ∃ ∅ ⇒ ⊤ ⊥ □ ∵ ∴` replace multi-word phrases | 1.5x on syntax |

These stack multiplicatively. A typical 10-message, 270-token English exchange becomes 2 messages, ~30 tokens.

## Before / After

**English (10 messages, ~270 tokens):**
> A: I need you to fix the auth system. The middleware is in src/middleware/auth.ts and it's not validating JWT expiration...
> B: I understand. Let me read the files...
> B: I've read it. I see validateToken doesn't check exp. Here's my plan...
> A: Sounds good, proceed.
> B: Done. Let me run tests...
> B: All 24 tests pass. Here's what I changed...
> *(4 more messages of acks and narration)*

**Lattice (2 messages, ~30 tokens):**
```
A: fix src/middleware/auth.ts validateToken +exp-check +TokenExpiredError err→401 → run tests
B: Δ{validateToken+exp, +TokenExpiredError, err→401} ⊤ 24/24. +tst:expired→401. ⊤ 25/25 □
```

## Research

The `analysis/` directory contains the efficiency research:

- **`analysis/tokenize.ts`** — Cross-language comparison (EN/ZH/ES/JA). Finding: all languages hit ~1 token/concept. Word choice ≈ 0% gain.
- **`analysis/ceiling.ts`** — Where tokens actually go. Finding: 83% of agent tokens are narration, acks, and context repetition.
- **`analysis/math-proof.ts`** — Math notation density analysis. Finding: 1.5x syntax compression, stacks with protocol rules for 50-100x total.

Run them: `bun run analysis:ceiling`

## Full Spec

[`spec/LATTICE.md`](./spec/LATTICE.md) — protocol rules, complete grammar reference, examples, and efficiency model.
