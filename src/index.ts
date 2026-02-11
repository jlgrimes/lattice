// Lattice — Hyper-efficient AI-to-AI communication language
// Public API

export { parse, parseExpression } from "./parser.js";
export { encode, encodeExpression, encodeEnvelope } from "./encoder.js";
export { decode, decodeExpression } from "./decoder.js";
export { lex, LexerError } from "./lexer.js";
export { ParseError } from "./parser.js";

// Schemas (for validation)
export {
  Intent, Domain, TypeShorthand, FlowOp, ErrorCode,
  Selector, PathSelector, NameSelector, PropSelector, TagSelector, RefSelector, LineSelector,
  Payload, MapPayload, ArgsPayload, ListPayload, StringPayload, CodePayload,
  Expression, ContextDecl, RefDecl,
  Response, OkResponse, ResultResponse, ErrorResponse, PartialResponse,
  Envelope, Statement, Message, Session,
  IntentMeaning, DomainMeaning, FlowOpMeaning,
} from "./schema.js";

// Types (for TypeScript consumers)
export type {
  Intent as IntentType,
  Domain as DomainType,
  FlowOp as FlowOpType,
  Selector as SelectorType,
  Payload as PayloadType,
  Expression as ExpressionType,
  Message as MessageType,
  Envelope as EnvelopeType,
  Session as SessionType,
  PayloadValue,
} from "./types.js";

import { Message as MessageSchema } from "./schema.js";
import { parse } from "./parser.js";

/** Validate a Lattice string, returning the parsed message or errors */
export function validate(input: string): { success: true; data: ReturnType<typeof parse> } | { success: false; error: string } {
  try {
    const ast = parse(input);
    const result = MessageSchema.safeParse(ast);
    if (result.success) {
      return { success: true, data: ast };
    }
    return { success: false, error: result.error.message };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}
