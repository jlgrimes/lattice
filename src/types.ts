import { z } from "zod";
import {
  Intent, Domain, TypeShorthand, FlowOp, ErrorCode,
  Selector, PathSelector, NameSelector, PropSelector, TagSelector, RefSelector, LineSelector,
  Payload, MapPayload, ArgsPayload, ListPayload, StringPayload, CodePayload,
  Expression, ContextDecl, RefDecl,
  Response, OkResponse, ResultResponse, ErrorResponse, PartialResponse,
  Envelope, Statement, Message, Session,
} from "./schema.js";

// Inferred TypeScript types from Zod schemas
export type Intent = z.infer<typeof Intent>;
export type Domain = z.infer<typeof Domain>;
export type TypeShorthand = z.infer<typeof TypeShorthand>;
export type FlowOp = z.infer<typeof FlowOp>;
export type ErrorCode = z.infer<typeof ErrorCode>;

export type PathSelector = z.infer<typeof PathSelector>;
export type NameSelector = z.infer<typeof NameSelector>;
export type PropSelector = z.infer<typeof PropSelector>;
export type TagSelector = z.infer<typeof TagSelector>;
export type RefSelector = z.infer<typeof RefSelector>;
export type LineSelector = z.infer<typeof LineSelector>;
export type Selector = z.infer<typeof Selector>;

export type MapPayload = z.infer<typeof MapPayload>;
export type ArgsPayload = z.infer<typeof ArgsPayload>;
export type ListPayload = z.infer<typeof ListPayload>;
export type StringPayload = z.infer<typeof StringPayload>;
export type CodePayload = z.infer<typeof CodePayload>;
export type Payload = z.infer<typeof Payload>;

export type Expression = z.infer<typeof Expression>;
export type ContextDecl = z.infer<typeof ContextDecl>;
export type RefDecl = z.infer<typeof RefDecl>;

export type OkResponse = z.infer<typeof OkResponse>;
export type ResultResponse = z.infer<typeof ResultResponse>;
export type ErrorResponse = z.infer<typeof ErrorResponse>;
export type PartialResponse = z.infer<typeof PartialResponse>;
export type Response = z.infer<typeof Response>;

export type Envelope = z.infer<typeof Envelope>;
export type Statement = z.infer<typeof Statement>;
export type Message = z.infer<typeof Message>;
export type Session = z.infer<typeof Session>;

export type { PayloadValue } from "./schema.js";
