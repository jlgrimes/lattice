// Lattice Encoder — Converts typed AST back into compact Lattice strings
// Used by agents to programmatically generate Lattice messages

import type {
  Expression, Selector, Payload, Message, Statement,
  Envelope, ContextDecl, RefDecl, Response, PayloadValue,
} from "./types.js";

export function encode(msg: Message): string {
  const parts: string[] = [];

  if (msg.envelope) {
    parts.push(encodeEnvelope(msg.envelope));
  }

  for (const stmt of msg.statements) {
    parts.push(encodeStatement(stmt));
  }

  return parts.join("\n");
}

export function encodeEnvelope(env: Envelope): string {
  const fields: string[] = [];
  if (env.from) fields.push(`from:${env.from}`);
  if (env.to) fields.push(`to:${env.to}`);
  if (env.seq) fields.push(`seq:${env.seq}`);
  if (env.ref) fields.push(`ref:${env.ref}`);
  if (env.ts) fields.push(`ts:${env.ts}`);
  if (env.pri && env.pri !== 3) fields.push(`pri:${env.pri}`);
  if (env.ttl) fields.push(`ttl:${env.ttl}`);
  return `[${fields.join(" ")}]`;
}

export function encodeStatement(stmt: Statement): string {
  switch (stmt.kind) {
    case "expression": return encodeExpression(stmt.value);
    case "context": return encodeContext(stmt.value);
    case "ref": return encodeRef(stmt.value);
    case "response": return encodeResponse(stmt.value);
  }
}

export function encodeExpression(expr: Expression): string {
  let s = expr.intent;
  if (expr.domain) s += expr.domain;
  s += encodeSelectors(expr.selectors);
  if (expr.payload) s += encodePayload(expr.payload);
  if (expr.flow) {
    s += expr.flow.op;
    if (Array.isArray(expr.flow.next)) {
      s += expr.flow.next.map(encodeExpression).join(expr.flow.op);
    } else {
      s += encodeExpression(expr.flow.next);
    }
  }
  return s;
}

function encodeSelectors(sels: Selector[]): string {
  return sels.map(s => {
    switch (s.kind) {
      case "path": return `@${s.value}`;
      case "name": return `:${s.value}`;
      case "prop": return `.${s.value}`;
      case "tag": return `#${s.value}`;
      case "ref": return `$${s.value}`;
      case "line": return `:L${s.start}${s.end ? `-${s.end}` : ""}`;
    }
  }).join("");
}

function encodePayload(p: Payload): string {
  switch (p.kind) {
    case "map": return `{${encodeMapEntries(p.entries)}}`;
    case "args": return `(${p.values.map(encodeValue).join(",")})`;
    case "list": return `[${p.values.map(encodeValue).join(",")}]`;
    case "string": return `"${p.value}"`;
    case "code": return `\`${p.value}\``;
  }
}

function encodeMapEntries(entries: Record<string, PayloadValue>): string {
  return Object.entries(entries).map(([k, v]) => {
    if (v === true) return k; // bare key = flag
    return `${k}:${encodeValue(v)}`;
  }).join(",");
}

function encodeValue(v: PayloadValue): string {
  if (v === null) return "null";
  if (v === true) return "true";
  if (v === false) return "false";
  if (typeof v === "number") return String(v);
  if (typeof v === "string") {
    // If it's a simple identifier, no quotes needed
    if (/^[a-zA-Z_$][a-zA-Z0-9_\-./]*$/.test(v)) return v;
    return `"${v}"`;
  }
  if (Array.isArray(v)) return `[${v.map(encodeValue).join(",")}]`;
  if (typeof v === "object") return `{${encodeMapEntries(v)}}`;
  return String(v);
}

function encodeContext(ctx: ContextDecl): string {
  return `=x{${encodeMapEntries(ctx.entries)}}`;
}

function encodeRef(ref: RefDecl): string {
  return `=${ref.id}${encodeSelectors(ref.selectors)}`;
}

function encodeResponse(resp: Response): string {
  switch (resp.kind) {
    case "ok":
      return resp.data ? `>ok{${encodeMapEntries(resp.data)}}` : ">ok";
    case "result":
      return `>r${encodeValue(resp.data)}`;
    case "error":
      if (!resp.target && !resp.detail && !resp.at) {
        return `>e:${resp.code}`;
      }
      const fields: Record<string, PayloadValue> = { code: resp.code };
      if (resp.target) fields.target = resp.target;
      if (resp.detail) fields.detail = resp.detail;
      if (resp.at) fields.at = resp.at;
      if (resp.expect) fields.expect = resp.expect;
      if (resp.got) fields.got = resp.got;
      return `>e{${encodeMapEntries(fields)}}`;
    case "partial":
      const pFields: Record<string, PayloadValue> = { progress: resp.progress };
      if (resp.data !== undefined) pFields.data = resp.data;
      return `>partial{${encodeMapEntries(pFields)}}`;
  }
}
