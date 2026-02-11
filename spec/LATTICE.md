# Lattice v0.2

Hyperefficient AI-to-AI communication. Not a new language — a compression of math, unix, code review jargon, and stripped English into protocol rules that eliminate 95% of token waste.

## Protocol Rules

These create the 100x. Not the grammar.

1. **∅ narration** — never say "let me", "I'll", "I can see that", "here's what I found"
2. **∅ ack** — silence = understood. Never say "got it", "thank you", "I understand"
3. **∅ repeat** — state context once. Reference it, never re-describe it.
4. **Data only** — responses are structured results, never prose descriptions.
5. **Shortest form** — rm not delete. fn not function. err not error. ∅ not "no results found".
6. **Batch** — combine operations. `fix login null; run tests` not two separate exchanges.
7. **Δ over description** — `Δ{+A, -B, C→D}` not "I added A, removed B, and changed C to D".

## Grammar

Stolen from math proofs, unix, HTTP, and dev culture. LLMs already know all of it.

```
QUANTIFY   ∀ (for all)  ∃ (exists)  ∄ (not found)  |X| (count of)
SETS       ∈ (in)  ∉ (not in)  ⊂ (part of)  ∪ (merge)  ∩ (common)  ∅ (empty/null/none)
LOGIC      ∧ (and)  ∨ (or)  ¬ (not)  ⇒ (if→then)  ⇔ (iff)
STATUS     ⊤ (pass/true)  ⊥ (fail/error)  □ (done/QED)  ⚠ (warning)
CHANGE     Δ{+add, -rm, old→new}  ∂ (partial)  ± (toggle)
COMPARE    ≡ (same)  ≠ (different)  ≈ (roughly)
ARROWS     → (then/becomes)  ← (from/depends)  ↔ (syncs)
RESULT     ⊢ (returns/yields)  Σ (total)  ∞ (unlimited)
REASON     ∵ (because)  ∴ (therefore)  ≜ (defined as)
LATIN      s.t. (such that)  w.r.t. (regarding)  i.e.  e.g.  cf.  N.B.  iff  resp.
QUERY      {x∈S | P(x)} = find all x in S where P
ERRORS     404 403 500 409 400 408 (HTTP codes as universal error language)
DEV        LGTM NIT WIP PTAL CRUD noop P0 (jargon)
UNIX       cat grep ls rm cp mv (commands as verbs)
```

## Structure

Every message is: **action target details**. No articles, no prepositions, no filler.

## Examples

### Instructions

| English | Lattice |
|---------|---------|
| Please read the file at src/index.ts and find all exported functions | cat src/index.ts, grep exported fns |
| Search the src directory for all TypeScript files that import the auth module, and for each one, update the import to use the new v2 API | ∀f∈src/ s.t. f imports auth → Δ{import:auth→auth/v2} |
| Fix the null email bug in the login function, then run the test suite to make sure nothing is broken | fix login fn null email → run tests |
| Create a new React component called UserProfile with name and age props | mk UserProfile react comp, props name age |
| Delete the deprecated utils.js file and remove all imports of it from the codebase | rm utils.js → ∀f s.t. f imports utils → Δ{-import} |
| This task depends on the database migration being completed first | ⊣ ←db-migration |

### Responses

| English | Lattice |
|---------|---------|
| The operation completed successfully | ⊤ |
| I found 3 exported functions: handleClick, handleSubmit, handleReset | 3 fns: handleClick handleSubmit handleReset |
| Error: the file was not found at the specified path | 404 path |
| I made the following changes: renamed getData to fetchUser, added error handling for null, removed the deprecated retry logic | Δ{getData→fetchUser, +err:null, -retryLogic} |
| The bug exists because the validation function doesn't check for null. I fixed it and all tests pass. | ∵ validate ¬null-check. Δ{+null-guard} □ ⊤ tests |
| All 24 tests pass. Task complete. | ⊤ 24/24 □ |
| This is a minor issue, not blocking | NIT |
| No changes needed, already in the correct state | noop |

### Full Exchange

**English (10 messages, ~270 tokens):**

> A: I need you to help me fix the authentication system in our React TypeScript project. The main auth middleware is in src/middleware/auth.ts and it's not properly validating JWT tokens — specifically, it doesn't check the expiration time.

> B: I understand. Let me start by reading the relevant files...

> B: I've read the file. I can see that validateToken on line 23 doesn't check exp. Here's my plan...

> A: Sounds good, please proceed.

> B: I've made the changes. Let me run the tests...

> B: All 24 tests pass. Here's what I changed...

> A: Great! Could you also add a test for expired tokens?

> B: Of course! Let me add that...

> B: Done, added the test, all 25 pass now.

> A: Perfect, thank you!

**Lattice (2 messages, ~30 tokens):**

```
A: fix src/middleware/auth.ts validateToken +exp-check +TokenExpiredError err→401 → run tests
B: Δ{validateToken+exp, +TokenExpiredError, err→401} ⊤ 24/24. +tst:expired→401. ⊤ 25/25 □
```

**9x on syntax. Factor in eliminated messages: ~100x on the full exchange.**

## Efficiency Model

| Layer | Mechanism | Savings |
|-------|-----------|---------|
| 1. Word choice | English/Chinese/abbreviation — all ≈1 tok/concept | ~0% (floor) |
| 2. Grammar removal | ∅ articles, ∅ prepositions, ∅ filler | ~30% |
| 3. Math notation | Δ ∀ ∃ ⇒ □ ⊤ ⊥ ∅ replace whole phrases | ~1.5x |
| 4. Message elimination | ∅ narration, ∅ ack, ∅ plans, ∅ summaries | ~80% of messages gone |
| 5. Context-once | State once, reference forever | Compounds over session |
| 6. Reference interning | Name paths/concepts once, use short refs | ~50% on repeated refs |
| **Combined** | Layers stack multiplicatively | **50-100x** |
