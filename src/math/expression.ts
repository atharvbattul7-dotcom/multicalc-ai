export type FuncName = 'sin' | 'cos' | 'tan' | 'exp' | 'ln' | 'sqrt' | 'abs';

export type ExprNode =
  | { type: 'num'; value: number }
  | { type: 'var'; name: string }
  | { type: 'const'; name: 'pi' | 'e' }
  | { type: 'neg'; arg: ExprNode }
  | { type: 'bin'; op: '+' | '-' | '*' | '/' | '^'; left: ExprNode; right: ExprNode }
  | { type: 'fn'; name: FuncName; arg: ExprNode };

type Token =
  | { kind: 'num'; value: number }
  | { kind: 'ident'; value: string }
  | { kind: 'op'; value: '+' | '-' | '*' | '/' | '^' }
  | { kind: 'lparen' }
  | { kind: 'rparen' };

const FUNCTIONS = new Set<string>(['sin', 'cos', 'tan', 'exp', 'ln', 'log', 'sqrt', 'abs']);
const SUPERSCRIPT_MAP: Record<string, string> = {
  '²': '^2',
  '³': '^3',
  '⁴': '^4',
  '⁵': '^5',
  '⁰': '^0',
  '¹': '^1',
  '−': '-',
  '–': '-',
  '·': '*',
  '×': '*',
  'π': 'pi',
};

export function normalizeExpressionInput(raw: string): string {
  let out = raw.trim();
  for (const [k, v] of Object.entries(SUPERSCRIPT_MAP)) {
    out = out.split(k).join(v);
  }
  return out;
}

export function tokenizeExpression(raw: string): Token[] {
  const input = normalizeExpressionInput(raw);
  if (!input) {
    throw new Error('Expression cannot be empty.');
  }

  const tokens: Token[] = [];
  let i = 0;

  while (i < input.length) {
    const ch = input[i];
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }

    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      let dotCount = 0;
      while (i < input.length && /[0-9.]/.test(input[i])) {
        if (input[i] === '.') dotCount += 1;
        numStr += input[i];
        i += 1;
      }
      if (dotCount > 1 || numStr === '.') {
        throw new Error(`Invalid number "${numStr}" in expression.`);
      }
      // Scientific notation like 1e-5
      if (i < input.length && (input[i] === 'e' || input[i] === 'E')) {
        const next = input[i + 1];
        if (next && (/[0-9]/.test(next) || ((next === '+' || next === '-') && /[0-9]/.test(input[i + 2] ?? '')))) {
          numStr += input[i];
          i += 1;
          if (input[i] === '+' || input[i] === '-') {
            numStr += input[i];
            i += 1;
          }
          while (i < input.length && /[0-9]/.test(input[i])) {
            numStr += input[i];
            i += 1;
          }
        }
      }
      const value = Number(numStr);
      if (!Number.isFinite(value)) {
        throw new Error(`Invalid numeric value "${numStr}".`);
      }
      tokens.push({ kind: 'num', value });
      continue;
    }

    if (/[a-zA-Z_]/.test(ch)) {
      let word = '';
      while (i < input.length && /[a-zA-Z_0-9]/.test(input[i])) {
        word += input[i];
        i += 1;
      }
      const lower = word.toLowerCase();
      if (FUNCTIONS.has(lower) || lower === 'pi') {
        tokens.push({ kind: 'ident', value: lower === 'log' ? 'ln' : lower });
      } else {
        // Handle compact multivariable products like xy, x2y, rcos, pix
        let cursor = 0;
        while (cursor < word.length) {
          const rest = word.slice(cursor).toLowerCase();
          const matchedFn = Array.from(FUNCTIONS).find((fn) => rest.startsWith(fn));
          if (matchedFn) {
            tokens.push({ kind: 'ident', value: matchedFn === 'log' ? 'ln' : matchedFn });
            cursor += matchedFn.length;
            continue;
          }
          if (rest.startsWith('pi')) {
            tokens.push({ kind: 'ident', value: 'pi' });
            cursor += 2;
            continue;
          }
          const c = word[cursor].toLowerCase();
          if (/[a-z]/.test(c)) {
            tokens.push({ kind: 'ident', value: c });
            cursor += 1;
          } else if (/[0-9]/.test(c)) {
            let digits = '';
            while (cursor < word.length && /[0-9]/.test(word[cursor])) {
              digits += word[cursor];
              cursor += 1;
            }
            tokens.push({ kind: 'num', value: Number(digits) });
          } else {
            throw new Error(`Unsupported symbol "${word[cursor]}" in "${word}".`);
          }
        }
      }
      continue;
    }

    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '^') {
      tokens.push({ kind: 'op', value: ch });
      i += 1;
      continue;
    }

    if (ch === '(') {
      tokens.push({ kind: 'lparen' });
      i += 1;
      continue;
    }

    if (ch === ')') {
      tokens.push({ kind: 'rparen' });
      i += 1;
      continue;
    }

    throw new Error(`Unexpected character "${ch}" in expression.`);
  }

  // Insert implicit multiplication tokens where appropriate
  const expanded: Token[] = [];
  for (let idx = 0; idx < tokens.length; idx += 1) {
    const prev = expanded[expanded.length - 1];
    const curr = tokens[idx];
    if (prev) {
      const prevIsValue =
        prev.kind === 'num' ||
        prev.kind === 'rparen' ||
        (prev.kind === 'ident' && !FUNCTIONS.has(prev.value));
      const currStartsValue =
        curr.kind === 'num' || curr.kind === 'lparen' || curr.kind === 'ident';
      if (prevIsValue && currStartsValue) {
        expanded.push({ kind: 'op', value: '*' });
      }
    }
    expanded.push(curr);
  }

  return expanded;
}

export function parseExpression(raw: string): ExprNode {
  const tokens = tokenizeExpression(raw);
  let pos = 0;

  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  function parseAddSub(): ExprNode {
    let left = parseMulDiv();
    while (peek()?.kind === 'op' && (peek() as { kind: 'op'; value: string }).value.match(/^[+-]$/)) {
      const op = (consume() as { kind: 'op'; value: '+' | '-' }).value;
      const right = parseMulDiv();
      left = { type: 'bin', op, left, right };
    }
    return left;
  }

  function parseMulDiv(): ExprNode {
    let left = parseUnary();
    while (peek()?.kind === 'op' && (peek() as { kind: 'op'; value: string }).value.match(/^[*/]$/)) {
      const op = (consume() as { kind: 'op'; value: '*' | '/' }).value;
      const right = parseUnary();
      left = { type: 'bin', op, left, right };
    }
    return left;
  }

  function parseUnary(): ExprNode {
    const tok = peek();
    if (tok?.kind === 'op' && tok.value === '-') {
      consume();
      return { type: 'neg', arg: parseUnary() };
    }
    if (tok?.kind === 'op' && tok.value === '+') {
      consume();
      return parseUnary();
    }
    return parsePow();
  }

  function parsePow(): ExprNode {
    const base = parsePrimary();
    const tok = peek();
    if (tok?.kind === 'op' && tok.value === '^') {
      consume();
      const exp = parseUnary();
      return { type: 'bin', op: '^', left: base, right: exp };
    }
    return base;
  }

  function parsePrimary(): ExprNode {
    const tok = peek();
    if (!tok) {
      throw new Error('Unexpected end of expression.');
    }

    if (tok.kind === 'num') {
      consume();
      return { type: 'num', value: tok.value };
    }

    if (tok.kind === 'ident') {
      consume();
      if (FUNCTIONS.has(tok.value)) {
        const fnName = (tok.value === 'log' ? 'ln' : tok.value) as FuncName;
        if (peek()?.kind === 'lparen') {
          consume();
          const arg = parseAddSub();
          if (peek()?.kind !== 'rparen') {
            throw new Error(`Missing closing parenthesis for ${fnName}(...)`);
          }
          consume();
          return { type: 'fn', name: fnName, arg };
        }
        // Allow compact notation like "cos y" or "sin x"
        const arg = parsePrimary();
        return { type: 'fn', name: fnName, arg };
      }
      if (tok.value === 'pi' || tok.value === 'e') {
        return { type: 'const', name: tok.value };
      }
      return { type: 'var', name: tok.value };
    }

    if (tok.kind === 'lparen') {
      consume();
      const expr = parseAddSub();
      if (peek()?.kind !== 'rparen') {
        throw new Error('Missing closing parenthesis ")".');
      }
      consume();
      return expr;
    }

    throw new Error(`Unexpected token in expression.`);
  }

  const ast = parseAddSub();
  if (pos < tokens.length) {
    throw new Error('Unexpected trailing tokens in expression.');
  }
  return ast;
}

export function evaluateAst(node: ExprNode, vars: Record<string, number>): number {
  switch (node.type) {
    case 'num':
      return node.value;
    case 'const':
      return node.name === 'pi' ? Math.PI : Math.E;
    case 'var': {
      if (node.name in vars) return vars[node.name];
      throw new Error(`Unknown variable "${node.name}". Use x and y.`);
    }
    case 'neg':
      return -evaluateAst(node.arg, vars);
    case 'fn': {
      const a = evaluateAst(node.arg, vars);
      switch (node.name) {
        case 'sin':
          return Math.sin(a);
        case 'cos':
          return Math.cos(a);
        case 'tan':
          return Math.tan(a);
        case 'exp':
          return Math.exp(a);
        case 'ln':
          return a > 0 ? Math.log(a) : Number.NaN;
        case 'sqrt':
          return a >= 0 ? Math.sqrt(a) : Number.NaN;
        case 'abs':
          return Math.abs(a);
      }
    }
    case 'bin': {
      const l = evaluateAst(node.left, vars);
      const r = evaluateAst(node.right, vars);
      switch (node.op) {
        case '+':
          return l + r;
        case '-':
          return l - r;
        case '*':
          return l * r;
        case '/':
          return r === 0 ? Number.NaN : l / r;
        case '^':
          return Math.pow(l, r);
      }
    }
  }
}

export function compileExpression(raw: string): {
  ast: ExprNode;
  evalAt: (x: number, y: number) => number;
} {
  const ast = parseExpression(raw);
  return {
    ast,
    evalAt: (x: number, y: number) => evaluateAst(ast, { x, y }),
  };
}

export function dependsOnVar(node: ExprNode, variable: string): boolean {
  switch (node.type) {
    case 'num':
    case 'const':
      return false;
    case 'var':
      return node.name === variable;
    case 'neg':
    case 'fn':
      return dependsOnVar(node.arg, variable);
    case 'bin':
      return dependsOnVar(node.left, variable) || dependsOnVar(node.right, variable);
  }
}

export function differentiateAst(node: ExprNode, variable: string): ExprNode {
  switch (node.type) {
    case 'num':
    case 'const':
      return { type: 'num', value: 0 };
    case 'var':
      return { type: 'num', value: node.name === variable ? 1 : 0 };
    case 'neg':
      return { type: 'neg', arg: differentiateAst(node.arg, variable) };
    case 'bin': {
      const u = node.left;
      const v = node.right;
      const du = differentiateAst(u, variable);
      const dv = differentiateAst(v, variable);
      switch (node.op) {
        case '+':
        case '-':
          return { type: 'bin', op: node.op, left: du, right: dv };
        case '*':
          return {
            type: 'bin',
            op: '+',
            left: { type: 'bin', op: '*', left: du, right: v },
            right: { type: 'bin', op: '*', left: u, right: dv },
          };
        case '/':
          return {
            type: 'bin',
            op: '/',
            left: {
              type: 'bin',
              op: '-',
              left: { type: 'bin', op: '*', left: du, right: v },
              right: { type: 'bin', op: '*', left: u, right: dv },
            },
            right: { type: 'bin', op: '^', left: v, right: { type: 'num', value: 2 } },
          };
        case '^': {
          if (!dependsOnVar(v, variable)) {
            return {
              type: 'bin',
              op: '*',
              left: {
                type: 'bin',
                op: '*',
                left: v,
                right: {
                  type: 'bin',
                  op: '^',
                  left: u,
                  right: { type: 'bin', op: '-', left: v, right: { type: 'num', value: 1 } },
                },
              },
              right: du,
            };
          }
          if (!dependsOnVar(u, variable)) {
            return {
              type: 'bin',
              op: '*',
              left: {
                type: 'bin',
                op: '*',
                left: node,
                right: { type: 'fn', name: 'ln', arg: u },
              },
              right: dv,
            };
          }
          return {
            type: 'bin',
            op: '*',
            left: node,
            right: {
              type: 'bin',
              op: '+',
              left: { type: 'bin', op: '*', left: dv, right: { type: 'fn', name: 'ln', arg: u } },
              right: {
                type: 'bin',
                op: '/',
                left: { type: 'bin', op: '*', left: v, right: du },
                right: u,
              },
            },
          };
        }
      }
    }
    case 'fn': {
      const u = node.arg;
      const du = differentiateAst(u, variable);
      let outer: ExprNode;
      switch (node.name) {
        case 'sin':
          outer = { type: 'fn', name: 'cos', arg: u };
          break;
        case 'cos':
          outer = { type: 'neg', arg: { type: 'fn', name: 'sin', arg: u } };
          break;
        case 'tan':
          outer = {
            type: 'bin',
            op: '/',
            left: { type: 'num', value: 1 },
            right: {
              type: 'bin',
              op: '^',
              left: { type: 'fn', name: 'cos', arg: u },
              right: { type: 'num', value: 2 },
            },
          };
          break;
        case 'exp':
          outer = { type: 'fn', name: 'exp', arg: u };
          break;
        case 'ln':
          outer = { type: 'bin', op: '/', left: { type: 'num', value: 1 }, right: u };
          break;
        case 'sqrt':
          outer = {
            type: 'bin',
            op: '/',
            left: { type: 'num', value: 1 },
            right: {
              type: 'bin',
              op: '*',
              left: { type: 'num', value: 2 },
              right: { type: 'fn', name: 'sqrt', arg: u },
            },
          };
          break;
        case 'abs':
          outer = {
            type: 'bin',
            op: '/',
            left: u,
            right: { type: 'fn', name: 'abs', arg: u },
          };
          break;
      }
      return { type: 'bin', op: '*', left: outer, right: du };
    }
  }
}

export function astKey(node: ExprNode): string {
  switch (node.type) {
    case 'num':
      return `N(${Object.is(node.value, -0) ? 0 : node.value})`;
    case 'const':
      return `C(${node.name})`;
    case 'var':
      return `V(${node.name})`;
    case 'neg':
      return `-(${astKey(node.arg)})`;
    case 'fn':
      return `${node.name}(${astKey(node.arg)})`;
    case 'bin':
      return `(${astKey(node.left)}${node.op}${astKey(node.right)})`;
  }
}

function flattenSumTerms(node: ExprNode, sign = 1): Array<{ coef: number; core: ExprNode | null }> {
  if (node.type === 'num') {
    return [{ coef: sign * node.value, core: null }];
  }
  if (node.type === 'neg') {
    return flattenSumTerms(node.arg, -sign);
  }
  if (node.type === 'bin' && node.op === '+') {
    return [...flattenSumTerms(node.left, sign), ...flattenSumTerms(node.right, sign)];
  }
  if (node.type === 'bin' && node.op === '-') {
    return [...flattenSumTerms(node.left, sign), ...flattenSumTerms(node.right, -sign)];
  }
  const factors = flattenProductFactors(node);
  const { coef, core } = rebuildProductCore(factors);
  return [{ coef: sign * coef, core }];
}

function flattenProductFactors(node: ExprNode): { coef: number; factors: ExprNode[] } {
  if (node.type === 'num') {
    return { coef: node.value, factors: [] };
  }
  if (node.type === 'neg') {
    const inner = flattenProductFactors(node.arg);
    return { coef: -inner.coef, factors: inner.factors };
  }
  if (node.type === 'bin' && node.op === '*') {
    const l = flattenProductFactors(node.left);
    const r = flattenProductFactors(node.right);
    return { coef: l.coef * r.coef, factors: [...l.factors, ...r.factors] };
  }
  return { coef: 1, factors: [node] };
}

function rebuildProductCore(prod: { coef: number; factors: ExprNode[] }): {
  coef: number;
  core: ExprNode | null;
} {
  if (prod.coef === 0) return { coef: 0, core: null };
  if (prod.factors.length === 0) return { coef: prod.coef, core: null };

  // Group identical factors into powers
  const map = new Map<string, { base: ExprNode; exp: number }>();
  const extra: ExprNode[] = [];

  for (const f of prod.factors) {
    if (f.type === 'bin' && f.op === '^' && f.right.type === 'num') {
      const k = astKey(f.left);
      const prev = map.get(k);
      if (prev) {
        prev.exp += f.right.value;
      } else {
        map.set(k, { base: f.left, exp: f.right.value });
      }
    } else {
      const k = astKey(f);
      const prev = map.get(k);
      if (prev) {
        prev.exp += 1;
      } else {
        map.set(k, { base: f, exp: 1 });
      }
    }
  }

  const merged: ExprNode[] = [];
  for (const entry of Array.from(map.values()).sort((a, b) => astKey(a.base).localeCompare(astKey(b.base)))) {
    if (entry.exp === 0) continue;
    if (entry.exp === 1) {
      merged.push(entry.base);
    } else {
      merged.push({ type: 'bin', op: '^', left: entry.base, right: { type: 'num', value: entry.exp } });
    }
  }
  merged.push(...extra);

  if (merged.length === 0) return { coef: prod.coef, core: null };
  let acc = merged[0];
  for (let i = 1; i < merged.length; i += 1) {
    acc = { type: 'bin', op: '*', left: acc, right: merged[i] };
  }
  return { coef: prod.coef, core: acc };
}

function isTrigSquarePair(a: ExprNode | null, b: ExprNode | null): ExprNode | null {
  if (!a || !b) return null;
  // Detect sin(u)^2 + cos(u)^2 (optionally multiplied by common factor)
  const extractSqTrig = (node: ExprNode): { kind: 'sin' | 'cos'; arg: ExprNode; rest: ExprNode | null } | null => {
    const prod = flattenProductFactors(node);
    if (prod.coef !== 1) return null;
    for (let i = 0; i < prod.factors.length; i += 1) {
      const f = prod.factors[i];
      if (
        f.type === 'bin' &&
        f.op === '^' &&
        f.right.type === 'num' &&
        f.right.value === 2 &&
        f.left.type === 'fn' &&
        (f.left.name === 'sin' || f.left.name === 'cos')
      ) {
        const restFactors = prod.factors.filter((_, idx) => idx !== i);
        const rest = rebuildProductCore({ coef: 1, factors: restFactors }).core;
        return { kind: f.left.name, arg: f.left.arg, rest };
      }
    }
    return null;
  };

  const ta = extractSqTrig(a);
  const tb = extractSqTrig(b);
  if (!ta || !tb) return null;
  if (ta.kind === tb.kind) return null;
  if (astKey(ta.arg) !== astKey(tb.arg)) return null;
  const restKeyA = ta.rest ? astKey(ta.rest) : '1';
  const restKeyB = tb.rest ? astKey(tb.rest) : '1';
  if (restKeyA !== restKeyB) return null;
  return ta.rest ?? { type: 'num', value: 1 };
}

function simplifyOnce(node: ExprNode): ExprNode {
  switch (node.type) {
    case 'num':
    case 'var':
    case 'const':
      return node;
    case 'neg': {
      const arg = simplifyOnce(node.arg);
      if (arg.type === 'num') return { type: 'num', value: arg.value === 0 ? 0 : -arg.value };
      if (arg.type === 'neg') return arg.arg;
      return { type: 'neg', arg };
    }
    case 'fn': {
      const arg = simplifyOnce(node.arg);
      if (arg.type === 'num') {
        const val = evaluateAst({ type: 'fn', name: node.name, arg }, {});
        if (Number.isInteger(val)) return { type: 'num', value: val };
      }
      return { type: 'fn', name: node.name, arg };
    }
    case 'bin': {
      const left = simplifyOnce(node.left);
      const right = simplifyOnce(node.right);

      if (node.op === '^') {
        if (right.type === 'num') {
          if (right.value === 0) return { type: 'num', value: 1 };
          if (right.value === 1) return left;
          if (left.type === 'num') {
            const p = Math.pow(left.value, right.value);
            if (Number.isFinite(p) && Math.abs(p) < 1e9) return { type: 'num', value: p };
          }
          if (left.type === 'bin' && left.op === '^' && left.right.type === 'num') {
            return {
              type: 'bin',
              op: '^',
              left: left.left,
              right: { type: 'num', value: left.right.value * right.value },
            };
          }
        }
        return { type: 'bin', op: '^', left, right };
      }

      if (node.op === '/') {
        if (left.type === 'num' && left.value === 0) return { type: 'num', value: 0 };
        if (right.type === 'num') {
          if (right.value === 1) return left;
          if (right.value === -1) return simplifyOnce({ type: 'neg', arg: left });
          if (left.type === 'num' && Number.isInteger(left.value / right.value)) {
            return { type: 'num', value: left.value / right.value };
          }
        }
        if (astKey(left) === astKey(right)) return { type: 'num', value: 1 };
        return { type: 'bin', op: '/', left, right };
      }

      if (node.op === '*') {
        // Distribute numeric or simple factors over +/- if it helps combine terms like 2x*(x) or (x+y)*(1)
        if (left.type === 'num' && left.value === 0) return { type: 'num', value: 0 };
        if (right.type === 'num' && right.value === 0) return { type: 'num', value: 0 };

        // Distribute simple products over sums when one side is a sum/difference
        const isSmallSum = (
          n: ExprNode
        ): n is Extract<ExprNode, { type: 'bin' }> =>
          n.type === 'bin' && (n.op === '+' || n.op === '-');
        if (isSmallSum(left) && !isSmallSum(right)) {
          return simplifyOnce({
            type: 'bin',
            op: left.op,
            left: { type: 'bin', op: '*', left: left.left, right },
            right: { type: 'bin', op: '*', left: left.right, right },
          });
        }
        if (isSmallSum(right) && !isSmallSum(left)) {
          return simplifyOnce({
            type: 'bin',
            op: right.op,
            left: { type: 'bin', op: '*', left, right: right.left },
            right: { type: 'bin', op: '*', left, right: right.right },
          });
        }

        const prod = flattenProductFactors({ type: 'bin', op: '*', left, right });
        const { coef, core } = rebuildProductCore(prod);
        if (coef === 0) return { type: 'num', value: 0 };
        if (!core) return { type: 'num', value: coef };
        if (coef === 1) return core;
        if (coef === -1) return { type: 'neg', arg: core };
        return { type: 'bin', op: '*', left: { type: 'num', value: coef }, right: core };
      }

      // '+' or '-'
      const terms = flattenSumTerms({ type: 'bin', op: node.op, left, right });
      const combined = new Map<string, { coef: number; core: ExprNode | null }>();
      for (const term of terms) {
        if (term.coef === 0) continue;
        const key = term.core ? astKey(term.core) : '__CONST__';
        const existing = combined.get(key);
        if (existing) {
          existing.coef += term.coef;
        } else {
          combined.set(key, { coef: term.coef, core: term.core });
        }
      }

      const list = Array.from(combined.values()).filter((t) => Math.abs(t.coef) > 1e-12);

      // Apply sin^2 + cos^2 = 1 cancellation across matching coefficients
      const used = new Set<number>();
      const afterTrig: Array<{ coef: number; core: ExprNode | null }> = [];
      for (let i = 0; i < list.length; i += 1) {
        if (used.has(i)) continue;
        let matched = false;
        for (let j = i + 1; j < list.length; j += 1) {
          if (used.has(j)) continue;
          if (Math.abs(list[i].coef - list[j].coef) < 1e-12) {
            const trigFactor = isTrigSquarePair(list[i].core, list[j].core);
            if (trigFactor) {
              used.add(i);
              used.add(j);
              const nextCore = trigFactor.type === 'num' && trigFactor.value === 1 ? null : trigFactor;
              afterTrig.push({ coef: list[i].coef, core: nextCore });
              matched = true;
              break;
            }
          }
        }
        if (!matched) {
          afterTrig.push(list[i]);
        }
      }

      // Re-combine in case trig simplification produced matching terms
      const recombined = new Map<string, { coef: number; core: ExprNode | null }>();
      for (const t of afterTrig) {
        const key = t.core ? astKey(t.core) : '__CONST__';
        const existing = recombined.get(key);
        if (existing) existing.coef += t.coef;
        else recombined.set(key, { ...t });
      }

      const finalTerms = Array.from(recombined.values()).filter((t) => Math.abs(t.coef) > 1e-12);
      if (finalTerms.length === 0) return { type: 'num', value: 0 };

      const termToNode = (t: { coef: number; core: ExprNode | null }): ExprNode => {
        if (!t.core) return { type: 'num', value: t.coef };
        if (t.coef === 1) return t.core;
        if (t.coef === -1) return { type: 'neg', arg: t.core };
        return { type: 'bin', op: '*', left: { type: 'num', value: t.coef }, right: t.core };
      };

      let acc = termToNode(finalTerms[0]);
      for (let i = 1; i < finalTerms.length; i += 1) {
        const t = finalTerms[i];
        if (t.coef < 0) {
          acc = {
            type: 'bin',
            op: '-',
            left: acc,
            right: termToNode({ coef: -t.coef, core: t.core }),
          };
        } else {
          acc = { type: 'bin', op: '+', left: acc, right: termToNode(t) };
        }
      }
      return acc;
    }
  }
}

export function simplifyAst(node: ExprNode): ExprNode {
  let curr = node;
  for (let pass = 0; pass < 5; pass += 1) {
    const next = simplifyOnce(curr);
    if (astKey(next) === astKey(curr)) return next;
    curr = next;
  }
  return curr;
}

function precedence(node: ExprNode): number {
  switch (node.type) {
    case 'num':
    case 'var':
    case 'const':
    case 'fn':
      return 4;
    case 'neg':
      return 2.5;
    case 'bin':
      if (node.op === '+' || node.op === '-') return 1;
      if (node.op === '*' || node.op === '/') return 2;
      return 3;
  }
}

function formatNum(v: number): string {
  if (Math.abs(v) < 1e-12) return '0';
  if (Number.isInteger(v)) return String(v);
  const rounded = Number(v.toFixed(4));
  return String(rounded);
}

export function formatAst(node: ExprNode): string {
  switch (node.type) {
    case 'num':
      return formatNum(node.value);
    case 'var':
      return node.name;
    case 'const':
      return node.name === 'pi' ? 'π' : 'e';
    case 'neg': {
      const inner = formatAst(node.arg);
      if (node.arg.type === 'bin' && (node.arg.op === '+' || node.arg.op === '-')) {
        return `-(${inner})`;
      }
      return `-${inner}`;
    }
    case 'fn':
      return `${node.name}(${formatAst(node.arg)})`;
    case 'bin': {
      const p = precedence(node);
      let l = formatAst(node.left);
      let r = formatAst(node.right);
      if (precedence(node.left) < p) l = `(${l})`;
      if (
        precedence(node.right) < p ||
        ((node.op === '-' || node.op === '/') && precedence(node.right) === p)
      ) {
        r = `(${r})`;
      }
      if (node.op === '+') return `${l} + ${r}`;
      if (node.op === '-') return `${l} - ${r}`;
      if (node.op === '^') return `${l}^${r}`;
      if (node.op === '/') return `${l} / ${r}`;
      // Multiplication formatting: omit '*' between number and variable/fn/const/paren
      const leftSimpleNumOrVar =
        node.left.type === 'num' || node.left.type === 'const' || node.left.type === 'var';
      const rightStartsLetter =
        node.right.type === 'var' ||
        node.right.type === 'const' ||
        node.right.type === 'fn' ||
        (node.right.type === 'bin' && node.right.op === '^' && node.right.left.type !== 'num');
      if (leftSimpleNumOrVar && rightStartsLetter) {
        return `${l}${r}`;
      }
      return `${l} · ${r}`;
    }
  }
}

export function differentiateSymbolic(rawExpr: string, variable: 'x' | 'y'): {
  node: ExprNode;
  formatted: string;
} {
  const ast = parseExpression(rawExpr);
  const diff = simplifyAst(differentiateAst(ast, variable));
  return { node: diff, formatted: formatAst(diff) };
}
