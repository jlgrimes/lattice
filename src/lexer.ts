// Lattice Lexer — Tokenizes raw Lattice strings into a typed token stream

export type TokenType =
  | "INTENT"       // ? ! + - ~ > < = *
  | "DOMAIN"       // f fn v t c m d p e r s n b o a i x k db api tst dep env pr sh msg cfg doc ui rt ev q log sec net mem
  | "PATH"         // @path/to/file
  | "NAME"         // :identifier (only outside payloads)
  | "PROP"         // .identifier
  | "TAG"          // #identifier
  | "REF"          // $ref or $$
  | "LINE"         // :Ln or :Ln-m
  | "LBRACE"       // {
  | "RBRACE"       // }
  | "LPAREN"       // (
  | "RPAREN"       // )
  | "LBRACKET"     // [
  | "RBRACKET"     // ]
  | "FLOW_THEN"    // >>
  | "FLOW_PIPE"    // |
  | "FLOW_PAR"     // &
  | "FLOW_FALLBACK" // ??
  | "FLOW_FORCE"   // !!
  | "STRING"       // "..."
  | "CODE"         // `...`
  | "NUMBER"       // 123, 1.5
  | "IDENT"        // bare identifier (used in payloads)
  | "COLON"        // : (separator in payloads)
  | "COMMA"        // ,
  | "NULL"         // null
  | "TRUE"         // true
  | "FALSE"        // false
  | "ENVELOPE_START" // [ at start of message
  | "ENVELOPE_END"   // ] closing envelope
  | "SPACE"        // whitespace (separates expressions)
  | "EOF";

export interface Token {
  type: TokenType;
  value: string;
  pos: number;
}

const INTENTS = new Set(["?", "!", "+", "-", "~", ">", "<", "=", "*"]);

const DOMAINS = new Set([
  "f", "fn", "v", "t", "c", "m", "d", "p",
  "e", "r", "s", "n", "b", "o", "a", "i",
  "x", "k",
  "db", "api", "tst", "dep", "env", "pr", "sh", "msg",
  "cfg", "doc", "ui", "rt", "ev", "q", "log", "sec", "net", "mem",
]);

export class LexerError extends Error {
  constructor(message: string, public pos: number) {
    super(`Lexer error at position ${pos}: ${message}`);
    this.name = "LexerError";
  }
}

export function lex(input: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  let inEnvelope = false;
  let depth = 0; // tracks {}, (), [] nesting depth (not envelope brackets)

  function peek(offset = 0): string {
    return input[i + offset] ?? "";
  }

  function advance(count = 1): string {
    const s = input.slice(i, i + count);
    i += count;
    return s;
  }

  function readUntil(terminator: string): string {
    const start = i;
    while (i < input.length && input[i] !== terminator) {
      if (input[i] === "\\") i++; // skip escaped chars
      i++;
    }
    return input.slice(start, i);
  }

  function readIdent(): string {
    const start = i;
    while (i < input.length && /[a-zA-Z0-9_\-]/.test(input[i]!)) i++;
    return input.slice(start, i);
  }

  // Inside payloads, identifiers can contain / for paths like "src/"
  function readPayloadIdent(): string {
    const start = i;
    while (i < input.length && /[a-zA-Z0-9_\-./]/.test(input[i]!)) {
      // Don't consume . if followed by a letter (that's a prop selector)
      if (input[i] === "." && i + 1 < input.length && /[a-zA-Z_]/.test(input[i + 1]!)) {
        // In payload context, . is just part of the value (like "1.5" or "src/a.ts")
        // We'll keep consuming
      }
      i++;
    }
    return input.slice(start, i);
  }

  function readPath(): string {
    const start = i;
    while (i < input.length && /[a-zA-Z0-9_\-./\\*]/.test(input[i]!)) i++;
    return input.slice(start, i);
  }

  function readNumber(): string {
    const start = i;
    if (input[i] === "-") i++;
    while (i < input.length && /[0-9]/.test(input[i]!)) i++;
    if (i < input.length && input[i] === ".") {
      i++;
      while (i < input.length && /[0-9]/.test(input[i]!)) i++;
    }
    return input.slice(start, i);
  }

  function lastMeaningful(): Token | undefined {
    for (let j = tokens.length - 1; j >= 0; j--) {
      if (tokens[j]!.type !== "SPACE") return tokens[j];
    }
    return undefined;
  }

  const inPayload = () => depth > 0 || inEnvelope;

  while (i < input.length) {
    const pos = i;
    const ch = input[i]!;

    // Whitespace
    if (/\s/.test(ch)) {
      while (i < input.length && /\s/.test(input[i]!)) i++;
      tokens.push({ type: "SPACE", value: " ", pos });
      continue;
    }

    // Envelope: [from:... to:... seq:...]
    if (ch === "[" && !inPayload()) {
      const ahead = input.slice(i + 1, i + 25);
      if (/^\s*(from:|to:|seq:|ts:|pri:|ttl:|ref:)/.test(ahead)) {
        tokens.push({ type: "ENVELOPE_START", value: "[", pos });
        advance();
        inEnvelope = true;
        continue;
      }
    }

    if (ch === "]" && inEnvelope) {
      tokens.push({ type: "ENVELOPE_END", value: "]", pos });
      advance();
      inEnvelope = false;
      continue;
    }

    if (ch === "]" && depth > 0) {
      tokens.push({ type: "RBRACKET", value: "]", pos });
      advance();
      depth--;
      continue;
    }

    if (ch === "]") {
      tokens.push({ type: "RBRACKET", value: "]", pos });
      advance();
      continue;
    }

    // Two-character flow operators (check before single-char)
    if (ch === ">" && peek(1) === ">" && !inPayload()) {
      tokens.push({ type: "FLOW_THEN", value: ">>", pos });
      advance(2);
      continue;
    }
    if (ch === "?" && peek(1) === "?" && !inPayload()) {
      tokens.push({ type: "FLOW_FALLBACK", value: "??", pos });
      advance(2);
      continue;
    }
    if (ch === "!" && peek(1) === "!" && !inPayload()) {
      tokens.push({ type: "FLOW_FORCE", value: "!!", pos });
      advance(2);
      continue;
    }

    // Intents (only at top-level or after flow operators, not inside payloads)
    if (INTENTS.has(ch) && !inPayload()) {
      tokens.push({ type: "INTENT", value: ch, pos });
      advance();
      continue;
    }

    // Path selector: @path (only outside payloads)
    if (ch === "@" && !inPayload()) {
      advance();
      const path = readPath();
      tokens.push({ type: "PATH", value: path, pos });
      continue;
    }

    // Context ref: $$ or $name or $N
    if (ch === "$") {
      advance();
      if (peek() === "$") {
        advance();
        tokens.push({ type: "REF", value: "$$", pos });
      } else {
        const ref = readIdent();
        tokens.push({ type: "REF", value: ref || "$", pos });
      }
      continue;
    }

    // Colon handling — context-dependent
    if (ch === ":") {
      // Line selector: :Ln-m
      if (peek(1) === "L" && /[0-9]/.test(peek(2))) {
        advance(); // :
        advance(); // L
        const num = readNumber();
        let value = `L${num}`;
        if (peek() === "-") {
          advance();
          const end = readNumber();
          value += `-${end}`;
        }
        tokens.push({ type: "LINE", value, pos });
        continue;
      }

      // Inside payloads/envelope: always COLON
      if (inPayload()) {
        tokens.push({ type: "COLON", value: ":", pos });
        advance();
        continue;
      }

      // Outside payloads: NAME selector
      advance();
      const name = readIdent();
      if (name) {
        tokens.push({ type: "NAME", value: name, pos });
      } else {
        tokens.push({ type: "COLON", value: ":", pos });
      }
      continue;
    }

    // Prop selector: .identifier (outside payloads)
    if (ch === "." && /[a-zA-Z_]/.test(peek(1)) && !inPayload()) {
      advance();
      const prop = readIdent();
      tokens.push({ type: "PROP", value: prop, pos });
      continue;
    }

    // Tag selector: #identifier
    if (ch === "#" && !inPayload()) {
      advance();
      const tag = readIdent();
      tokens.push({ type: "TAG", value: tag, pos });
      continue;
    }

    // Opening brackets — track depth
    if (ch === "{") {
      tokens.push({ type: "LBRACE", value: "{", pos });
      advance();
      depth++;
      continue;
    }
    if (ch === "}") {
      tokens.push({ type: "RBRACE", value: "}", pos });
      advance();
      depth = Math.max(0, depth - 1);
      continue;
    }
    if (ch === "(") {
      tokens.push({ type: "LPAREN", value: "(", pos });
      advance();
      depth++;
      continue;
    }
    if (ch === ")") {
      tokens.push({ type: "RPAREN", value: ")", pos });
      advance();
      depth = Math.max(0, depth - 1);
      continue;
    }
    if (ch === "[") {
      tokens.push({ type: "LBRACKET", value: "[", pos });
      advance();
      depth++;
      continue;
    }

    // Flow operators (single char, only outside payloads)
    if (ch === "|" && !inPayload()) {
      tokens.push({ type: "FLOW_PIPE", value: "|", pos });
      advance();
      continue;
    }
    if (ch === "&" && !inPayload()) {
      tokens.push({ type: "FLOW_PAR", value: "&", pos });
      advance();
      continue;
    }

    // String literal
    if (ch === '"') {
      advance();
      const s = readUntil('"');
      advance();
      tokens.push({ type: "STRING", value: s, pos });
      continue;
    }

    // Code literal
    if (ch === "`") {
      advance();
      const s = readUntil("`");
      advance();
      tokens.push({ type: "CODE", value: s, pos });
      continue;
    }

    // Comma
    if (ch === ",") {
      tokens.push({ type: "COMMA", value: ",", pos });
      advance();
      continue;
    }

    // Numbers
    if (/[0-9]/.test(ch) || (ch === "-" && /[0-9]/.test(peek(1)))) {
      const num = readNumber();
      tokens.push({ type: "NUMBER", value: num, pos });
      continue;
    }

    // Keywords and identifiers
    if (/[a-zA-Z_]/.test(ch)) {
      const ident = inPayload() ? readPayloadIdent() : readIdent();

      if (ident === "null") {
        tokens.push({ type: "NULL", value: "null", pos });
      } else if (ident === "true") {
        tokens.push({ type: "TRUE", value: "true", pos });
      } else if (ident === "false") {
        tokens.push({ type: "FALSE", value: "false", pos });
      } else if (DOMAINS.has(ident) && lastMeaningful()?.type === "INTENT") {
        tokens.push({ type: "DOMAIN", value: ident, pos });
      } else {
        tokens.push({ type: "IDENT", value: ident, pos });
      }
      continue;
    }

    throw new LexerError(`Unexpected character: '${ch}'`, pos);
  }

  tokens.push({ type: "EOF", value: "", pos: i });
  return tokens;
}
