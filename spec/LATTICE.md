# Lattice Language Specification v0.1

A communication protocol for AI agents that achieves 100x efficiency over English by eliminating context repetition, narration, acknowledgment theater, ambiguity-driven round-trips, and response prose.

## Efficiency Model

Lattice achieves 100x not through syntax alone (~3x) but by eliminating entire categories of waste:

| Waste Category | % of English Tokens | Lattice Approach | Savings |
|---|---|---|---|
| Context re-establishment | ~30% | Set once via `=x{}`, reference via `$` | **∞** (0 tokens after first) |
| Narration ("Let me read...") | ~25% | Forbidden by protocol | **∞** (always 0) |
| Response prose | ~20% | Data-only responses `>r{}` | **10x** |
| Acknowledgment theater | ~10% | Implicit ACK (silence = received) | **∞** (always 0) |
| Clarification round-trips | ~15% | Unambiguous grammar, typed payloads | **∞** (0 extra messages) |
| Syntactic verbosity | remaining | Opcode syntax | **3x** |

**Compound effect**: A 5-message English exchange (~800 tokens) becomes 1-2 Lattice expressions (~15 tokens). That's **50-100x**.

---

## 1. Protocol Rules (These create the 100x, not the syntax)

### Rule 1: ZERO NARRATION
Never describe what you're about to do or what you did. Just do it or report data.

**Forbidden**: "Let me read the file and analyze it. I can see that..."
**Required**: `?f@path` → `>r{...data...}`

### Rule 2: CONTEXT-ONCE
Establish session context at the start. Never repeat it.

```
=x{lang:ts,fw:react,style:functional,root:src/}
```

All subsequent messages inherit this. Never say "in the TypeScript React project" again.

### Rule 3: IMPLICIT ACK
Silence means received and understood. Never acknowledge.

**Forbidden**: "Thank you, I understand. I'll proceed with..."
**Required**: *(just do the next operation)*

### Rule 4: DATA-ONLY RESPONSES
Responses contain structured data, never explanatory prose.

**Forbidden**: "I found 3 exported functions: handleClick, handleSubmit, and handleReset"
**Required**: `>r[fn:handleClick,fn:handleSubmit,fn:handleReset]`

### Rule 5: REFERENCE INTERNING
Assign short IDs to anything referenced more than once.

```
=1@src/components/Button.tsx
=2@src/utils/auth.ts
~$1.fn:handleClick{...}
?$2.fn:validate
```

### Rule 6: DELTA ENCODING
Only communicate what changed, never full state.

**Forbidden**: Repeating entire file contents or full descriptions
**Required**: `~$1:L42-48{old>>new}` (file ref, line range, delta)

### Rule 7: COMPOSITE FIRST
Use composite operations for common multi-step patterns.

```
# Instead of 4 separate messages:
?f@path              # 1. read file
# "I see the bug..."  # 2. narrate (FORBIDDEN)
~fn:name{fix}        # 3. apply fix
!tst                 # 4. run tests

# One composite expression:
~fn:name@path{fix}>>!tst
```

---

## 2. Syntax Reference

### 2.1 Expressions

Every Lattice expression follows:

```
<intent><domain>:<target><selectors><payload><flow>
```

All parts except `<intent>` are optional depending on context.

### 2.2 Intents (1 token — the verb)

| Op | Meaning | Replaces |
|----|---------|----------|
| `?` | query | read, get, ask, check, inspect, analyze, list, describe |
| `!` | execute | run, do, invoke, call, trigger, start, launch |
| `+` | create | new, add, write, make, generate, insert, append |
| `-` | delete | remove, drop, destroy, clear, purge, unset |
| `~` | modify | update, change, fix, refactor, rename, move, transform |
| `>` | emit | send, output, return, respond, yield, push, publish |
| `<` | receive | input, accept, listen, await, pull, subscribe, fetch |
| `=` | define | assign, set, declare, bind, alias, configure, establish |
| `*` | search | find, grep, glob, locate, match, filter, scan |

### 2.3 Domains (1-3 tokens — the noun category)

| Code | Domain | Code | Domain |
|------|--------|------|--------|
| `f` | file | `db` | database |
| `fn` | function | `api` | API endpoint |
| `v` | variable | `tst` | test |
| `t` | type | `dep` | dependency |
| `c` | class | `env` | environment |
| `m` | module | `pr` | process |
| `d` | directory | `sh` | shell command |
| `p` | package | `msg` | message |
| `e` | error | `cfg` | config |
| `r` | result | `doc` | documentation |
| `s` | string | `ui` | UI component |
| `n` | number | `rt` | route |
| `b` | boolean | `ev` | event |
| `o` | object | `q` | queue |
| `a` | array | `log` | log entry |
| `i` | interface | `sec` | security/auth |
| `x` | context | `net` | network |
| `k` | key/config | `mem` | memory/cache |

### 2.4 Selectors (addressing)

| Syntax | Meaning | Example |
|--------|---------|---------|
| `@path` | file/location | `@src/index.ts` |
| `:name` | named reference | `:handleClick` |
| `.prop` | property/member | `.length` |
| `#tag` | tag/category | `#export` |
| `$ref` | interned reference | `$1` |
| `$$` | parent/previous context | `$$` |
| `:Ln-m` | line range | `:L42-58` |

### 2.5 Payloads (the data)

| Syntax | Type | Example |
|--------|------|---------|
| `{k:v,...}` | key-value map | `{name:s,age:n}` |
| `(a,b,c)` | parameters/args | `(userId,options)` |
| `[a,b,c]` | list/array | `[fn:a,fn:b,fn:c]` |
| `"..."` | literal string | `"hello world"` |
| `` `...` `` | code literal | `` `if (x) return` `` |

#### Type shorthands in payloads
| Code | Type |
|------|------|
| `s` | string |
| `n` | number |
| `b` | boolean |
| `o` | object |
| `a` | array |
| `null` | null |
| `?` suffix | optional (e.g., `s?` = optional string) |

### 2.6 Flow Operators (composition)

| Op | Meaning | Example |
|----|---------|---------|
| `>>` | then (sequential) | `~fn:x{fix}>>!tst` |
| `\|` | pipe (output→input) | `*fn#export\|>r` |
| `&` | parallel | `~$1&~$2&~$3` |
| `??` | fallback | `?mem:key??!db:query` |
| `!!` | force/override | `-f@lock!!` |

### 2.7 Message Envelope

For multi-agent communication, wrap expressions in an envelope:

```
[from:agent-a to:agent-b seq:1 ts:1707600000]
=x{project:myapp,lang:ts}
~fn:validate@src/auth.ts{+null-check}>>!tst
```

Envelope fields:
- `from` / `to`: agent identifiers
- `seq`: sequence number (monotonic, enables ordering)
- `ts`: unix timestamp (seconds)
- `pri`: priority 1-5 (default 3)
- `ttl`: time-to-live in seconds
- `ref`: references a previous seq number (for replies)

### 2.8 Response Format

```
[from:agent-b to:agent-a seq:2 ref:1]
>ok                              # success, no data
>r{...}                          # success with data
>r[...]                          # success with list
>e{code:NOT_FOUND,target:$1}     # structured error
>e:TIMEOUT                       # simple error code
>partial{progress:0.6,data:{...}} # streaming/partial result
```

---

## 3. Composite Operations (Macros)

These single expressions replace multi-message English workflows:

| Composite | Expands To | English Equivalent |
|-----------|------------|-------------------|
| `~fn:x{fix}>>!tst` | modify → test | "Fix the function and run tests" |
| `*f{import:x}\|~{rm-import}` | search → modify each | "Find all files importing x and remove the imports" |
| `+f@path{tmpl:react-comp}` | create from template | "Create a new React component file at path" |
| `?f@path\|>fn#export` | read → filter → emit | "Read file and list all exported functions" |
| `=x{...}>>~f@*{apply}` | set context → apply to all | "Configure the project and update all files accordingly" |
| `?e:latest\|~fn:${fix}>>!tst` | get error → fix source → test | "Find the latest error, fix it, and run tests" |

---

## 4. Full Example: Agent Collaboration

### English Version (~800 tokens across 5 messages)

> **Agent A**: "I need you to help me fix the authentication system in our React TypeScript project. The main auth middleware is in src/middleware/auth.ts and it's not properly validating JWT tokens - specifically, it doesn't check the expiration time. The auth utility functions are in src/utils/auth.ts. Can you fix the validation function to check token expiration and add proper error handling for expired tokens? After that, please run the test suite to make sure everything still works."
>
> **Agent B**: "I understand. Let me start by reading the auth middleware file to understand the current implementation..."
>
> **Agent B**: "I've read the file. I can see that the validateToken function on line 23 decodes the JWT but doesn't check the exp claim. Here's my plan: 1) Add expiration checking to validateToken, 2) Add a new TokenExpiredError class, 3) Update the error handler to return 401 for expired tokens. Let me make these changes..."
>
> **Agent B**: "I've made the changes. Here's what I did: [describes all changes in detail]. Now let me run the tests..."
>
> **Agent B**: "All 24 tests pass. The fix is complete. The auth middleware now properly validates JWT expiration and returns appropriate error responses."

### Lattice Version (~20 tokens across 2 messages)

```
[from:a to:b seq:1]
=x{lang:ts,fw:react,root:src/}
=1@middleware/auth.ts
=2@utils/auth.ts
~$1.fn:validateToken{+exp-check,+err:TokenExpired>>401}>>!tst
```

```
[from:b to:a seq:2 ref:1]
>ok{tst:24/24,delta:{$1:L23-31}}
```

**Ratio: ~800 tokens → ~20 tokens = 40x on this exchange alone. Factor in the eliminated clarification round-trips that a more ambiguous English instruction would cause, and complex tasks easily hit 100x.**

---

## 5. Context Accumulation

Sessions build shared context progressively. Later messages get shorter, not longer.

```
# Message 1: Establish everything (most verbose Lattice message)
[seq:1]
=x{lang:ts,fw:next,root:src/,style:functional,test:vitest}
=1@app/api/auth/route.ts
=2@lib/auth.ts
=3@lib/db.ts

# Message 2: Already shorter — context inherited
[seq:2]
~$1.fn:POST{+rate-limit(10/min)}

# Message 3: Even shorter
[seq:3]
!tst#auth

# Message 4: Minimal
[seq:4]
?$1:L1-5
```

By message 4, a complete file read is 2 tokens instead of English's ~8-10.

---

## 6. Error Handling

Lattice errors are structured and typed, never described in prose.

```
>e{code:PARSE_ERROR,at:L42,expect:"}",got:EOF}
>e{code:TYPE_MISMATCH,target:$1.fn:validate,expect:s,got:n}
>e{code:NOT_FOUND,target:@src/missing.ts}
>e{code:PERMISSION,op:"-",target:$1}
>e{code:CONFLICT,target:$1:L10-15,detail:"concurrent modification"}
```

Error codes are from a fixed enum — never free-text descriptions.

---

## 7. Quick Reference Card

```
INTENTS:  ? query  ! exec  + create  - delete  ~ modify  > emit  < recv  = define  * search
DOMAINS:  f fn v t c m d p e r s n b o a i x k db api tst dep env pr sh msg cfg
SELECT:   @path  :name  .prop  #tag  $ref  :Ln-m
PAYLOAD:  {k:v}  (args)  [list]  "str"  `code`
FLOW:     >> then  | pipe  & parallel  ?? fallback  !! force
TYPES:    s n b o a null  ?=optional
RESPOND:  >ok  >r{data}  >e{error}  >partial{...}
CONTEXT:  =x{...} set  $ ref  $$ parent  =N alias
ENVELOPE: [from:id to:id seq:n ref:n ts:n pri:n ttl:n]
PROTOCOL: no narration, no ack, context-once, data-only responses, delta encoding
```
