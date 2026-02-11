import { describe, it, expect } from "bun:test";
import { parse, encode, decode, lex, validate, parseExpression } from "../src/index.js";

describe("Lexer", () => {
  it("tokenizes a simple query expression", () => {
    const tokens = lex("?f@src/index.ts");
    const types = tokens.filter(t => t.type !== "EOF").map(t => t.type);
    expect(types).toEqual(["INTENT", "DOMAIN", "PATH"]);
  });

  it("tokenizes flow operators", () => {
    const tokens = lex("~fn:x{fix:true}>>!tst");
    const types = tokens.filter(t => t.type !== "EOF").map(t => t.type);
    expect(types).toContain("FLOW_THEN");
  });

  it("tokenizes envelope", () => {
    const tokens = lex("[from:agent-a to:agent-b seq:1]");
    expect(tokens[0]!.type).toBe("ENVELOPE_START");
    expect(tokens.find(t => t.type === "ENVELOPE_END")).toBeTruthy();
  });

  it("tokenizes context references", () => {
    const tokens = lex("?$1.fn");
    const ref = tokens.find(t => t.type === "REF");
    expect(ref).toBeTruthy();
    expect(ref!.value).toBe("1");
  });

  it("tokenizes line selectors", () => {
    const tokens = lex("?f@src/a.ts:L42-58");
    const line = tokens.find(t => t.type === "LINE");
    expect(line).toBeTruthy();
    expect(line!.value).toBe("L42-58");
  });

  it("tokenizes tags", () => {
    const tokens = lex("*fn#export");
    const tag = tokens.find(t => t.type === "TAG");
    expect(tag).toBeTruthy();
    expect(tag!.value).toBe("export");
  });

  it("tokenizes string literals", () => {
    const tokens = lex('+f@readme.md"hello world"');
    const str = tokens.find(t => t.type === "STRING");
    expect(str).toBeTruthy();
    expect(str!.value).toBe("hello world");
  });

  it("tokenizes parallel operator", () => {
    const tokens = lex("~$1&~$2");
    expect(tokens.filter(t => t.type === "FLOW_PAR").length).toBe(1);
  });
});

describe("Parser", () => {
  it("parses a simple file query", () => {
    const msg = parse("?f@src/index.ts");
    expect(msg.statements).toHaveLength(1);
    const expr = msg.statements[0]!;
    expect(expr.kind).toBe("expression");
    if (expr.kind === "expression") {
      expect(expr.value.intent).toBe("?");
      expect(expr.value.domain).toBe("f");
      expect(expr.value.selectors).toEqual([{ kind: "path", value: "src/index.ts" }]);
    }
  });

  it("parses search with tag", () => {
    const msg = parse("*fn#export");
    const stmt = msg.statements[0]!;
    if (stmt.kind === "expression") {
      expect(stmt.value.intent).toBe("*");
      expect(stmt.value.domain).toBe("fn");
      expect(stmt.value.selectors).toEqual([{ kind: "tag", value: "export" }]);
    }
  });

  it("parses expression with map payload", () => {
    const msg = parse("~fn:handleClick{async:true}");
    const stmt = msg.statements[0]!;
    if (stmt.kind === "expression") {
      expect(stmt.value.intent).toBe("~");
      expect(stmt.value.domain).toBe("fn");
      expect(stmt.value.payload).toEqual({ kind: "map", entries: { async: true } });
    }
  });

  it("parses flow: then", () => {
    const msg = parse("~fn:validate{fix:true}>>!tst");
    const stmt = msg.statements[0]!;
    if (stmt.kind === "expression") {
      expect(stmt.value.flow).toBeTruthy();
      expect(stmt.value.flow!.op).toBe(">>");
      const next = stmt.value.flow!.next;
      if (!Array.isArray(next)) {
        expect(next.intent).toBe("!");
        expect(next.domain).toBe("tst");
      }
    }
  });

  it("parses context declaration", () => {
    const msg = parse("=x{lang:ts,fw:react}");
    const stmt = msg.statements[0]!;
    expect(stmt.kind).toBe("context");
    if (stmt.kind === "context") {
      expect(stmt.value.entries).toEqual({ lang: "ts", fw: "react" });
    }
  });

  it("parses reference declaration", () => {
    const msg = parse("=1@src/components/Button.tsx");
    const stmt = msg.statements[0]!;
    expect(stmt.kind).toBe("ref");
    if (stmt.kind === "ref") {
      expect(stmt.value.id).toBe("1");
      expect(stmt.value.selectors).toEqual([{ kind: "path", value: "src/components/Button.tsx" }]);
    }
  });

  it("parses response >ok", () => {
    const msg = parse(">ok");
    const stmt = msg.statements[0]!;
    expect(stmt.kind).toBe("response");
    if (stmt.kind === "response") {
      expect(stmt.value.kind).toBe("ok");
    }
  });

  it("parses response >ok with data", () => {
    const msg = parse(">ok{tst:24}");
    const stmt = msg.statements[0]!;
    if (stmt.kind === "response") {
      expect(stmt.value.kind).toBe("ok");
      if (stmt.value.kind === "ok") {
        expect(stmt.value.data).toEqual({ tst: 24 });
      }
    }
  });

  it("parses response >r with map", () => {
    const msg = parse('>r{count:3,status:"active"}');
    const stmt = msg.statements[0]!;
    if (stmt.kind === "response") {
      expect(stmt.value.kind).toBe("result");
    }
  });

  it("parses response >e with code", () => {
    const msg = parse(">e:NOT_FOUND");
    const stmt = msg.statements[0]!;
    if (stmt.kind === "response") {
      expect(stmt.value.kind).toBe("error");
      if (stmt.value.kind === "error") {
        expect(stmt.value.code).toBe("NOT_FOUND");
      }
    }
  });

  it("parses response >e with payload", () => {
    const msg = parse('>e{code:PARSE_ERROR,at:"L42"}');
    const stmt = msg.statements[0]!;
    if (stmt.kind === "response") {
      expect(stmt.value.kind).toBe("error");
      if (stmt.value.kind === "error") {
        expect(stmt.value.code).toBe("PARSE_ERROR");
        expect(stmt.value.at).toBe("L42");
      }
    }
  });

  it("parses envelope + statements", () => {
    const msg = parse("[from:a to:b seq:1]\n=x{lang:ts}\n~fn:validate{fix:true}");
    expect(msg.envelope).toBeTruthy();
    expect(msg.envelope!.from).toBe("a");
    expect(msg.envelope!.to).toBe("b");
    expect(msg.envelope!.seq).toBe(1);
    expect(msg.statements.length).toBeGreaterThanOrEqual(2);
  });

  it("parses multiple space-separated expressions", () => {
    const msg = parse("?f@src/a.ts *fn#export");
    expect(msg.statements).toHaveLength(2);
  });

  it("parses reference usage", () => {
    const msg = parse("?$1.fn:validate");
    const stmt = msg.statements[0]!;
    if (stmt.kind === "expression") {
      expect(stmt.value.selectors).toContainEqual({ kind: "ref", value: "1" });
      expect(stmt.value.selectors).toContainEqual({ kind: "name", value: "validate" });
    }
  });

  it("parses pipe flow", () => {
    const msg = parse("*f{import:auth}|~fn:update");
    const stmt = msg.statements[0]!;
    if (stmt.kind === "expression") {
      expect(stmt.value.flow!.op).toBe("|");
    }
  });

  it("parses fallback flow", () => {
    const msg = parse("?mem:key??!db:query");
    const stmt = msg.statements[0]!;
    if (stmt.kind === "expression") {
      expect(stmt.value.flow!.op).toBe("??");
    }
  });

  it("parses line range selector", () => {
    const msg = parse("?f@src/a.ts:L10-20");
    const stmt = msg.statements[0]!;
    if (stmt.kind === "expression") {
      expect(stmt.value.selectors).toContainEqual({ kind: "line", start: 10, end: 20 });
    }
  });

  it("parses args payload", () => {
    const expr = parseExpression("+fn:format(date,locale)");
    expect(expr.payload).toEqual({ kind: "args", values: ["date", "locale"] });
  });

  it("parses list payload", () => {
    const msg = parse(">r[fn:a,fn:b,fn:c]");
    // This is a response with list
    const stmt = msg.statements[0]!;
    if (stmt.kind === "response" && stmt.value.kind === "result") {
      expect(Array.isArray(stmt.value.data)).toBe(true);
    }
  });
});

describe("Encoder", () => {
  it("encodes a simple expression", () => {
    const encoded = encode({
      statements: [{
        kind: "expression",
        value: {
          intent: "?",
          domain: "f",
          selectors: [{ kind: "path", value: "src/index.ts" }],
        },
      }],
    });
    expect(encoded).toBe("?f@src/index.ts");
  });

  it("encodes context declaration", () => {
    const encoded = encode({
      statements: [{
        kind: "context",
        value: { kind: "context", entries: { lang: "ts", fw: "react" } },
      }],
    });
    expect(encoded).toBe("=x{lang:ts,fw:react}");
  });

  it("encodes with envelope", () => {
    const encoded = encode({
      envelope: { from: "a", to: "b", seq: 1, pri: 3 },
      statements: [{
        kind: "expression",
        value: { intent: "?", domain: "f", selectors: [{ kind: "path", value: "src/index.ts" }] },
      }],
    });
    expect(encoded).toContain("[from:a to:b seq:1]");
    expect(encoded).toContain("?f@src/index.ts");
  });

  it("encodes response >ok", () => {
    const encoded = encode({
      statements: [{ kind: "response", value: { kind: "ok" } }],
    });
    expect(encoded).toBe(">ok");
  });

  it("encodes response >e", () => {
    const encoded = encode({
      statements: [{
        kind: "response",
        value: { kind: "error", code: "NOT_FOUND" },
      }],
    });
    expect(encoded).toBe(">e:NOT_FOUND");
  });

  it("encodes flow operators", () => {
    const encoded = encode({
      statements: [{
        kind: "expression",
        value: {
          intent: "~",
          domain: "fn",
          selectors: [{ kind: "name", value: "validate" }],
          payload: { kind: "map", entries: { fix: true } },
          flow: {
            op: ">>",
            next: { intent: "!", domain: "tst", selectors: [] },
          },
        },
      }],
    });
    expect(encoded).toBe("~fn:validate{fix}>>!tst");
  });

  it("encodes reference declarations", () => {
    const encoded = encode({
      statements: [{
        kind: "ref",
        value: { kind: "ref", id: "1", selectors: [{ kind: "path", value: "src/Button.tsx" }] },
      }],
    });
    expect(encoded).toBe("=1@src/Button.tsx");
  });
});

describe("Decoder", () => {
  it("decodes a simple query to English", () => {
    const msg = parse("?f@src/index.ts");
    const english = decode(msg);
    expect(english).toContain("Query");
    expect(english).toContain("file");
    expect(english).toContain("src/index.ts");
  });

  it("decodes context declaration", () => {
    const msg = parse("=x{lang:ts,fw:react}");
    const english = decode(msg);
    expect(english).toContain("context");
  });

  it("decodes a response", () => {
    const msg = parse(">ok");
    const english = decode(msg);
    expect(english).toContain("OK");
  });

  it("decodes error response", () => {
    const msg = parse(">e:NOT_FOUND");
    const english = decode(msg);
    expect(english).toContain("Error");
    expect(english).toContain("NOT_FOUND");
  });

  it("decodes flow chains to English", () => {
    const msg = parse("~fn:validate{fix:true}>>!tst");
    const english = decode(msg);
    expect(english).toContain("Modify");
    expect(english).toContain("then");
    expect(english.toLowerCase()).toContain("execute");
    expect(english.toLowerCase()).toContain("test");
  });
});

describe("Roundtrip", () => {
  const cases = [
    "?f@src/index.ts",
    "*fn#export",
    "~fn:validate{fix}>>!tst",
    "=x{lang:ts,fw:react}",
    ">ok",
    ">e:NOT_FOUND",
    "=1@src/Button.tsx",
    "+f@src/utils.ts{name:format}",
  ];

  for (const input of cases) {
    it(`roundtrips: ${input}`, () => {
      const parsed = parse(input);
      const encoded = encode(parsed);
      expect(encoded).toBe(input);
    });
  }
});

describe("Validation", () => {
  it("validates correct Lattice", () => {
    const result = validate("?f@src/index.ts");
    expect(result.success).toBe(true);
  });

  it("validates complex messages", () => {
    const result = validate("[from:a to:b seq:1]\n=x{lang:ts}\n~fn:validate{fix}>>!tst");
    expect(result.success).toBe(true);
  });

  it("rejects garbage input", () => {
    const result = validate("this is not lattice");
    expect(result.success).toBe(false);
  });
});

describe("Efficiency comparison", () => {
  it("demonstrates token savings", () => {
    // English: "Read the file src/index.ts and find all exported functions" = ~14 tokens
    const lattice = "?f@src/index.ts *fn#export";
    // Lattice tokens (space-separated units): 2 expressions, each ~3-4 tokens = ~7 tokens
    // But the REAL savings is protocol-level: no context, no narration, no ack

    const parsed = parse(lattice);
    expect(parsed.statements).toHaveLength(2);

    const english = decode(parsed);
    expect(english.length).toBeGreaterThan(lattice.length); // English is always longer
  });

  it("shows context-once savings", () => {
    // Session setup: done ONCE
    const setup = "=x{lang:ts,fw:react,root:src/}";
    const parsed = parse(setup);
    expect(parsed.statements[0]!.kind).toBe("context");

    // Subsequent messages inherit context — no "in our TypeScript React project..."
    // Just: ~fn:handleClick{async}
    // vs English: "In the TypeScript React project, please update the handleClick function to use async"
  });

  it("shows reference interning savings", () => {
    // Define once
    const ref = parse("=1@src/components/auth/LoginForm.tsx");
    expect(ref.statements[0]!.kind).toBe("ref");

    // Use many times with $1 instead of full path
    const usage = parse("?$1.fn:validate");
    const stmt = usage.statements[0]!;
    if (stmt.kind === "expression") {
      expect(stmt.value.selectors[0]).toEqual({ kind: "ref", value: "1" });
      // "$1" = 2 tokens vs "src/components/auth/LoginForm.tsx" = ~8 tokens
      // Over 10 references: saves ~60 tokens
    }
  });
});
