import { z } from "zod";

// ============================================================
// LATTICE SCHEMA — Source of truth for the Lattice language
// Every construct in the language is defined here as a Zod schema.
// Any agent or system can import these to validate or generate
// Lattice messages programmatically.
// ============================================================

// --- Intents (the verb — what to do) ---

export const Intent = z.enum([
  "?",  // query: read, get, ask, check
  "!",  // execute: run, do, invoke
  "+",  // create: new, add, write
  "-",  // delete: remove, drop
  "~",  // modify: update, change, fix
  ">",  // emit: send, output, return
  "<",  // receive: input, accept, await
  "=",  // define: assign, set, declare
  "*",  // search: find, grep, glob
]);

export const IntentMeaning = {
  "?": "query",
  "!": "execute",
  "+": "create",
  "-": "delete",
  "~": "modify",
  ">": "emit",
  "<": "receive",
  "=": "define",
  "*": "search",
} as const;

// --- Domains (the noun category) ---

export const Domain = z.enum([
  // Core
  "f", "fn", "v", "t", "c", "m", "d", "p",
  // Primitives
  "e", "r", "s", "n", "b", "o", "a", "i",
  // System
  "x", "k",
  // Extended
  "db", "api", "tst", "dep", "env", "pr", "sh", "msg",
  "cfg", "doc", "ui", "rt", "ev", "q", "log", "sec", "net", "mem",
]);

export const DomainMeaning: Record<z.infer<typeof Domain>, string> = {
  f: "file", fn: "function", v: "variable", t: "type",
  c: "class", m: "module", d: "directory", p: "package",
  e: "error", r: "result", s: "string", n: "number",
  b: "boolean", o: "object", a: "array", i: "interface",
  x: "context", k: "key/config",
  db: "database", api: "API endpoint", tst: "test", dep: "dependency",
  env: "environment", pr: "process", sh: "shell", msg: "message",
  cfg: "config", doc: "documentation", ui: "UI component", rt: "route",
  ev: "event", q: "queue", log: "log", sec: "security", net: "network",
  mem: "memory/cache",
};

// --- Type Shorthands (used inside payloads) ---

export const TypeShorthand = z.enum([
  "s", "n", "b", "o", "a", "null",
  "s?", "n?", "b?", "o?", "a?",  // optional variants
]);

// --- Selectors (addressing — where to target) ---

export const PathSelector = z.object({
  kind: z.literal("path"),
  value: z.string(),  // e.g., "src/index.ts"
});

export const NameSelector = z.object({
  kind: z.literal("name"),
  value: z.string(),  // e.g., "handleClick"
});

export const PropSelector = z.object({
  kind: z.literal("prop"),
  value: z.string(),  // e.g., "length"
});

export const TagSelector = z.object({
  kind: z.literal("tag"),
  value: z.string(),  // e.g., "export"
});

export const RefSelector = z.object({
  kind: z.literal("ref"),
  value: z.string(),  // e.g., "1", "myAlias"
});

export const LineSelector = z.object({
  kind: z.literal("line"),
  start: z.number().int().positive(),
  end: z.number().int().positive().optional(),
});

export const Selector = z.discriminatedUnion("kind", [
  PathSelector,
  NameSelector,
  PropSelector,
  TagSelector,
  RefSelector,
  LineSelector,
]);

// --- Payload Values ---

export const LiteralValue: z.ZodType<string | number | boolean | null> = z.union([
  z.string(),
  z.number(),
  z.boolean(),
  z.null(),
]);

export type PayloadValue =
  | string
  | number
  | boolean
  | null
  | PayloadValue[]
  | { [key: string]: PayloadValue };

export const PayloadValue: z.ZodType<PayloadValue> = z.lazy(() =>
  z.union([
    z.string(),
    z.number(),
    z.boolean(),
    z.null(),
    z.array(PayloadValue),
    z.record(z.string(), PayloadValue),
  ])
);

// --- Payload Containers ---

export const MapPayload = z.object({
  kind: z.literal("map"),
  entries: z.record(z.string(), PayloadValue),
});

export const ArgsPayload = z.object({
  kind: z.literal("args"),
  values: z.array(PayloadValue),
});

export const ListPayload = z.object({
  kind: z.literal("list"),
  values: z.array(PayloadValue),
});

export const StringPayload = z.object({
  kind: z.literal("string"),
  value: z.string(),
});

export const CodePayload = z.object({
  kind: z.literal("code"),
  value: z.string(),
});

export const Payload = z.discriminatedUnion("kind", [
  MapPayload,
  ArgsPayload,
  ListPayload,
  StringPayload,
  CodePayload,
]);

// --- Flow Operators ---

export const FlowOp = z.enum([
  ">>",   // then (sequential)
  "|",    // pipe (output→input)
  "&",    // parallel
  "??",   // fallback
  "!!",   // force/override
]);

export const FlowOpMeaning = {
  ">>": "then",
  "|": "pipe",
  "&": "parallel",
  "??": "fallback",
  "!!": "force",
} as const;

// --- Expression (the atomic unit of Lattice) ---

export const Expression: z.ZodType<{
  intent: z.infer<typeof Intent>;
  domain?: z.infer<typeof Domain>;
  selectors: z.infer<typeof Selector>[];
  payload?: z.infer<typeof Payload>;
  flow?: {
    op: z.infer<typeof FlowOp>;
    next: z.infer<typeof Expression> | z.infer<typeof Expression>[];
  };
}> = z.lazy(() =>
  z.object({
    intent: Intent,
    domain: Domain.optional(),
    selectors: z.array(Selector).default([]),
    payload: Payload.optional(),
    flow: z.object({
      op: FlowOp,
      next: z.union([Expression, z.array(Expression)]),
    }).optional(),
  })
);

// --- Context Declaration ---

export const ContextDecl = z.object({
  kind: z.literal("context"),
  entries: z.record(z.string(), PayloadValue),
});

// --- Reference Declaration (interning) ---

export const RefDecl = z.object({
  kind: z.literal("ref"),
  id: z.string(),
  selectors: z.array(Selector),
});

// --- Response Types ---

export const OkResponse = z.object({
  kind: z.literal("ok"),
  data: z.record(z.string(), PayloadValue).optional(),
});

export const ResultResponse = z.object({
  kind: z.literal("result"),
  data: PayloadValue,
});

export const ErrorResponse = z.object({
  kind: z.literal("error"),
  code: z.string(),
  target: z.string().optional(),
  detail: z.string().optional(),
  at: z.string().optional(),
  expect: z.string().optional(),
  got: z.string().optional(),
});

export const PartialResponse = z.object({
  kind: z.literal("partial"),
  progress: z.number().min(0).max(1),
  data: PayloadValue.optional(),
});

export const Response = z.discriminatedUnion("kind", [
  OkResponse,
  ResultResponse,
  ErrorResponse,
  PartialResponse,
]);

// --- Error Codes (fixed enum) ---

export const ErrorCode = z.enum([
  "PARSE_ERROR",
  "TYPE_MISMATCH",
  "NOT_FOUND",
  "PERMISSION",
  "CONFLICT",
  "TIMEOUT",
  "INVALID_REF",
  "INVALID_INTENT",
  "INVALID_DOMAIN",
  "UNKNOWN_COMPOSITE",
  "PAYLOAD_INVALID",
  "CONTEXT_MISSING",
  "AGENT_UNAVAILABLE",
  "RATE_LIMITED",
  "INTERNAL",
]);

// --- Message Envelope ---

export const Envelope = z.object({
  from: z.string().optional(),
  to: z.string().optional(),
  seq: z.number().int().positive().optional(),
  ref: z.number().int().positive().optional(),  // references previous seq
  ts: z.number().int().optional(),               // unix timestamp
  pri: z.number().int().min(1).max(5).default(3), // priority
  ttl: z.number().int().positive().optional(),    // time-to-live seconds
});

// --- Top-Level Message ---

export const Statement = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("expression"), value: Expression }),
  z.object({ kind: z.literal("context"), value: ContextDecl }),
  z.object({ kind: z.literal("ref"), value: RefDecl }),
  z.object({ kind: z.literal("response"), value: Response }),
]);

export const Message = z.object({
  envelope: Envelope.optional(),
  statements: z.array(Statement).min(1),
});

// --- Session (accumulated context across messages) ---

export const Session = z.object({
  context: z.record(z.string(), PayloadValue).default({}),
  refs: z.record(z.string(), z.array(Selector)).default({}),
  seq: z.number().int().default(0),
  agents: z.array(z.string()).default([]),
});
