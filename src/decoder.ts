// Lattice Decoder — Translates Lattice AST into readable English
// For debugging and human inspection of agent messages

import { IntentMeaning, DomainMeaning } from "./schema.js";
import type {
  Expression, Selector, Payload, Message, Statement,
  Response, PayloadValue,
} from "./types.js";

export function decode(msg: Message): string {
  const parts: string[] = [];

  if (msg.envelope) {
    const env = msg.envelope;
    const envParts: string[] = [];
    if (env.from && env.to) envParts.push(`From ${env.from} to ${env.to}`);
    else if (env.from) envParts.push(`From ${env.from}`);
    else if (env.to) envParts.push(`To ${env.to}`);
    if (env.seq) envParts.push(`(seq #${env.seq})`);
    if (env.ref) envParts.push(`(reply to #${env.ref})`);
    if (env.pri && env.pri !== 3) envParts.push(`[priority ${env.pri}]`);
    if (envParts.length) parts.push(envParts.join(" "));
  }

  for (const stmt of msg.statements) {
    parts.push(decodeStatement(stmt));
  }

  return parts.join("\n");
}

function decodeStatement(stmt: Statement): string {
  switch (stmt.kind) {
    case "expression": return decodeExpression(stmt.value);
    case "context": return `Set context: ${JSON.stringify(stmt.value.entries)}`;
    case "ref": return `Define reference $${stmt.value.id} = ${decodeSelectors(stmt.value.selectors)}`;
    case "response": return decodeResponse(stmt.value);
  }
}

export function decodeExpression(expr: Expression): string {
  const verb = IntentMeaning[expr.intent as keyof typeof IntentMeaning] ?? expr.intent;
  const domain = expr.domain ? DomainMeaning[expr.domain as keyof typeof DomainMeaning] ?? expr.domain : "";
  const target = decodeSelectors(expr.selectors);
  const payload = expr.payload ? ` with ${decodePayload(expr.payload)}` : "";

  let base = capitalize(verb);
  if (domain) base += ` ${domain}`;
  if (target) base += ` ${target}`;
  base += payload;

  if (expr.flow) {
    const flowVerb = {
      ">>": "then",
      "|": "and pipe to",
      "&": "in parallel with",
      "??": "or if that fails,",
      "!!": "forcefully",
    }[expr.flow.op] ?? expr.flow.op;

    if (Array.isArray(expr.flow.next)) {
      const nexts = expr.flow.next.map(decodeExpression).join(` ${flowVerb} `);
      base += `, ${flowVerb} ${nexts}`;
    } else {
      base += `, ${flowVerb} ${decodeExpression(expr.flow.next).toLowerCase()}`;
    }
  }

  return base;
}

function decodeSelectors(sels: Selector[]): string {
  return sels.map(s => {
    switch (s.kind) {
      case "path": return `at ${s.value}`;
      case "name": return s.value;
      case "prop": return `.${s.value}`;
      case "tag": return `(tagged: ${s.value})`;
      case "ref": return `$${s.value}`;
      case "line": return `lines ${s.start}${s.end ? `-${s.end}` : ""}`;
    }
  }).join(" ");
}

function decodePayload(p: Payload): string {
  switch (p.kind) {
    case "map":
      const entries = Object.entries(p.entries)
        .map(([k, v]) => v === true ? k : `${k}=${formatValue(v)}`)
        .join(", ");
      return `{${entries}}`;
    case "args":
      return `(${p.values.map(formatValue).join(", ")})`;
    case "list":
      return `[${p.values.map(formatValue).join(", ")}]`;
    case "string":
      return `"${p.value}"`;
    case "code":
      return `\`${p.value}\``;
  }
}

function decodeResponse(resp: Response): string {
  switch (resp.kind) {
    case "ok":
      return resp.data ? `OK: ${JSON.stringify(resp.data)}` : "OK";
    case "result":
      return `Result: ${formatValue(resp.data)}`;
    case "error":
      let msg = `Error [${resp.code}]`;
      if (resp.target) msg += ` on ${resp.target}`;
      if (resp.detail) msg += `: ${resp.detail}`;
      if (resp.at) msg += ` at ${resp.at}`;
      return msg;
    case "partial":
      return `Partial (${Math.round(resp.progress * 100)}%): ${formatValue(resp.data)}`;
  }
}

function formatValue(v: PayloadValue): string {
  if (v === null) return "null";
  if (typeof v === "string") return v;
  if (typeof v === "number" || typeof v === "boolean") return String(v);
  if (Array.isArray(v)) return `[${v.map(formatValue).join(", ")}]`;
  if (typeof v === "object") return JSON.stringify(v);
  return String(v);
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
