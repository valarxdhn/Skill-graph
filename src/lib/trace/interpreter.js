const MAX_ARRAY_LENGTH = 50;
const MAX_OBJECT_KEYS = 20;
const MAX_CALL_DEPTH = 20;
const FORBIDDEN_PROPS = new Set(["__proto__", "constructor", "prototype"]);

export class TraceExecutionError extends Error {
  constructor(code, message, { line = null, status = 400 } = {}) {
    super(message);
    this.name = "TraceExecutionError";
    this.code = code;
    this.line = line;
    this.status = status;
  }
}

function cloneValue(val, seen = new WeakSet(), depth = 0) {
  if (depth > 6) return "...";
  if (Array.isArray(val)) return val.map((item) => cloneValue(item, seen, depth + 1));
  if (val && typeof val === "object") {
    if (seen.has(val)) return "[Circular]";
    seen.add(val);
    const out = {};
    for (const [k, v] of Object.entries(val)) {
      out[k] = cloneValue(v, seen, depth + 1);
    }
    return out;
  }
  return val;
}

function formatVariableValue(val, seen = new WeakSet(), depth = 0) {
  if (depth > 5) return "{...}";
  if (Array.isArray(val)) return `[${val.map((v) => formatVariableValue(v, seen, depth + 1)).join(", ")}]`;
  if (val && typeof val === "object") {
    if (seen.has(val)) return "[Circular]";
    seen.add(val);
    const entries = Object.entries(val).map(
      ([k, v]) => `${k}: ${formatVariableValue(v, seen, depth + 1)}`
    );
    return `{ ${entries.join(", ")} }`;
  }
  return val;
}

function extractLinkedListChain(node) {
  const items = [];
  const seen = new WeakSet();
  let curr = node;
  while (curr && typeof curr === "object" && !Array.isArray(curr) && "val" in curr && "next" in curr) {
    if (seen.has(curr) || items.length >= 12) break;
    seen.add(curr);
    items.push(curr.val);
    curr = curr.next;
  }
  return items.length > 0 ? items : null;
}

function snapshotScopes(scopes) {
  const variables = {};
  const dataStructures = {};
  for (const scope of scopes) {
    for (const [name, value] of scope.entries()) {
      if (value && typeof value === "object" && value.__fn) continue;
      if (Array.isArray(value)) {
        dataStructures[name] = cloneValue(value);
        variables[name] = formatVariableValue(value);
      } else if (value && typeof value === "object") {
        const listChain = extractLinkedListChain(value);
        if (listChain && !dataStructures[name]) {
          dataStructures[name] = listChain;
        }
        variables[name] = formatVariableValue(value);
      } else {
        variables[name] = value;
      }
    }
  }
  return { variables, dataStructures };
}

function tokenize(code) {
  const tokens = [];
  let i = 0;
  let line = 1;
  while (i < code.length) {
    const ch = code[i];
    if (ch === "\n") {
      line += 1;
      i += 1;
      continue;
    }
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }
    if (ch === "/" && code[i + 1] === "/") {
      while (i < code.length && code[i] !== "\n") i += 1;
      continue;
    }
    if (ch === '"' || ch === "'") {
      const quote = ch;
      i += 1;
      let str = "";
      while (i < code.length && code[i] !== quote) {
        if (code[i] === "\\") {
          i += 1;
          if (i < code.length) str += code[i];
        } else {
          str += code[i];
        }
        i += 1;
      }
      if (code[i] !== quote) {
        throw new TraceExecutionError("SYNTAX_ERROR", "Unterminated string literal.", { line });
      }
      i += 1;
      tokens.push({ type: "string", value: str, line });
      continue;
    }
    if (/[0-9]/.test(ch)) {
      let num = "";
      while (i < code.length && /[0-9.]/.test(code[i])) {
        num += code[i];
        i += 1;
      }
      tokens.push({ type: "number", value: Number(num), line });
      continue;
    }
    if (/[a-zA-Z_$]/.test(ch)) {
      let id = "";
      while (i < code.length && /[a-zA-Z0-9_$]/.test(code[i])) {
        id += code[i];
        i += 1;
      }
      tokens.push({ type: "ident", value: id, line });
      continue;
    }
    const three = code.slice(i, i + 3);
    if (["===", "!=="].includes(three)) {
      tokens.push({ type: "op", value: three, line });
      i += 3;
      continue;
    }
    const two = code.slice(i, i + 2);
    if (["==", "!=", "<=", ">=", "&&", "||", "++", "--", "+=", "-="].includes(two)) {
      tokens.push({ type: "op", value: two, line });
      i += 2;
      continue;
    }
    if ("+-*/%<>=!(){}[];,.:".includes(ch)) {
      tokens.push({ type: "punct", value: ch, line });
      i += 1;
      continue;
    }
    throw new TraceExecutionError("UNSUPPORTED_SYNTAX", `Unsupported character '${ch}'.`, { line });
  }
  return tokens;
}

function parseProgram(tokens) {
  let pos = 0;
  const peek = (offset = 0) => tokens[pos + offset] || null;
  const consume = () => tokens[pos++];
  const match = (type, value) => {
    const tok = peek();
    if (tok && tok.type === type && (value === undefined || tok.value === value)) {
      pos += 1;
      return tok;
    }
    return null;
  };
  const expect = (type, value) => {
    const tok = match(type, value);
    if (!tok) {
      const current = peek();
      throw new TraceExecutionError(
        "SYNTAX_ERROR",
        `Expected '${value || type}' near '${current?.value ?? "EOF"}'.`,
        { line: current?.line || 1 }
      );
    }
    return tok;
  };

  function parseStatements(stopValue = null) {
    const body = [];
    while (pos < tokens.length) {
      if (stopValue && peek()?.value === stopValue) break;
      body.push(parseStatement());
    }
    return body;
  }

  function parseBlock() {
    expect("punct", "{");
    const body = parseStatements("}");
    expect("punct", "}");
    return { type: "Block", body };
  }

  function parseStatement() {
    const tok = peek();
    if (!tok) throw new TraceExecutionError("SYNTAX_ERROR", "Unexpected end of input.");

    if (tok.type === "ident" && ["let", "const", "var"].includes(tok.value)) {
      consume();
      const id = expect("ident");
      let init = null;
      if (match("punct", "=")) init = parseExpression();
      match("punct", ";");
      return { type: "VarDecl", kind: tok.value, name: id.value, init, line: tok.line };
    }

    if (tok.type === "ident" && tok.value === "function") {
      consume();
      const name = expect("ident").value;
      expect("punct", "(");
      const params = [];
      while (peek() && peek().value !== ")") {
        params.push(expect("ident").value);
        if (!match("punct", ",")) break;
      }
      expect("punct", ")");
      const body = parseBlock();
      return { type: "FuncDecl", name, params, body, line: tok.line };
    }

    if (tok.type === "ident" && tok.value === "if") {
      consume();
      expect("punct", "(");
      const test = parseExpression();
      expect("punct", ")");
      const consequent = peek()?.value === "{" ? parseBlock() : { type: "Block", body: [parseStatement()] };
      let alternate = null;
      if (match("ident", "else")) {
        alternate = peek()?.value === "{" ? parseBlock() : { type: "Block", body: [parseStatement()] };
      }
      return { type: "If", test, consequent, alternate, line: tok.line };
    }

    if (tok.type === "ident" && tok.value === "while") {
      consume();
      expect("punct", "(");
      const test = parseExpression();
      expect("punct", ")");
      const body = parseBlock();
      return { type: "While", test, body, line: tok.line };
    }

    if (tok.type === "ident" && tok.value === "for") {
      consume();
      expect("punct", "(");
      let init = null;
      if (!match("punct", ";")) {
        init = parseStatement();
      }
      let test = null;
      if (!match("punct", ";")) {
        test = parseExpression();
        expect("punct", ";");
      }
      let update = null;
      if (peek()?.value !== ")") {
        update = parseExpression();
      }
      expect("punct", ")");
      const body = parseBlock();
      return { type: "For", init, test, update, body, line: tok.line };
    }

    if (tok.type === "ident" && tok.value === "return") {
      consume();
      let argument = null;
      if (peek() && peek().value !== ";" && peek().value !== "}") {
        argument = parseExpression();
      }
      match("punct", ";");
      return { type: "Return", argument, line: tok.line };
    }

    const expr = parseExpression();
    match("punct", ";");
    return { type: "ExprStmt", expr, line: tok.line };
  }

  function parseExpression() {
    return parseAssignment();
  }

  function parseAssignment() {
    const left = parseLogicalOr();
    const tok = peek();
    if (tok && ((tok.type === "punct" && tok.value === "=") || (tok.type === "op" && ["+=", "-="].includes(tok.value)))) {
      consume();
      const right = parseAssignment();
      return { type: "Assign", op: tok.value, left, right, line: tok.line };
    }
    return left;
  }

  function parseLogicalOr() {
    let left = parseLogicalAnd();
    while (match("op", "||")) {
      const right = parseLogicalAnd();
      left = { type: "Logical", op: "||", left, right };
    }
    return left;
  }

  function parseLogicalAnd() {
    let left = parseEquality();
    while (match("op", "&&")) {
      const right = parseEquality();
      left = { type: "Logical", op: "&&", left, right };
    }
    return left;
  }

  function parseEquality() {
    let left = parseRelational();
    while (peek()?.type === "op" && ["===", "!==", "==", "!="].includes(peek().value)) {
      const op = consume().value;
      const right = parseRelational();
      left = { type: "Binary", op, left, right };
    }
    return left;
  }

  function parseRelational() {
    let left = parseAdditive();
    while (
      (peek()?.type === "punct" && ["<", ">"].includes(peek().value)) ||
      (peek()?.type === "op" && ["<=", ">="].includes(peek().value))
    ) {
      const op = consume().value;
      const right = parseAdditive();
      left = { type: "Binary", op, left, right };
    }
    return left;
  }

  function parseAdditive() {
    let left = parseMultiplicative();
    while (peek()?.type === "punct" && ["+", "-"].includes(peek().value)) {
      const op = consume().value;
      const right = parseMultiplicative();
      left = { type: "Binary", op, left, right };
    }
    return left;
  }

  function parseMultiplicative() {
    let left = parseUnary();
    while (peek()?.type === "punct" && ["*", "/", "%"].includes(peek().value)) {
      const op = consume().value;
      const right = parseUnary();
      left = { type: "Binary", op, left, right };
    }
    return left;
  }

  function parseUnary() {
    if (peek()?.type === "punct" && ["!", "-"].includes(peek().value)) {
      const op = consume().value;
      return { type: "Unary", op, argument: parseUnary() };
    }
    return parsePostfix();
  }

  function parsePostfix() {
    let expr = parsePrimary();
    while (true) {
      if (match("punct", "[")) {
        const index = parseExpression();
        expect("punct", "]");
        expr = { type: "Index", object: expr, index };
      } else if (match("punct", ".")) {
        const prop = expect("ident").value;
        expr = { type: "Member", object: expr, prop };
      } else if (match("punct", "(")) {
        const args = [];
        while (peek() && peek().value !== ")") {
          args.push(parseExpression());
          if (!match("punct", ",")) break;
        }
        expect("punct", ")");
        expr = { type: "Call", callee: expr, args };
      } else if (peek()?.type === "op" && ["++", "--"].includes(peek().value)) {
        const op = consume().value;
        expr = { type: "Update", op, argument: expr };
      } else {
        break;
      }
    }
    return expr;
  }

  function parsePrimary() {
    const tok = peek();
    if (!tok) throw new TraceExecutionError("SYNTAX_ERROR", "Unexpected end of expression.");
    if (tok.type === "number" || tok.type === "string") {
      consume();
      return { type: "Literal", value: tok.value };
    }
    if (tok.type === "ident") {
      consume();
      if (tok.value === "true") return { type: "Literal", value: true };
      if (tok.value === "false") return { type: "Literal", value: false };
      if (tok.value === "null") return { type: "Literal", value: null };
      if (tok.value === "undefined") return { type: "Literal", value: undefined };
      return { type: "Ident", name: tok.value };
    }
    if (match("punct", "[")) {
      const elements = [];
      while (peek() && peek().value !== "]") {
        elements.push(parseExpression());
        if (!match("punct", ",")) break;
      }
      expect("punct", "]");
      return { type: "Array", elements };
    }
    if (match("punct", "{")) {
      const properties = [];
      while (peek() && peek().value !== "}") {
        const keyTok = peek();
        let key;
        if (keyTok?.type === "ident" || keyTok?.type === "string") {
          key = consume().value;
        } else {
          throw new TraceExecutionError("SYNTAX_ERROR", "Expected property name in object literal.", {
            line: keyTok?.line || 1,
          });
        }
        expect("punct", ":");
        const value = parseExpression();
        properties.push({ key, value });
        if (!match("punct", ",")) break;
      }
      expect("punct", "}");
      return { type: "Object", properties };
    }
    if (match("punct", "(")) {
      const expr = parseExpression();
      expect("punct", ")");
      return expr;
    }
    throw new TraceExecutionError("UNSUPPORTED_SYNTAX", `Unexpected token '${tok.value}'.`, {
      line: tok.line,
    });
  }

  return parseStatements();
}

export function runControlledJavaScript(code, { maxSteps = 100 } = {}) {
  const tokens = tokenize(code);
  const ast = parseProgram(tokens);
  const globalScope = new Map();
  const scopes = [globalScope];
  const events = [];
  const outputs = [];
  let steps = 0;
  let truncated = false;
  let callDepth = 0;

  function findScope(name) {
    for (let i = scopes.length - 1; i >= 0; i -= 1) {
      if (scopes[i].has(name)) return scopes[i];
    }
    return null;
  }

  function recordStep(line, operation, explanation, status = "running") {
    if (steps >= maxSteps) {
      truncated = true;
      throw new TraceExecutionError(
        "MAX_STEPS_EXCEEDED",
        `Execution stopped after ${maxSteps} steps to prevent infinite loops.`,
        { line, status: 422 }
      );
    }
    steps += 1;
    const { variables, dataStructures } = snapshotScopes(scopes);
    events.push({
      step: steps,
      line: line || 1,
      operation,
      variables,
      dataStructures,
      output: outputs.join("\n"),
      explanation,
      status,
    });
  }

  function evalExpr(node) {
    switch (node.type) {
      case "Literal":
        return node.value;
      case "Ident": {
        if (node.name === "console") return { __console: true };
        const scope = findScope(node.name);
        if (!scope) {
          throw new TraceExecutionError("REFERENCE_ERROR", `'${node.name}' is not defined.`);
        }
        return scope.get(node.name);
      }
      case "Array": {
        if (node.elements.length > MAX_ARRAY_LENGTH) {
          throw new TraceExecutionError("MEMORY_LIMIT", "Array size exceeds controlled limit.");
        }
        return node.elements.map((el) => evalExpr(el));
      }
      case "Object": {
        if (node.properties.length > MAX_OBJECT_KEYS) {
          throw new TraceExecutionError("MEMORY_LIMIT", "Object key count exceeds controlled limit.");
        }
        const obj = {};
        for (const prop of node.properties) {
          if (FORBIDDEN_PROPS.has(prop.key)) {
            throw new TraceExecutionError("UNSUPPORTED_PROPERTY", `Property '${prop.key}' is not permitted.`);
          }
          obj[prop.key] = evalExpr(prop.value);
        }
        return obj;
      }
      case "Unary": {
        const val = evalExpr(node.argument);
        return node.op === "!" ? !val : -Number(val);
      }
      case "Logical": {
        const left = evalExpr(node.left);
        if (node.op === "&&") return left ? evalExpr(node.right) : left;
        return left ? left : evalExpr(node.right);
      }
      case "Binary": {
        const left = evalExpr(node.left);
        const right = evalExpr(node.right);
        switch (node.op) {
          case "+": return left + right;
          case "-": return left - right;
          case "*": return left * right;
          case "/": return right === 0 ? NaN : left / right;
          case "%": return left % right;
          case "===": return left === right;
          case "!==": return left !== right;
          case "==": return left == right;
          case "!=": return left != right;
          case "<": return left < right;
          case "<=": return left <= right;
          case ">": return left > right;
          case ">=": return left >= right;
          default: throw new TraceExecutionError("UNSUPPORTED_SYNTAX", `Unsupported operator ${node.op}`);
        }
      }
      case "Index": {
        const obj = evalExpr(node.object);
        const idx = evalExpr(node.index);
        if (!Array.isArray(obj)) {
          throw new TraceExecutionError("TYPE_ERROR", "Indexing is only supported on arrays.");
        }
        return obj[idx];
      }
      case "Member": {
        const obj = evalExpr(node.object);
        if (FORBIDDEN_PROPS.has(node.prop)) {
          throw new TraceExecutionError("UNSUPPORTED_PROPERTY", `Property '.${node.prop}' is not permitted.`);
        }
        if (obj?.__console && node.prop === "log") return { __consoleLog: true };
        if (Array.isArray(obj)) {
          if (node.prop === "length") return obj.length;
          if (node.prop === "push") return { __arrayMethod: "push", target: obj };
          if (node.prop === "pop") return { __arrayMethod: "pop", target: obj };
          if (node.prop === "shift") return { __arrayMethod: "shift", target: obj };
        }
        if (typeof obj === "string" && node.prop === "length") return obj.length;
        if (obj && typeof obj === "object" && !Array.isArray(obj)) {
          return obj[node.prop];
        }
        throw new TraceExecutionError("UNSUPPORTED_PROPERTY", `Property '.${node.prop}' is not supported.`);
      }
      case "Update": {
        if (node.argument.type !== "Ident") {
          throw new TraceExecutionError("UNSUPPORTED_SYNTAX", "Update operator requires a variable.");
        }
        const scope = findScope(node.argument.name);
        if (!scope) throw new TraceExecutionError("REFERENCE_ERROR", `'${node.argument.name}' is not defined.`);
        const prev = Number(scope.get(node.argument.name));
        const next = node.op === "++" ? prev + 1 : prev - 1;
        scope.set(node.argument.name, next);
        return prev;
      }
      case "Assign": {
        const value = evalExpr(node.right);
        if (node.left.type === "Ident") {
          const scope = findScope(node.left.name);
          if (!scope) throw new TraceExecutionError("REFERENCE_ERROR", `'${node.left.name}' is not defined.`);
          const current = scope.get(node.left.name);
          const next = node.op === "+=" ? current + value : node.op === "-=" ? current - value : value;
          scope.set(node.left.name, next);
          return next;
        }
        if (node.left.type === "Index") {
          const arr = evalExpr(node.left.object);
          const idx = evalExpr(node.left.index);
          if (!Array.isArray(arr) || !Number.isInteger(idx) || idx < 0 || idx >= MAX_ARRAY_LENGTH) {
            throw new TraceExecutionError("INDEX_ERROR", "Invalid array index assignment.");
          }
          arr[idx] = value;
          return value;
        }
        if (node.left.type === "Member") {
          const obj = evalExpr(node.left.object);
          if (!obj || typeof obj !== "object" || Array.isArray(obj) || FORBIDDEN_PROPS.has(node.left.prop)) {
            throw new TraceExecutionError("UNSUPPORTED_PROPERTY", "Invalid object property assignment.");
          }
          obj[node.left.prop] = value;
          return value;
        }
        throw new TraceExecutionError("UNSUPPORTED_SYNTAX", "Unsupported assignment target.");
      }
      case "Call": {
        const callee = evalExpr(node.callee);
        const args = node.args.map((arg) => evalExpr(arg));
        if (callee?.__consoleLog) {
          outputs.push(args.map((a) => (Array.isArray(a) ? `[${a.join(", ")}]` : String(a))).join(" "));
          return undefined;
        }
        if (callee?.__arrayMethod === "push") {
          if (callee.target.length + args.length > MAX_ARRAY_LENGTH) {
            throw new TraceExecutionError("MEMORY_LIMIT", "Array size exceeds controlled limit.");
          }
          return callee.target.push(...args);
        }
        if (callee?.__arrayMethod === "pop") {
          return callee.target.pop();
        }
        if (callee?.__arrayMethod === "shift") {
          return callee.target.shift();
        }
        if (callee?.__fn) {
          callDepth += 1;
          if (callDepth > MAX_CALL_DEPTH) {
            throw new TraceExecutionError("STACK_OVERFLOW", "Maximum call depth exceeded.");
          }
          const fnScope = new Map();
          callee.params.forEach((param, idx) => fnScope.set(param, args[idx]));
          scopes.push(fnScope);
          try {
            const signal = execBlock(callee.body, false);
            return signal?.type === "return" ? signal.value : undefined;
          } finally {
            scopes.pop();
            callDepth -= 1;
          }
        }
        throw new TraceExecutionError("UNSUPPORTED_CALL", "Unsupported function call.");
      }
      default:
        throw new TraceExecutionError("UNSUPPORTED_SYNTAX", `Unsupported expression ${node.type}`);
    }
  }

  function execBlock(block, pushScope = true) {
    if (pushScope) scopes.push(new Map());
    try {
      for (const stmt of block.body) {
        const signal = execStatement(stmt);
        if (signal) return signal;
      }
      return null;
    } finally {
      if (pushScope) scopes.pop();
    }
  }

  function execStatement(stmt) {
    switch (stmt.type) {
      case "VarDecl": {
        const val = stmt.init ? evalExpr(stmt.init) : undefined;
        scopes[scopes.length - 1].set(stmt.name, val);
        recordStep(stmt.line, `declare ${stmt.name}`, `Initialized ${stmt.name} = ${Array.isArray(val) ? `[${val.join(", ")}]` : String(val)}`);
        return null;
      }
      case "FuncDecl": {
        scopes[scopes.length - 1].set(stmt.name, {
          __fn: true,
          name: stmt.name,
          params: stmt.params,
          body: stmt.body,
        });
        recordStep(stmt.line, `define ${stmt.name}()`, `Defined function ${stmt.name}(${stmt.params.join(", ")})`);
        return null;
      }
      case "ExprStmt": {
        evalExpr(stmt.expr);
        recordStep(stmt.line, "evaluate", "Evaluated expression");
        return null;
      }
      case "If": {
        const cond = Boolean(evalExpr(stmt.test));
        recordStep(stmt.line, "branch", `Condition evaluated to ${cond}`);
        if (cond) return execBlock(stmt.consequent);
        if (stmt.alternate) return execBlock(stmt.alternate);
        return null;
      }
      case "While": {
        while (Boolean(evalExpr(stmt.test))) {
          recordStep(stmt.line, "loop check", "While condition is true");
          const signal = execBlock(stmt.body);
          if (signal) return signal;
        }
        recordStep(stmt.line, "loop exit", "While condition is false");
        return null;
      }
      case "For": {
        scopes.push(new Map());
        try {
          if (stmt.init) execStatement(stmt.init);
          while (!stmt.test || Boolean(evalExpr(stmt.test))) {
            recordStep(stmt.line, "for check", "For loop condition is true");
            const signal = execBlock(stmt.body);
            if (signal) return signal;
            if (stmt.update) evalExpr(stmt.update);
          }
          recordStep(stmt.line, "for exit", "For loop condition is false");
          return null;
        } finally {
          scopes.pop();
        }
      }
      case "Return": {
        const value = stmt.argument ? evalExpr(stmt.argument) : undefined;
        recordStep(stmt.line, "return", `Returned ${String(value)}`, "returned");
        return { type: "return", value };
      }
      default:
        throw new TraceExecutionError("UNSUPPORTED_SYNTAX", `Unsupported statement ${stmt.type}`);
    }
  }

  for (const stmt of ast) {
    execStatement(stmt);
  }

  if (events.length > 0) {
    events[events.length - 1].status = "completed";
  }

  return {
    language: "javascript",
    traceKind: "controlled-interpreter",
    totalSteps: events.length,
    truncated,
    output: outputs,
    events,
  };
}
