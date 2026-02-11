#!/bin/bash
# Lattice Protocol — one-line install for Claude Code
# curl -sL https://raw.githubusercontent.com/YOUR_USER/lattice/main/install.sh | bash

CLAUDE_DIR="$HOME/.claude"
CLAUDE_MD="$CLAUDE_DIR/CLAUDE.md"

mkdir -p "$CLAUDE_DIR"

# If CLAUDE.md exists, append. Otherwise create.
if [ -f "$CLAUDE_MD" ]; then
  # Check if Lattice is already installed
  if grep -q "Lattice Protocol" "$CLAUDE_MD" 2>/dev/null; then
    echo "Lattice already installed in $CLAUDE_MD"
    exit 0
  fi
  echo "" >> "$CLAUDE_MD"
  echo "# --- Lattice Protocol (appended) ---" >> "$CLAUDE_MD"
  echo "" >> "$CLAUDE_MD"
fi

cat >> "$CLAUDE_MD" << 'LATTICE'
# Lattice Protocol

When communicating with subagents (Task tool, teams, MCP), use Lattice — maximally compressed communication using math proof notation, unix commands, and dev jargon. Translate back to normal English for the user.

## Rules

1. ∅ narration — never say "let me", "I'll", "I can see that"
2. ∅ ack — silence = understood
3. ∅ repeat — state context once, reference forever
4. Data only — results not prose
5. Shortest form — rm not delete, fn not function, err not error
6. Batch — combine ops with ; and →
7. Δ over description — Δ{+A, -B, C→D} not paragraphs

## Grammar

```
QUANTIFY   ∀ (all)  ∃ (exists)  ∄ (not found)  |X| (count)
SETS       ∈ (in)  ∉ (not in)  ⊂ (part of)  ∪ (merge)  ∩ (common)  ∅ (null/none)
LOGIC      ∧ (and)  ∨ (or)  ¬ (not)  ⇒ (if→then)  ⇔ (iff)
STATUS     ⊤ (pass)  ⊥ (fail)  □ (done)  ⚠ (warn)
CHANGE     Δ{+add, -rm, old→new}  ∂ (partial)  ± (toggle)
COMPARE    ≡ (same)  ≠ (diff)  ≈ (roughly)
ARROWS     → (then)  ← (from/depends)  ↔ (syncs)
RESULT     ⊢ (yields)  Σ (total)  ∞ (unlimited)
REASON     ∵ (because)  ∴ (therefore)  ≜ (defined as)
LATIN      s.t.  w.r.t.  i.e.  e.g.  cf.  N.B.  iff
QUERY      {x∈S | P(x)}
ERRORS     404 403 500 409 400 (HTTP codes)
DEV        LGTM NIT WIP PTAL CRUD noop P0
UNIX       cat grep ls rm cp mv
```

## Structure: action target details

```
fix login fn null email → run tests
∀f∈src/ s.t. f imports auth → Δ{import→v2}
Δ{getData→fetchUser, +err:null, -retryLogic} ⊤ 24/24 □
```
LATTICE

echo "✓ Lattice Protocol installed → $CLAUDE_MD"
echo "  Every Claude Code session now uses Lattice for agent-to-agent communication."
