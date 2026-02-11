import { encode } from "gpt-tokenizer";

// ============================================================
// MATH PROOF LANGUAGE → AGENT COMMUNICATION
// Steal EVERYTHING from mathematical notation
// ============================================================

interface MathNotation {
  symbol: string;
  name: string;
  mathMeaning: string;
  agentUse: string;
  englishReplaces: string;
  category: string;
}

const notation: MathNotation[] = [
  // QUANTIFIERS
  { symbol: "∀", name: "for all", mathMeaning: "universal quantifier", agentUse: "apply to all", englishReplaces: "for every / for all / for each", category: "quantifier" },
  { symbol: "∃", name: "exists", mathMeaning: "existential quantifier", agentUse: "found / exists", englishReplaces: "there exists / I found / it exists", category: "quantifier" },
  { symbol: "∄", name: "not exists", mathMeaning: "negated existential", agentUse: "not found / missing", englishReplaces: "does not exist / was not found / is missing", category: "quantifier" },

  // SET OPERATIONS
  { symbol: "∈", name: "in", mathMeaning: "element of", agentUse: "is in / member of", englishReplaces: "is in the / is a member of / is contained in", category: "set" },
  { symbol: "∉", name: "not in", mathMeaning: "not element of", agentUse: "not in / excluded", englishReplaces: "is not in / is not a member of", category: "set" },
  { symbol: "⊂", name: "subset", mathMeaning: "subset of", agentUse: "part of / contained in", englishReplaces: "is a subset of / is part of / is contained within", category: "set" },
  { symbol: "∪", name: "union", mathMeaning: "set union", agentUse: "combine / merge", englishReplaces: "combined with / merged with / together with", category: "set" },
  { symbol: "∩", name: "intersect", mathMeaning: "set intersection", agentUse: "overlap / common", englishReplaces: "the overlap between / the common elements of", category: "set" },
  { symbol: "∅", name: "empty", mathMeaning: "empty set", agentUse: "none / null / empty / zero results", englishReplaces: "no results / empty / null / nothing / none found", category: "set" },
  { symbol: "|S|", name: "cardinality", mathMeaning: "size of set", agentUse: "count of", englishReplaces: "the number of / the count of / how many", category: "set" },
  { symbol: "{x∈S|P(x)}", name: "set builder", mathMeaning: "set of x in S where P holds", agentUse: "filter/query", englishReplaces: "find all X in Y such that Z / filter Y where Z", category: "set" },

  // LOGIC
  { symbol: "∧", name: "and", mathMeaning: "conjunction", agentUse: "and (both required)", englishReplaces: "and / as well as / in addition to", category: "logic" },
  { symbol: "∨", name: "or", mathMeaning: "disjunction", agentUse: "or (either)", englishReplaces: "or / alternatively / either X or Y", category: "logic" },
  { symbol: "¬", name: "not", mathMeaning: "negation", agentUse: "not / negate / invert", englishReplaces: "not / do not / is not / negate", category: "logic" },
  { symbol: "⇒", name: "implies", mathMeaning: "material conditional", agentUse: "if...then / causes", englishReplaces: "if X then Y / X causes Y / X leads to Y", category: "logic" },
  { symbol: "⇔", name: "iff", mathMeaning: "biconditional", agentUse: "if and only if", englishReplaces: "if and only if / exactly when / is equivalent to", category: "logic" },
  { symbol: "⊤", name: "true/top", mathMeaning: "tautology", agentUse: "success / pass / valid / true", englishReplaces: "the operation succeeded / the test passed / is valid", category: "logic" },
  { symbol: "⊥", name: "false/bottom", mathMeaning: "contradiction", agentUse: "fail / error / invalid / impossible", englishReplaces: "the operation failed / is invalid / is impossible / contradiction", category: "logic" },
  { symbol: "∴", name: "therefore", mathMeaning: "therefore", agentUse: "so / conclusion", englishReplaces: "therefore / so / as a result / consequently", category: "logic" },
  { symbol: "∵", name: "because", mathMeaning: "because", agentUse: "because / reason", englishReplaces: "because / since / the reason is / due to", category: "logic" },

  // ARROWS / MAPPINGS
  { symbol: "→", name: "maps to", mathMeaning: "function mapping", agentUse: "becomes / then / transforms to", englishReplaces: "transforms to / becomes / changes to / and then", category: "arrow" },
  { symbol: "←", name: "from", mathMeaning: "reverse mapping", agentUse: "from / depends on / caused by", englishReplaces: "comes from / depends on / is caused by / originates from", category: "arrow" },
  { symbol: "↔", name: "bidirectional", mathMeaning: "bijection", agentUse: "syncs with / mirrors", englishReplaces: "is synced with / mirrors / corresponds to", category: "arrow" },
  { symbol: "↦", name: "maps element", mathMeaning: "mapsto", agentUse: "specifically maps to", englishReplaces: "is specifically mapped to / is assigned to", category: "arrow" },

  // COMPARISON
  { symbol: "≡", name: "identical", mathMeaning: "identical/congruent", agentUse: "same as / equivalent", englishReplaces: "is identical to / is exactly the same as / is equivalent to", category: "comparison" },
  { symbol: "≠", name: "not equal", mathMeaning: "inequality", agentUse: "different / changed / not same", englishReplaces: "is not equal to / is different from / has changed from", category: "comparison" },
  { symbol: "≈", name: "approximately", mathMeaning: "approximation", agentUse: "roughly / about / similar", englishReplaces: "is approximately / is roughly / is about / is similar to", category: "comparison" },

  // OPERATORS / CHANGE
  { symbol: "Δ", name: "delta", mathMeaning: "change/difference", agentUse: "changes / diff / modifications", englishReplaces: "the changes are / I made the following modifications / the difference is", category: "operator" },
  { symbol: "Σ", name: "sigma", mathMeaning: "summation", agentUse: "total / aggregate / sum", englishReplaces: "the total is / the sum of / in aggregate", category: "operator" },
  { symbol: "∂", name: "partial", mathMeaning: "partial derivative", agentUse: "partial update / subset change", englishReplaces: "partially updated / changed only part of", category: "operator" },
  { symbol: "∞", name: "infinity", mathMeaning: "infinity", agentUse: "unlimited / no limit / forever", englishReplaces: "unlimited / has no limit / runs indefinitely / forever", category: "operator" },
  { symbol: "±", name: "plus-minus", mathMeaning: "plus or minus", agentUse: "add or remove / toggle", englishReplaces: "either add or remove / toggle on or off", category: "operator" },

  // PROOF STRUCTURE
  { symbol: "□", name: "QED", mathMeaning: "end of proof", agentUse: "done / complete / verified", englishReplaces: "the task is complete / I have finished / everything is done and verified", category: "proof" },
  { symbol: "⊢", name: "yields", mathMeaning: "proves/derives", agentUse: "returns / produces / yields", englishReplaces: "this returns / this produces / this yields / the output is", category: "proof" },
  { symbol: "≜", name: "defined as", mathMeaning: "definition", agentUse: "is defined as / set to / initialized", englishReplaces: "is defined as / is set to / is initialized as / let X equal", category: "proof" },

  // LATIN ABBREVIATIONS (from proofs/academia)
  { symbol: "s.t.", name: "such that", mathMeaning: "subject to constraint", agentUse: "where / such that / filtered by", englishReplaces: "such that / where / subject to the constraint that", category: "latin" },
  { symbol: "w.r.t.", name: "with respect to", mathMeaning: "with respect to", agentUse: "regarding / concerning / about", englishReplaces: "with respect to / regarding / concerning / in relation to", category: "latin" },
  { symbol: "w.l.o.g.", name: "WLOG", mathMeaning: "without loss of generality", agentUse: "this generalizes / applies broadly", englishReplaces: "without loss of generality / this applies in general / this generalizes to", category: "latin" },
  { symbol: "i.e.", name: "that is", mathMeaning: "id est", agentUse: "meaning / specifically", englishReplaces: "that is to say / in other words / what I mean is", category: "latin" },
  { symbol: "e.g.", name: "for example", mathMeaning: "exempli gratia", agentUse: "for example / like", englishReplaces: "for example / for instance / such as / like", category: "latin" },
  { symbol: "cf.", name: "compare", mathMeaning: "confer", agentUse: "see also / compare with / related", englishReplaces: "compare with / see also / refer to / is related to", category: "latin" },
  { symbol: "N.B.", name: "note well", mathMeaning: "nota bene", agentUse: "important note / watch out", englishReplaces: "please note that / it's important to note that / be aware that", category: "latin" },
  { symbol: "iff", name: "if and only if", mathMeaning: "biconditional", agentUse: "exactly when / iff", englishReplaces: "if and only if / exactly when / is true precisely when", category: "latin" },
  { symbol: "resp.", name: "respectively", mathMeaning: "respectively", agentUse: "respectively / in order", englishReplaces: "respectively / in that order / correspondingly", category: "latin" },
  { symbol: "QED", name: "proof complete", mathMeaning: "quod erat demonstrandum", agentUse: "task done, verified correct", englishReplaces: "the task is complete and has been verified to be correct", category: "latin" },
];

console.log("╔════════════════════════════════════════════════════════════════╗");
console.log("║     MATH PROOF LANGUAGE → AGENT COMMUNICATION                ║");
console.log("╚════════════════════════════════════════════════════════════════╝\n");

// Token analysis for each
let totalEn = 0;
let totalMath = 0;

const cats = ["quantifier", "set", "logic", "arrow", "comparison", "operator", "proof", "latin"];
const catNames: Record<string, string> = {
  quantifier: "QUANTIFIERS (∀ ∃ ∄)",
  set: "SET THEORY (∈ ⊂ ∪ ∩ ∅)",
  logic: "LOGIC (∧ ∨ ¬ ⇒ ⊤ ⊥)",
  arrow: "ARROWS (→ ← ↔)",
  comparison: "COMPARISON (≡ ≠ ≈)",
  operator: "OPERATORS (Δ Σ ∂ ∞)",
  proof: "PROOF STRUCTURE (□ ⊢ ≜)",
  latin: "LATIN ABBREVIATIONS",
};

for (const cat of cats) {
  const items = notation.filter(n => n.category === cat);
  console.log(`  ── ${catNames[cat]} ──\n`);

  for (const n of items) {
    const symTok = encode(n.symbol).length;
    const enTok = encode(n.englishReplaces.split(" / ")[0]!).length;
    totalEn += enTok;
    totalMath += symTok;

    console.log(`    ${n.symbol.padEnd(12)} ${n.name.padEnd(20)} Agent: ${n.agentUse}`);
    console.log(`    ${"".padEnd(12)} Replaces: "${n.englishReplaces.split(" / ")[0]}" [${enTok}→${symTok} tok]`);
    console.log();
  }
}

console.log("════════════════════════════════════════════════════════════════");
console.log("REAL-WORLD EXAMPLES — Math proof style agent messages:\n");

const examples = [
  {
    english: "Search the src directory for all TypeScript files that import the auth module, and for each one, update the import to use the new v2 API",
    math: "∀f∈src/ s.t. f imports auth → Δ{import:auth→auth/v2}",
  },
  {
    english: "I checked and the config file does not exist, so I created it with the default settings. All tests pass.",
    math: "∄cfg → +cfg{defaults} □ ⊤ tests",
  },
  {
    english: "The function returns either a User object or null. If null, it means the user was not found in the database.",
    math: "fn ⊢ User ∨ ∅. ∅ ⇒ ∄user∈db",
  },
  {
    english: "I made the following changes: renamed 'getData' to 'fetchUser', added error handling for the 404 case, removed the deprecated retry logic, and updated all 12 files that reference this function.",
    math: "Δ{getData→fetchUser, +err:404, -retryLogic} ∀refs (|refs|=12)",
  },
  {
    english: "The bug exists because the validation function doesn't check for null email addresses. I fixed it by adding a null check, and now all tests pass including the new edge case test.",
    math: "∵ validate ¬check null email. Δ{+null-guard} □ ⊤ tests+1",
  },
  {
    english: "There are 47 files in the components directory. 12 of them use the old API, and those are the ones that need updating. The rest are fine and don't need any changes.",
    math: "|components/|=47. {f∈components/ | f uses oldAPI} → |12| need Δ. rest ⊤",
  },
  {
    english: "This task is blocked because it depends on the database migration being completed first. Once that's done, I can proceed with updating the API endpoints.",
    math: "⊣ ∵ ←db-migration. db-migration□ → Δapi endpoints",
  },
  {
    english: "I found approximately 200 occurrences of the deprecated function across the codebase. About 150 are in test files, which can be safely updated in bulk. The remaining 50 in source files need careful individual review with respect to their specific error handling.",
    math: "∃≈200 deprecated refs. ≈150∈tests → bulk Δ. ≈50∈src → manual review w.r.t. err handling",
  },
];

for (const ex of examples) {
  const enTok = encode(ex.english).length;
  const mathTok = encode(ex.math).length;
  const ratio = enTok / mathTok;

  console.log(`  EN [${String(enTok).padStart(3)} tok]: "${ex.english}"`);
  console.log(`  ⚡ [${String(mathTok).padStart(3)} tok]: ${ex.math}`);
  console.log(`  ${ratio.toFixed(1)}x compression`);
  console.log();
}

// Total up the examples
const exEnTotal = examples.reduce((s, e) => s + encode(e.english).length, 0);
const exMathTotal = examples.reduce((s, e) => s + encode(e.math).length, 0);

console.log("════════════════════════════════════════════════════════════════");
console.log(`EXAMPLE TOTALS: ${exEnTotal} → ${exMathTotal} tokens = ${(exEnTotal/exMathTotal).toFixed(1)}x compression`);
console.log();
console.log("════════════════════════════════════════════════════════════════");
console.log("THE COMPLETE GRAMMAR — MATH PROOF STYLE:\n");
console.log("  QUANTIFY:  ∀ (for all)  ∃ (exists)  ∄ (not found)  |X| (count)");
console.log("  SETS:      ∈ (in)  ∉ (not in)  ⊂ (part of)  ∪ (merge)  ∩ (common)  ∅ (empty/null)");
console.log("  LOGIC:     ∧ (and)  ∨ (or)  ¬ (not)  ⇒ (if→then)  ⇔ (iff)");
console.log("  STATUS:    ⊤ (pass/true)  ⊥ (fail/error)  □ (done/QED)  ⚠ (warning)");
console.log("  CHANGE:    Δ{+add, -rm, old→new}  ∂ (partial)  ± (toggle)");
console.log("  COMPARE:   ≡ (same)  ≠ (different)  ≈ (roughly)");
console.log("  ARROWS:    → (then/becomes)  ← (from/depends)  ↔ (syncs)");
console.log("  RESULT:    ⊢ (returns/yields)  Σ (total)  ∞ (unlimited)");
console.log("  RELATE:    ∵ (because)  ∴ (therefore)  ≜ (defined as)");
console.log("  LATIN:     s.t. (such that)  w.r.t. (regarding)  i.e.  e.g.  cf.  N.B.  resp.  QED");
console.log("  QUERY:     {x∈S | P(x)} (find all x in S where P)");
console.log("  ERRORS:    404 403 500 409 400 408 (HTTP codes)");
console.log("  DEV:       LGTM NIT WIP PTAL CRUD noop P0 (jargon)");
console.log("  UNIX:      cat grep ls rm cp mv (commands as verbs)");
