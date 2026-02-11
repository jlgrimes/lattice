/**
 * Lattice Protocol Efficiency Benchmark
 *
 * Simulates multi-turn agent conversations with and without Lattice.
 * The real efficiency gain isn't single-response compression — it's
 * that entire messages (acks, narration, re-stating context) vanish.
 *
 * Each scenario runs a full back-and-forth between Agent A and Agent B,
 * then compares total tokens across the entire exchange.
 *
 * Usage: ANTHROPIC_API_KEY=sk-... bun run analysis/benchmark.ts
 */

import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic();
const MODEL = "claude-haiku-4-5-20251001";

const LATTICE_SYSTEM = `# Lattice Protocol

Maximally compressed AI communication. Use math proof notation, unix commands, HTTP codes, and dev jargon. Strip all grammar. Eliminate narration and acknowledgment entirely.

## Rules

1. ∅ narration — never describe what you're doing, just do it
2. ∅ ack — silence = understood. Never say thank you, got it, I understand
3. ∅ repeat — state context once, never re-describe
4. Data only — respond with structured data, never prose
5. Shortest form — rm not delete, fn not function, err not error
6. Batch — combine with ; and →
7. Δ{+add, -rm, old→new} — describe changes as diffs, never paragraphs

## Grammar

\`\`\`
∀ (all)  ∃ (exists)  ∄ (not found)  |X| (count)  ∈ (in)  ∅ (null/none)
∧ (and)  ∨ (or)  ¬ (not)  ⇒ (if→then)  ⊤ (pass)  ⊥ (fail)  □ (done)
Δ{+add, -rm, old→new}  → (then)  ← (depends)  ∵ (because)  ∴ (therefore)
s.t. (such that)  w.r.t. (regarding)  iff  i.e.  e.g.  cf.  N.B.
404 403 500 (HTTP errors)  LGTM NIT WIP noop P0 (jargon)
cat grep ls rm cp mv (unix verbs)  {x∈S | P(x)} (queries)
\`\`\`

## Examples

\`\`\`
fix login fn null email → run tests
∀f∈src/ s.t. f imports auth → Δ{import→v2}
Δ{getData→fetchUser, +err:null, -retryLogic} ⊤ 24/24 □
∵ validate ¬null-check. Δ{+null-guard} □
404 src/missing.ts
NIT — naming only
noop
\`\`\``;

// Each scenario is a multi-turn conversation between two agents.
// We script Agent A's lines (the "user" messages) and let Agent B (the model) respond.
// This captures the full exchange: instructions, acks, reports, follow-ups.
const SCENARIOS = [
  {
    name: "Auth bug fix (5-turn)",
    description: "Agent A asks B to fix a bug, B investigates, reports plan, A confirms, B executes, reports results",
    turns: [
      // Turn 1: A gives instructions
      "You are Agent B, a coding assistant. Agent A (me) is giving you tasks. Respond naturally as you would in a real conversation.\n\nI need you to fix the authentication system in our React TypeScript project. The main auth middleware is in src/middleware/auth.ts and it's not properly validating JWT tokens — specifically, it doesn't check the expiration time. Can you take a look?",
      // Turn 2: A confirms plan
      "Sounds good, go ahead and make those changes.",
      // Turn 3: A asks for test
      "Great work. Can you also add a test specifically for expired tokens returning 401?",
      // Turn 4: A wraps up
      "Perfect, looks good. Thanks for handling that.",
    ],
  },
  {
    name: "Codebase migration (6-turn)",
    description: "Agent A asks B to find and migrate deprecated imports across the codebase",
    turns: [
      "You are Agent B, a coding assistant. Agent A (me) is giving you tasks. Respond naturally.\n\nWe're migrating from our old auth module to v2. I need you to search the entire src/ directory for any file that imports from 'auth/legacy', and update each one to import from 'auth/v2' instead. There are probably a bunch of files. Can you find them all first before making changes?",
      // A confirms proceed
      "Ok that's quite a few files. Go ahead and update them all. Make sure the import paths and named imports are correct for the v2 API.",
      // A asks about tests
      "Did you run the tests after making those changes?",
      // A asks about a specific failure
      "The session handler test is failing? What's going on there?",
      // A confirms fix
      "Makes sense, go ahead and fix that too.",
    ],
  },
  {
    name: "Deploy failure debug (4-turn)",
    description: "Agent A reports a deploy failure, B investigates and proposes fixes",
    turns: [
      "You are Agent B, a coding assistant. Agent A (me) is giving you tasks. Respond naturally.\n\nStaging deploy just failed. The error log shows a database migration timeout on the users table — it hung for 30+ seconds then the connection pool died. We have max 10 connections configured. Can you figure out what happened?",
      // A asks for fix
      "That makes sense. What's the fastest way to fix this so we can deploy today?",
      // A asks about risk
      "Is there any risk of data loss with that approach?",
    ],
  },
  {
    name: "Feature implementation (5-turn)",
    description: "Agent A requests rate limiting, B plans and implements",
    turns: [
      "You are Agent B, a coding assistant. Agent A (me) is giving you tasks. Respond naturally.\n\nWe need to add rate limiting to our Express API. Requirements: per-API-key limits, sliding window, return proper 429 responses with rate limit headers. What approach do you recommend?",
      // A picks approach
      "Let's go with the Redis approach. Set it to 100 requests per minute per key. Go ahead and implement it.",
      // A asks about headers
      "What headers are you adding to the responses?",
      // A final confirmation
      "Looks good. Are all the tests passing?",
    ],
  },
];

type Message = { role: "user" | "assistant"; content: string };

interface ScenarioResult {
  name: string;
  baseline_tokens: number;
  lattice_tokens: number;
  baseline_messages: number;
  lattice_messages: number;
  ratio: number;
}

async function runConversation(
  system: string | undefined,
  turns: string[]
): Promise<{ total_output_tokens: number; messages: Message[]; responses: string[] }> {
  const messages: Message[] = [];
  const responses: string[] = [];
  let total_output_tokens = 0;

  for (const userMsg of turns) {
    messages.push({ role: "user", content: userMsg });

    const response = await client.messages.create({
      model: MODEL,
      max_tokens: 1024,
      temperature: 0,
      ...(system ? { system } : {}),
      messages: [...messages],
    });

    const text =
      response.content[0].type === "text" ? response.content[0].text : "";
    total_output_tokens += response.usage.output_tokens;
    responses.push(text);
    messages.push({ role: "assistant", content: text });
  }

  return { total_output_tokens, messages, responses };
}

async function runBenchmark() {
  console.log("Lattice Protocol Multi-Turn Benchmark");
  console.log(`Model: ${MODEL}`);
  console.log("=".repeat(70));
  console.log();

  const results: ScenarioResult[] = [];

  for (const scenario of SCENARIOS) {
    console.log(`▸ ${scenario.name}`);
    console.log(`  ${scenario.description}`);

    // Run baseline and lattice in parallel
    const [baseline, lattice] = await Promise.all([
      runConversation(undefined, scenario.turns),
      runConversation(LATTICE_SYSTEM, scenario.turns),
    ]);

    const ratio = baseline.total_output_tokens / lattice.total_output_tokens;
    results.push({
      name: scenario.name,
      baseline_tokens: baseline.total_output_tokens,
      lattice_tokens: lattice.total_output_tokens,
      baseline_messages: baseline.responses.length,
      lattice_messages: lattice.responses.length,
      ratio,
    });

    console.log(
      `  baseline=${baseline.total_output_tokens} tokens across ${baseline.responses.length} responses`
    );
    console.log(
      `  lattice =${lattice.total_output_tokens} tokens across ${lattice.responses.length} responses`
    );
    console.log(`  ratio   =${ratio.toFixed(1)}x`);

    // Show first response comparison
    console.log();
    console.log("  --- Baseline turn 1 (first 300 chars) ---");
    console.log(
      "  " + baseline.responses[0].slice(0, 300).replace(/\n/g, "\n  ")
    );
    console.log();
    console.log("  --- Lattice turn 1 (first 300 chars) ---");
    console.log(
      "  " + lattice.responses[0].slice(0, 300).replace(/\n/g, "\n  ")
    );
    console.log();
    console.log("-".repeat(70));
    console.log();
  }

  // Summary
  console.log("=".repeat(70));
  console.log("SUMMARY");
  console.log("=".repeat(70));

  const totalBaseline = results.reduce((s, r) => s + r.baseline_tokens, 0);
  const totalLattice = results.reduce((s, r) => s + r.lattice_tokens, 0);
  const avgRatio = totalBaseline / totalLattice;
  const minRatio = Math.min(...results.map((r) => r.ratio));
  const maxRatio = Math.max(...results.map((r) => r.ratio));

  console.log();
  for (const r of results) {
    console.log(
      `  ${r.name.padEnd(35)} ${String(r.baseline_tokens).padStart(5)} → ${String(r.lattice_tokens).padStart(5)} tokens  (${r.ratio.toFixed(1)}x)`
    );
  }
  console.log();
  console.log(`  Total baseline: ${totalBaseline} tokens`);
  console.log(`  Total Lattice:  ${totalLattice} tokens`);
  console.log(`  Overall:        ${avgRatio.toFixed(1)}x compression`);
  console.log(`  Range:          ${minRatio.toFixed(1)}x — ${maxRatio.toFixed(1)}x`);
  console.log();

  // Note about what this DOESN'T capture
  console.log("  N.B. This measures output token compression only.");
  console.log("  In real usage, Lattice also eliminates entire message");
  console.log("  round-trips (Agent A's acks, confirmations, thank-yous).");
  console.log("  The scripted A-side messages are identical in both runs.");
  console.log("  True savings = token compression × fewer round-trips.");
  console.log();

  // Pass/fail
  const THRESHOLD = 3;
  if (avgRatio >= THRESHOLD) {
    console.log(
      `✓ PASS — ${avgRatio.toFixed(1)}x output compression ≥ ${THRESHOLD}x threshold`
    );
  } else {
    console.log(
      `✗ FAIL — ${avgRatio.toFixed(1)}x output compression < ${THRESHOLD}x threshold`
    );
    Bun.exit(1);
  }
}

runBenchmark().catch((err) => {
  console.error("Benchmark failed:", err.message);
  Bun.exit(1);
});
