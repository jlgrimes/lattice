// Lattice Parser — Transforms token stream into typed AST
// Recursive descent parser that produces Zod-validated structures

import type { Token, TokenType } from "./lexer.js";
import { lex } from "./lexer.js";
import type {
  Expression, Selector, Payload, Message, Statement,
  Envelope, ContextDecl, RefDecl, Response, PayloadValue,
} from "./types.js";

export class ParseError extends Error {
  constructor(message: string, public pos: number, public token?: Token) {
    super(`Parse error at position ${pos}: ${message}`);
    this.name = "ParseError";
  }
}

class Parser {
  private tokens: Token[];
  private pos = 0;

  constructor(tokens: Token[]) {
    // Filter out whitespace — we use it only for expression separation
    this.tokens = tokens;
  }

  private peek(): Token {
    return this.tokens[this.pos] ?? { type: "EOF" as const, value: "", pos: -1 };
  }

  private peekSkipSpace(): Token {
    let j = this.pos;
    while (j < this.tokens.length && this.tokens[j]!.type === "SPACE") j++;
    return this.tokens[j] ?? { type: "EOF" as const, value: "", pos: -1 };
  }

  private advance(): Token {
    const t = this.tokens[this.pos]!;
    this.pos++;
    return t;
  }

  private expect(type: TokenType): Token {
    const t = this.peek();
    if (t.type !== type) {
      throw new ParseError(`Expected ${type}, got ${t.type} (${t.value})`, t.pos, t);
    }
    return this.advance();
  }

  private match(type: TokenType): Token | null {
    if (this.peek().type === type) return this.advance();
    return null;
  }

  private skipSpace(): void {
    while (this.peek().type === "SPACE") this.advance();
  }

  // --- Top-level: parse a full message ---
  parseMessage(): Message {
    this.skipSpace();
    const envelope = this.tryEnvelope();
    this.skipSpace();
    const statements = this.parseStatements();
    return { envelope, statements };
  }

  // --- Envelope: [from:a to:b seq:1] ---
  private tryEnvelope(): Envelope | undefined {
    if (this.peek().type !== "ENVELOPE_START") return undefined;
    this.advance(); // [
    this.skipSpace();
    const env: Record<string, string | number> = {};

    while (this.peek().type !== "ENVELOPE_END" && this.peek().type !== "EOF") {
      this.skipSpace();
      const key = this.expect("IDENT");
      this.expect("COLON");
      const val = this.advance();
      env[key.value] = val.type === "NUMBER" ? parseFloat(val.value) : val.value;
      this.skipSpace();
    }
    this.expect("ENVELOPE_END");

    return {
      from: env.from as string | undefined,
      to: env.to as string | undefined,
      seq: env.seq as number | undefined,
      ref: env.ref as number | undefined,
      ts: env.ts as number | undefined,
      pri: (env.pri as number) ?? 3,
      ttl: env.ttl as number | undefined,
    };
  }

  // --- Statements ---
  private parseStatements(): Statement[] {
    const stmts: Statement[] = [];
    while (this.peek().type !== "EOF") {
      this.skipSpace();
      if (this.peek().type === "EOF") break;
      stmts.push(this.parseStatement());
    }
    return stmts;
  }

  private parseStatement(): Statement {
    const t = this.peek();

    // Context declaration: =x{...}
    if (t.type === "INTENT" && t.value === "=") {
      const next = this.tokens[this.pos + 1];
      if (next?.type === "DOMAIN" && next.value === "x") {
        return { kind: "context", value: this.parseContextDecl() };
      }
      // Reference declaration: =1@path or =name@path
      if (next?.type === "IDENT" || next?.type === "NUMBER" || next?.type === "DOMAIN") {
        const afterNext = this.tokens[this.pos + 2];
        if (afterNext?.type === "PATH") {
          return { kind: "ref", value: this.parseRefDecl() };
        }
      }
    }

    // Response: >ok, >r{...}, >e{...}, >partial{...}
    if (t.type === "INTENT" && t.value === ">") {
      const next = this.tokens[this.pos + 1];
      if (next && (
        (next.type === "IDENT" && ["ok", "partial"].includes(next.value)) ||
        (next.type === "DOMAIN" && ["r", "e"].includes(next.value))
      )) {
        return { kind: "response", value: this.parseResponse() };
      }
    }

    // Expression
    return { kind: "expression", value: this.parseExpression() };
  }

  // --- Context: =x{key:val,...} ---
  private parseContextDecl(): ContextDecl {
    this.expect("INTENT"); // =
    this.advance(); // x (domain)
    const payload = this.parseMapPayload();
    return { kind: "context", entries: payload.entries };
  }

  // --- Reference: =1@path or =name@path ---
  private parseRefDecl(): RefDecl {
    this.expect("INTENT"); // =
    const id = this.advance(); // number or ident
    const selectors = this.parseSelectors();
    return { kind: "ref", id: id.value, selectors };
  }

  // --- Response ---
  private parseResponse(): Response {
    this.advance(); // > intent
    const kind = this.advance(); // ok, r, e, partial

    if (kind.value === "ok") {
      if (this.peek().type === "LBRACE") {
        const payload = this.parseMapPayload();
        return { kind: "ok", data: payload.entries };
      }
      return { kind: "ok" };
    }

    if (kind.value === "r") {
      if (this.peek().type === "LBRACE") {
        const payload = this.parseMapPayload();
        return { kind: "result", data: payload.entries };
      }
      if (this.peek().type === "LBRACKET") {
        const payload = this.parseListPayload();
        return { kind: "result", data: payload.values };
      }
      throw new ParseError("Expected payload after >r", kind.pos, kind);
    }

    if (kind.value === "e") {
      if (this.peek().type === "LBRACE") {
        const payload = this.parseMapPayload();
        return {
          kind: "error",
          code: String(payload.entries.code ?? "INTERNAL"),
          target: payload.entries.target as string | undefined,
          detail: payload.entries.detail as string | undefined,
          at: payload.entries.at as string | undefined,
          expect: payload.entries.expect as string | undefined,
          got: payload.entries.got as string | undefined,
        };
      }
      // >e:CODE shorthand
      if (this.peek().type === "NAME") {
        const code = this.advance();
        return { kind: "error", code: code.value };
      }
      throw new ParseError("Expected payload or code after >e", kind.pos, kind);
    }

    if (kind.value === "partial") {
      const payload = this.parseMapPayload();
      return {
        kind: "partial",
        progress: Number(payload.entries.progress ?? 0),
        data: payload.entries.data,
      };
    }

    throw new ParseError(`Unknown response kind: ${kind.value}`, kind.pos, kind);
  }

  // --- Expression ---
  parseExpression(): Expression {
    const t = this.peek();
    if (t.type !== "INTENT") {
      throw new ParseError(`Expected intent (? ! + - ~ > < = *), got ${t.type}`, t.pos, t);
    }
    const intent = this.advance().value as Expression["intent"];

    // Domain (optional)
    let domain: Expression["domain"];
    if (this.peek().type === "DOMAIN") {
      domain = this.advance().value as Expression["domain"];
    }

    // Selectors
    const selectors = this.parseSelectors();

    // Payload
    let payload: Payload | undefined;
    if (this.peek().type === "LBRACE") {
      payload = this.parseMapPayload();
    } else if (this.peek().type === "LPAREN") {
      payload = this.parseArgsPayload();
    } else if (this.peek().type === "LBRACKET") {
      payload = this.parseListPayload();
    } else if (this.peek().type === "STRING") {
      const s = this.advance();
      payload = { kind: "string", value: s.value };
    } else if (this.peek().type === "CODE") {
      const s = this.advance();
      payload = { kind: "code", value: s.value };
    }

    // Flow operator
    const flow = this.tryFlow();

    return { intent, domain, selectors, payload, flow };
  }

  // --- Selectors ---
  private parseSelectors(): Selector[] {
    const sels: Selector[] = [];
    while (true) {
      const t = this.peek();
      if (t.type === "PATH") {
        sels.push({ kind: "path", value: this.advance().value });
      } else if (t.type === "NAME") {
        sels.push({ kind: "name", value: this.advance().value });
      } else if (t.type === "PROP") {
        sels.push({ kind: "prop", value: this.advance().value });
      } else if (t.type === "TAG") {
        sels.push({ kind: "tag", value: this.advance().value });
      } else if (t.type === "REF") {
        sels.push({ kind: "ref", value: this.advance().value });
      } else if (t.type === "LINE") {
        const tok = this.advance();
        const match = tok.value.match(/^L(\d+)(?:-(\d+))?$/);
        if (match) {
          sels.push({
            kind: "line",
            start: parseInt(match[1]!),
            end: match[2] ? parseInt(match[2]) : undefined,
          });
        }
      } else {
        break;
      }
    }
    return sels;
  }

  // --- Payloads ---
  private parseMapPayload(): { kind: "map"; entries: Record<string, PayloadValue> } {
    this.expect("LBRACE");
    const entries: Record<string, PayloadValue> = {};
    while (this.peek().type !== "RBRACE" && this.peek().type !== "EOF") {
      this.skipSpace();
      // Key can be ident, string, or prefixed
      let key: string;
      const t = this.peek();
      if (t.type === "IDENT" || t.type === "DOMAIN" || t.type === "INTENT") {
        key = this.advance().value;
      } else if (t.type === "STRING") {
        key = this.advance().value;
      } else {
        throw new ParseError(`Expected key in map, got ${t.type}`, t.pos, t);
      }

      let value: PayloadValue;
      if (this.match("COLON")) {
        value = this.parsePayloadValue();
      } else {
        value = true; // bare key = flag
      }

      entries[key] = value;
      this.match("COMMA");
      this.skipSpace();
    }
    this.expect("RBRACE");
    return { kind: "map", entries };
  }

  private parseArgsPayload(): { kind: "args"; values: PayloadValue[] } {
    this.expect("LPAREN");
    const values: PayloadValue[] = [];
    while (this.peek().type !== "RPAREN" && this.peek().type !== "EOF") {
      this.skipSpace();
      values.push(this.parsePayloadValue());
      this.match("COMMA");
      this.skipSpace();
    }
    this.expect("RPAREN");
    return { kind: "args", values };
  }

  private parseListPayload(): { kind: "list"; values: PayloadValue[] } {
    this.expect("LBRACKET");
    const values: PayloadValue[] = [];
    while (this.peek().type !== "RBRACKET" && this.peek().type !== "EOF") {
      this.skipSpace();
      values.push(this.parsePayloadValue());
      this.match("COMMA");
      this.skipSpace();
    }
    this.expect("RBRACKET");
    return { kind: "list", values };
  }

  private parsePayloadValue(): PayloadValue {
    const t = this.peek();
    if (t.type === "STRING") return this.advance().value;
    if (t.type === "NUMBER") return parseFloat(this.advance().value);
    if (t.type === "TRUE") { this.advance(); return true; }
    if (t.type === "FALSE") { this.advance(); return false; }
    if (t.type === "NULL") { this.advance(); return null; }
    if (t.type === "LBRACE") {
      const map = this.parseMapPayload();
      return map.entries;
    }
    if (t.type === "LBRACKET") {
      const list = this.parseListPayload();
      return list.values;
    }
    if (t.type === "IDENT" || t.type === "DOMAIN") {
      let val = this.advance().value;
      // Handle compound values like "fn:a" inside payloads (IDENT COLON IDENT)
      if (this.peek().type === "COLON") {
        const saved = this.pos;
        this.advance(); // consume :
        const next = this.peek();
        if (next.type === "IDENT" || next.type === "DOMAIN" || next.type === "NUMBER") {
          val += ":" + this.advance().value;
        } else {
          this.pos = saved; // put back the colon
        }
      }
      return val;
    }
    if (t.type === "NAME") return this.advance().value;
    if (t.type === "REF") return `$${this.advance().value}`;
    throw new ParseError(`Expected value, got ${t.type} (${t.value})`, t.pos, t);
  }

  // --- Flow ---
  private tryFlow(): Expression["flow"] | undefined {
    const t = this.peek();
    if (t.type === "FLOW_THEN") {
      this.advance();
      this.skipSpace();
      const next = this.parseExpression();
      return { op: ">>", next };
    }
    if (t.type === "FLOW_PIPE") {
      this.advance();
      this.skipSpace();
      const next = this.parseExpression();
      return { op: "|", next };
    }
    if (t.type === "FLOW_PAR") {
      this.advance();
      this.skipSpace();
      const next = this.parseExpression();
      return { op: "&", next };
    }
    if (t.type === "FLOW_FALLBACK") {
      this.advance();
      this.skipSpace();
      const next = this.parseExpression();
      return { op: "??", next };
    }
    if (t.type === "FLOW_FORCE") {
      this.advance();
      this.skipSpace();
      // Force is a modifier, not a binary op — next expression optional
      if (this.peek().type === "INTENT") {
        const next = this.parseExpression();
        return { op: "!!", next };
      }
      return { op: "!!", next: { intent: "!", selectors: [] } };
    }
    return undefined;
  }
}

export function parse(input: string): Message {
  const tokens = lex(input);
  const parser = new Parser(tokens);
  return parser.parseMessage();
}

export function parseExpression(input: string): Expression {
  const tokens = lex(input);
  const parser = new Parser(tokens);
  parser["skipSpace"]();
  return parser.parseExpression();
}
