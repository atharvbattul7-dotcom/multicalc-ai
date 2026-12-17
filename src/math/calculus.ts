import {
  compileExpression,
  differentiateAst,
  evaluateAst,
  formatAst,
  parseExpression,
  simplifyAst,
  type ExprNode,
} from './expression';

const H = 1e-5;

export function numericalPartialX(fn: (x: number, y: number) => number, x: number, y: number): number {
  return (fn(x + H, y) - fn(x - H, y)) / (2 * H);
}

export function numericalPartialY(fn: (x: number, y: number) => number, x: number, y: number): number {
  return (fn(x, y + H) - fn(x, y - H)) / (2 * H);
}

export function formatNumber(v: number, decimals = 4): string {
  if (!Number.isFinite(v)) return 'Undefined';
  const cleaned = Math.abs(v) < 1e-10 ? 0 : v;
  return cleaned.toFixed(decimals);
}

export interface JacobianResult {
  uExpr: string;
  vExpr: string;
  x: number;
  y: number;
  mappedU: number;
  mappedV: number;
  symbolicPartials: {
    ux: string;
    uy: string;
    vx: string;
    vy: string;
  };
  numericPartials: {
    ux: number;
    uy: number;
    vx: number;
    vy: number;
  };
  symbolicDet: string;
  determinantNode: ExprNode;
  determinantValue: number;
  steps: Array<{ title: string; detail: string; formula: string }>;
}

export function computeJacobian(uExpr: string, vExpr: string, x: number, y: number): JacobianResult {
  const uAst = parseExpression(uExpr);
  const vAst = parseExpression(vExpr);

  const uxAst = simplifyAst(differentiateAst(uAst, 'x'));
  const uyAst = simplifyAst(differentiateAst(uAst, 'y'));
  const vxAst = simplifyAst(differentiateAst(vAst, 'x'));
  const vyAst = simplifyAst(differentiateAst(vAst, 'y'));

  const detAst = simplifyAst({
    type: 'bin',
    op: '-',
    left: { type: 'bin', op: '*', left: uxAst, right: vyAst },
    right: { type: 'bin', op: '*', left: uyAst, right: vxAst },
  });

  const vars = { x, y };
  const mappedU = evaluateAst(uAst, vars);
  const mappedV = evaluateAst(vAst, vars);
  const uxNum = evaluateAst(uxAst, vars);
  const uyNum = evaluateAst(uyAst, vars);
  const vxNum = evaluateAst(vxAst, vars);
  const vyNum = evaluateAst(vyAst, vars);
  const determinantValue = uxNum * vyNum - uyNum * vxNum;

  const symbolicPartials = {
    ux: formatAst(uxAst),
    uy: formatAst(uyAst),
    vx: formatAst(vxAst),
    vy: formatAst(vyAst),
  };

  const symbolicDet = formatAst(detAst);

  return {
    uExpr,
    vExpr,
    x,
    y,
    mappedU,
    mappedV,
    symbolicPartials,
    numericPartials: { ux: uxNum, uy: uyNum, vx: vxNum, vy: vyNum },
    symbolicDet,
    determinantNode: detAst,
    determinantValue,
    steps: [
      {
        title: '1. Differentiate u(x, y) partially with respect to x and y',
        detail: `Starting from u(x, y) = ${uExpr}, hold the other coordinate fixed to compute first-order partials.`,
        formula: `∂u/∂x = ${symbolicPartials.ux}  |  ∂u/∂y = ${symbolicPartials.uy}`,
      },
      {
        title: '2. Differentiate v(x, y) partially with respect to x and y',
        detail: `Starting from v(x, y) = ${vExpr}, compute first-order partial derivatives with respect to x and y.`,
        formula: `∂v/∂x = ${symbolicPartials.vx}  |  ∂v/∂y = ${symbolicPartials.vy}`,
      },
      {
        title: '3. Assemble the 2×2 Jacobian matrix J(x, y)',
        detail: 'Place the gradient of u in row 1 and the gradient of v in row 2.',
        formula: `J(x, y) = [ ${symbolicPartials.ux}, ${symbolicPartials.uy} ; ${symbolicPartials.vx}, ${symbolicPartials.vy} ]`,
      },
      {
        title: '4. Compute and simplify det(J)',
        detail: 'Evaluate det(J) = (∂u/∂x)(∂v/∂y) − (∂u/∂y)(∂v/∂x) and simplify algebraically.',
        formula: `det(J) = ${symbolicDet}`,
      },
      {
        title: `5. Evaluate at (${x}, ${y})`,
        detail: 'Substitute the evaluation coordinates into the determinant and transformed coordinates (u, v).',
        formula: `J(${x}, ${y}) = ${formatNumber(determinantValue, 4)}  |  (u, v) = (${formatNumber(mappedU, 3)}, ${formatNumber(mappedV, 3)})`,
      },
    ],
  };
}

export interface DependenceGridCell {
  x: number;
  y: number;
  det: number;
  isZero: boolean;
}

export interface FunctionalDependenceResult {
  jacobian: JacobianResult;
  status: 'dependent' | 'independent' | 'locally_singular';
  headline: string;
  relationHint: string;
  summary: string;
  scopeNote: string;
  grid: DependenceGridCell[];
  nonzeroCount: number;
  zeroCount: number;
}

export function analyzeFunctionalDependence(
  uExpr: string,
  vExpr: string,
  x0: number,
  y0: number
): FunctionalDependenceResult {
  const jacobian = computeJacobian(uExpr, vExpr, x0, y0);
  const grid: DependenceGridCell[] = [];
  const step = 0.75;
  let zeroCount = 0;
  let nonzeroCount = 0;

  for (let row = -2; row <= 2; row += 1) {
    for (let col = -2; col <= 2; col += 1) {
      const gx = Number((x0 + col * step).toFixed(3));
      const gy = Number((y0 - row * step).toFixed(3));
      let val = Number.NaN;
      try {
        val = evaluateAst(jacobian.determinantNode, { x: gx, y: gy });
      } catch {
        val = Number.NaN;
      }
      const isZero = Number.isFinite(val) && Math.abs(val) < 1e-6;
      if (isZero) zeroCount += 1;
      else if (Number.isFinite(val)) nonzeroCount += 1;
      grid.push({ x: gx, y: gy, det: val, isZero });
    }
  }

  const allZero = zeroCount > 0 && nonzeroCount === 0;
  const detAtPointZero = Number.isFinite(jacobian.determinantValue) && Math.abs(jacobian.determinantValue) < 1e-6;

  const uAst = parseExpression(uExpr);
  const vAst = parseExpression(vExpr);

  if (allZero) {
    // Check linear, quadratic, offset, or Pythagorean relations across multiple neighborhood points
    const samples: Array<{ u: number; v: number }> = [];
    for (let row = -1; row <= 1; row += 1) {
      for (let col = -1; col <= 1; col += 1) {
        try {
          const sx = x0 + col * 0.75;
          const sy = y0 + row * 0.75;
          const u = evaluateAst(uAst, { x: sx, y: sy });
          const v = evaluateAst(vAst, { x: sx, y: sy });
          if (Number.isFinite(u) && Number.isFinite(v)) {
            samples.push({ u, v });
          }
        } catch {
          // ignore singular sample points
        }
      }
    }

    let relationHint = 'Implicit F(u, v) = 0';
    const nonZeroU = samples.filter((s) => Math.abs(s.u) > 1e-4);
    if (nonZeroU.length >= 2) {
      const ratios = nonZeroU.map((s) => s.v / s.u);
      const sqRatios = nonZeroU.map((s) => s.v / (s.u * s.u));
      const diffs = samples.map((s) => s.v - s.u);
      const sumSq = samples.map((s) => s.u * s.u + s.v * s.v);

      const isConst = (arr: number[]) =>
        arr.every((val) => Math.abs(val - arr[0]) < 1e-4 * Math.max(1, Math.abs(arr[0])));

      if (isConst(ratios)) {
        const k = ratios[0];
        const kRounded = Math.abs(k - Math.round(k)) < 1e-4 ? Math.round(k) : Number(k.toFixed(3));
        relationHint = kRounded === 1 ? 'v = u (Linear)' : `v = ${kRounded}·u (Linear)`;
      } else if (isConst(sqRatios)) {
        const k = sqRatios[0];
        const kRounded = Math.abs(k - Math.round(k)) < 1e-4 ? Math.round(k) : Number(k.toFixed(3));
        relationHint = kRounded === 1 ? 'v = u² (Algebraic)' : `v = ${kRounded}·u² (Algebraic)`;
      } else if (samples.length >= 2 && isConst(diffs)) {
        const c = diffs[0];
        const cVal = Math.abs(c - Math.round(c)) < 1e-4 ? Math.round(c) : Number(c.toFixed(3));
        relationHint = `v − u = ${cVal} (Linear Offset)`;
      } else if (samples.length >= 2 && isConst(sumSq)) {
        const c = sumSq[0];
        const cVal = Math.abs(c - Math.round(c)) < 1e-4 ? Math.round(c) : Number(c.toFixed(3));
        relationHint = `u² + v² = ${cVal} (Circular)`;
      }
    }

    return {
      jacobian,
      status: 'dependent',
      headline: 'Functionally Dependent (J ≡ 0)',
      relationHint,
      summary:
        'The Jacobian determinant vanishes identically across the sampled neighborhood (det(J) ≡ 0). Therefore u and v are functionally dependent and satisfy a relation F(u, v) = 0.',
      scopeNote:
        'Vanishing Jacobian across an open neighborhood guarantees a local functional relation between u and v.',
      grid,
      nonzeroCount,
      zeroCount,
    };
  }

  if (detAtPointZero) {
    return {
      jacobian,
      status: 'locally_singular',
      headline: 'Singular at Evaluation Point (J = 0 locally)',
      relationHint: 'Independent globally · Critical locus',
      summary: `While det(J) vanishes at (${x0}, ${y0}), it is nonzero at ${nonzeroCount} nearby sample points. Thus u and v are not identically dependent, though the mapping loses local invertibility at this point.`,
      scopeNote:
        'The Inverse Function Theorem fails only on the singular locus where det(J) = 0.',
      grid,
      nonzeroCount,
      zeroCount,
    };
  }

  return {
    jacobian,
    status: 'independent',
    headline: 'Locally Functionally Independent Everywhere',
    relationHint: 'None (Independent)',
    summary: `The Jacobian determinant evaluates to ${formatNumber(jacobian.determinantValue, 4)} ≠ 0 at (${x0}, ${y0}) with ${nonzeroCount} nonzero neighborhood samples. By the Inverse Function Theorem, u and v are locally independent.`,
    scopeNote:
      'Nonzero determinant guarantees local functional independence and local invertibility near every regular point; global one-to-one behavior on the full domain depends on mapping structure.',
    grid,
    nonzeroCount,
    zeroCount,
  };
}

export interface ErrorPropagationResult {
  expr: string;
  x: number;
  y: number;
  dx: number;
  dy: number;
  symbolicFx: string;
  symbolicFy: string;
  fxVal: number;
  fyVal: number;
  originalValue: number;
  fxDx: number;
  fyDy: number;
  totalDifferentialDz: number;
  approxNewValue: number;
  actualNewValue: number;
  exactDeltaZ: number;
  absError: number;
  relError: number | null;
  pctError: number | null;
  steps: Array<{ title: string; detail: string; formula: string }>;
}

export function computeErrorApproximation(
  expr: string,
  x: number,
  y: number,
  dx: number,
  dy: number
): ErrorPropagationResult {
  const ast = parseExpression(expr);
  const fxAst = simplifyAst(differentiateAst(ast, 'x'));
  const fyAst = simplifyAst(differentiateAst(ast, 'y'));

  const originalValue = evaluateAst(ast, { x, y });
  const actualNewValue = evaluateAst(ast, { x: x + dx, y: y + dy });
  const fxVal = evaluateAst(fxAst, { x, y });
  const fyVal = evaluateAst(fyAst, { x, y });

  const fxDx = fxVal * dx;
  const fyDy = fyVal * dy;
  const totalDifferentialDz = fxDx + fyDy;
  const approxNewValue = originalValue + totalDifferentialDz;
  const exactDeltaZ = actualNewValue - originalValue;
  const absError = Math.abs(approxNewValue - actualNewValue);
  const relError = Math.abs(actualNewValue) > 1e-12 ? absError / Math.abs(actualNewValue) : null;
  const pctError = relError !== null ? relError * 100 : null;

  const symbolicFx = formatAst(fxAst);
  const symbolicFy = formatAst(fyAst);

  return {
    expr,
    x,
    y,
    dx,
    dy,
    symbolicFx,
    symbolicFy,
    fxVal,
    fyVal,
    originalValue,
    fxDx,
    fyDy,
    totalDifferentialDz,
    approxNewValue,
    actualNewValue,
    exactDeltaZ,
    absError,
    relError,
    pctError,
    steps: [
      {
        title: '1. Evaluate the original function value f(x, y)',
        detail: `Substitute (${x}, ${y}) into z = ${expr}.`,
        formula: `f(${x}, ${y}) = ${formatNumber(originalValue, 4)}`,
      },
      {
        title: '2. Compute partial derivatives fx and fy',
        detail: 'Differentiate symbolically and evaluate each sensitivity coefficient at the initial point.',
        formula: `fx = ${symbolicFx} = ${formatNumber(fxVal, 4)}  |  fy = ${symbolicFy} = ${formatNumber(fyVal, 4)}`,
      },
      {
        title: '3. Compute the total differential dz = fx·dx + fy·dy',
        detail: `Multiply sensitivities by increments dx = ${dx} and dy = ${dy} for linear approximation Δz ≈ dz.`,
        formula: `dz = (${formatNumber(fxVal, 4)})(${dx}) + (${formatNumber(fyVal, 4)})(${dy}) = ${formatNumber(fxDx, 4)} + (${formatNumber(fyDy, 4)}) = ${formatNumber(totalDifferentialDz, 4)}`,
      },
      {
        title: '4. Compare approximate new value and actual new value',
        detail: `Compare tangent-plane prediction f(x, y) + dz against exact f(${formatNumber(x + dx, 4)}, ${formatNumber(y + dy, 4)}).`,
        formula: `Approx: ${formatNumber(approxNewValue, 4)}  |  Actual: ${formatNumber(actualNewValue, 4)}  |  Exact Δz = ${formatNumber(exactDeltaZ, 4)}`,
      },
      {
        title: '5. Calculate absolute, relative, and percentage errors',
        detail: 'Divide |Approx − Actual| by |Actual| for relative error, then multiply by 100% for percentage error.',
        formula:
          relError !== null && pctError !== null
            ? `Abs Error = ${formatNumber(absError, 5)}  |  Rel Error = ${formatNumber(relError, 6)}  |  % Error = ${formatNumber(pctError, 4)}%`
            : `Abs Error = ${formatNumber(absError, 5)}  |  Rel Error = Undefined (actual = 0)`,
      },
    ],
  };
}

export type ExtremumType = 'Local Minimum' | 'Local Maximum' | 'Saddle Point' | 'Inconclusive';

export interface StationaryPoint {
  x: number;
  y: number;
  z: number;
  fxx: number;
  fyy: number;
  fxy: number;
  discriminant: number;
  gradNorm: number;
  classification: ExtremumType;
}

export interface ExtremaAnalysisResult {
  expr: string;
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  resolution: number;
  symbolic: {
    fx: string;
    fy: string;
    fxx: string;
    fyy: string;
    fxy: string;
    discriminant: string;
  };
  stationaryPoints: StationaryPoint[];
}

export function analyzeMaximaMinima(
  expr: string,
  xMin: number,
  xMax: number,
  yMin: number,
  yMax: number,
  resolution = 32
): ExtremaAnalysisResult {
  const ast = parseExpression(expr);
  const fxAst = simplifyAst(differentiateAst(ast, 'x'));
  const fyAst = simplifyAst(differentiateAst(ast, 'y'));
  const fxxAst = simplifyAst(differentiateAst(fxAst, 'x'));
  const fyyAst = simplifyAst(differentiateAst(fyAst, 'y'));
  const fxyAst = simplifyAst(differentiateAst(fxAst, 'y'));
  const discAst = simplifyAst({
    type: 'bin',
    op: '-',
    left: { type: 'bin', op: '*', left: fxxAst, right: fyyAst },
    right: { type: 'bin', op: '^', left: fxyAst, right: { type: 'num', value: 2 } },
  });

  const { evalAt } = compileExpression(expr);
  const evalFx = (x: number, y: number) => evaluateAst(fxAst, { x, y });
  const evalFy = (x: number, y: number) => evaluateAst(fyAst, { x, y });
  const evalFxx = (x: number, y: number) => evaluateAst(fxxAst, { x, y });
  const evalFyy = (x: number, y: number) => evaluateAst(fyyAst, { x, y });
  const evalFxy = (x: number, y: number) => evaluateAst(fxyAst, { x, y });

  const candidates: Array<{ x: number; y: number }> = [];
  const seeds = 9;
  for (let i = 0; i < seeds; i += 1) {
    for (let j = 0; j < seeds; j += 1) {
      const sx = xMin + ((xMax - xMin) * i) / (seeds - 1);
      const sy = yMin + ((yMax - yMin) * j) / (seeds - 1);
      // 2D Newton-Raphson for fx = 0, fy = 0
      let cx = sx;
      let cy = sy;
      for (let iter = 0; iter < 24; iter += 1) {
        const g1 = evalFx(cx, cy);
        const g2 = evalFy(cx, cy);
        if (!Number.isFinite(g1) || !Number.isFinite(g2)) break;
        if (Math.hypot(g1, g2) < 1e-9) break;
        const h11 = evalFxx(cx, cy);
        const h12 = evalFxy(cx, cy);
        const h22 = evalFyy(cx, cy);
        const det = h11 * h22 - h12 * h12;
        if (!Number.isFinite(det) || Math.abs(det) < 1e-10) break;
        const dx = (h22 * g1 - h12 * g2) / det;
        const dy = (-h12 * g1 + h11 * g2) / det;
        cx -= Math.max(-1, Math.min(1, dx));
        cy -= Math.max(-1, Math.min(1, dy));
        if (cx < xMin - 0.5 || cx > xMax + 0.5 || cy < yMin - 0.5 || cy > yMax + 0.5) break;
      }
      if (cx >= xMin - 1e-4 && cx <= xMax + 1e-4 && cy >= yMin - 1e-4 && cy <= yMax + 1e-4) {
        const g1 = evalFx(cx, cy);
        const g2 = evalFy(cx, cy);
        if (Number.isFinite(g1) && Number.isFinite(g2) && Math.hypot(g1, g2) < 1e-4) {
          const rx = Math.abs(cx) < 1e-6 ? 0 : cx;
          const ry = Math.abs(cy) < 1e-6 ? 0 : cy;
          if (!candidates.some((p) => Math.hypot(p.x - rx, p.y - ry) < 1e-2)) {
            candidates.push({ x: rx, y: ry });
          }
        }
      }
    }
  }

  const stationaryPoints: StationaryPoint[] = candidates
    .map((pt) => {
      const z = evalAt(pt.x, pt.y);
      const fxx = evalFxx(pt.x, pt.y);
      const fyy = evalFyy(pt.x, pt.y);
      const fxy = evalFxy(pt.x, pt.y);
      const d = fxx * fyy - fxy * fxy;
      const gradNorm = Math.hypot(evalFx(pt.x, pt.y), evalFy(pt.x, pt.y));
      let classification: ExtremumType = 'Inconclusive';
      if (Math.abs(d) > 1e-6) {
        if (d < 0) classification = 'Saddle Point';
        else if (fxx > 0) classification = 'Local Minimum';
        else if (fxx < 0) classification = 'Local Maximum';
      }
      return {
        x: Number(pt.x.toFixed(4)),
        y: Number(pt.y.toFixed(4)),
        z: Number(z.toFixed(4)),
        fxx: Number(fxx.toFixed(4)),
        fyy: Number(fyy.toFixed(4)),
        fxy: Number(fxy.toFixed(4)),
        discriminant: Number(d.toFixed(4)),
        gradNorm,
        classification,
      };
    })
    .filter((pt) => Number.isFinite(pt.z))
    .sort((a, b) => a.x - b.x || a.y - b.y);

  return {
    expr,
    xMin,
    xMax,
    yMin,
    yMax,
    resolution,
    symbolic: {
      fx: formatAst(fxAst),
      fy: formatAst(fyAst),
      fxx: formatAst(fxxAst),
      fyy: formatAst(fyyAst),
      fxy: formatAst(fxyAst),
      discriminant: formatAst(discAst),
    },
    stationaryPoints,
  };
}

export type LagrangePresetId = 'perimeter-area' | 'cylinder-volume' | 'cobb-douglas';

export interface LagrangeSolution {
  presetId: LagrangePresetId;
  title: string;
  objectiveLabel: string;
  constraintLabel: string;
  xLabel: string;
  yLabel: string;
  unit: string;
  c: number;
  xStar: number;
  yStar: number;
  lambdaStar: number;
  fStar: number;
  gradF: [number, number];
  gradG: [number, number];
  evalObjective: (x: number, y: number) => number;
  constraintYAtX: (x: number) => number | null;
  domainMax: number;
  steps: Array<{ title: string; formula: string }>;
}

export function solveLagrangePreset(presetId: LagrangePresetId, cInput: number): LagrangeSolution {
  const c = Math.max(1, cInput);
  if (presetId === 'perimeter-area') {
    const xStar = c / 4;
    const yStar = c / 4;
    const lambdaStar = c / 8;
    const fStar = xStar * yStar;
    return {
      presetId,
      title: 'Maximum Area with Fixed Perimeter',
      objectiveLabel: 'f(x, y) = x · y',
      constraintLabel: 'g(x, y) = 2x + 2y = c',
      xLabel: 'Optimal Width x*',
      yLabel: 'Optimal Height y*',
      unit: 'm',
      c,
      xStar,
      yStar,
      lambdaStar,
      fStar,
      gradF: [yStar, xStar],
      gradG: [2, 2],
      evalObjective: (x, y) => x * y,
      constraintYAtX: (x) => {
        const y = (c - 2 * x) / 2;
        return y >= 0 ? y : null;
      },
      domainMax: Math.max(6, c * 0.6),
      steps: [
        { title: '1. Form the Lagrangian', formula: `ℒ(x, y, λ) = xy − λ(2x + 2y − ${c})` },
        { title: '2. Equate gradients ∇f = λ∇g', formula: `y = 2λ,  x = 2λ  ⇒  x = y` },
        { title: '3. Substitute into constraint', formula: `2x + 2x = ${c}  ⇒  x* = ${xStar.toFixed(3)}, y* = ${yStar.toFixed(3)}` },
        { title: '4. Compute multiplier & optimum', formula: `λ* = ${lambdaStar.toFixed(4)}  |  f* = ${fStar.toFixed(3)}` },
      ],
    };
  }

  if (presetId === 'cylinder-volume') {
    // Minimize surface area 2πx^2 + 2πxy subject to πx^2 y = c (x = radius r, y = height h)
    const xStar = Math.cbrt(c / (2 * Math.PI));
    const yStar = 2 * xStar;
    const fStar = 2 * Math.PI * xStar * xStar + 2 * Math.PI * xStar * yStar;
    const lambdaStar = 2 / xStar;
    return {
      presetId,
      title: 'Minimum Surface Material with Fixed Volume',
      objectiveLabel: 'f(r, h) = 2πr² + 2πrh',
      constraintLabel: 'g(r, h) = πr²h = c',
      xLabel: 'Optimal Radius r*',
      yLabel: 'Optimal Height h*',
      unit: 'cm³',
      c,
      xStar,
      yStar,
      lambdaStar,
      fStar,
      gradF: [4 * Math.PI * xStar + 2 * Math.PI * yStar, 2 * Math.PI * xStar],
      gradG: [2 * Math.PI * xStar * yStar, Math.PI * xStar * xStar],
      evalObjective: (r, h) => 2 * Math.PI * r * r + 2 * Math.PI * r * h,
      constraintYAtX: (r) => (r > 0.25 ? c / (Math.PI * r * r) : null),
      domainMax: Math.max(8, yStar * 1.9),
      steps: [
        { title: '1. Form the Lagrangian', formula: `ℒ(r, h, λ) = 2πr² + 2πrh − λ(πr²h − ${c})` },
        { title: '2. Equate gradients ∇f = λ∇g', formula: `4πr + 2πh = 2πλrh,  2πr = πλr²  ⇒  λ = 2/r` },
        { title: '3. Solve optimal aspect ratio', formula: `4r + 2h = 4h  ⇒  h* = 2r*  ⇒  r* = ${xStar.toFixed(3)}, h* = ${yStar.toFixed(3)}` },
        { title: '4. Compute multiplier & minimum area', formula: `λ* = ${lambdaStar.toFixed(4)}  |  f* = ${fStar.toFixed(3)}` },
      ],
    };
  }

  // Cobb-Douglas: Maximize f(x, y) = x^0.6 * y^0.4 subject to 2x + 3y = c
  const xStar = (0.6 * c) / 2;
  const yStar = (0.4 * c) / 3;
  const fStar = Math.pow(xStar, 0.6) * Math.pow(yStar, 0.4);
  const lambdaStar = (0.6 * Math.pow(yStar / xStar, 0.4)) / 2;
  return {
    presetId,
    title: 'Maximum Cobb-Douglas Utility with Budget',
    objectiveLabel: 'f(x, y) = x⁰·⁶ · y⁰·⁴',
    constraintLabel: 'g(x, y) = 2x + 3y = c',
    xLabel: 'Optimal Capital x*',
    yLabel: 'Optimal Labor y*',
    unit: 'units',
    c,
    xStar,
    yStar,
    lambdaStar,
    fStar,
    gradF: [0.6 * Math.pow(yStar / xStar, 0.4), 0.4 * Math.pow(xStar / yStar, 0.6)],
    gradG: [2, 3],
    evalObjective: (x, y) => (x > 0 && y > 0 ? Math.pow(x, 0.6) * Math.pow(y, 0.4) : 0),
    constraintYAtX: (x) => {
      const y = (c - 2 * x) / 3;
      return y >= 0 ? y : null;
    },
    domainMax: Math.max(8, (c / 2) * 1.25),
    steps: [
      { title: '1. Form the Lagrangian', formula: `ℒ(x, y, λ) = x⁰·⁶y⁰·⁴ − λ(2x + 3y − ${c})` },
      { title: '2. Marginal rate of substitution', formula: `(0.6y) / (0.4x) = 2 / 3  ⇒  9y = 4x` },
      { title: '3. Substitute into budget line', formula: `2x + 3(4x/9) = ${c}  ⇒  x* = ${xStar.toFixed(3)}, y* = ${yStar.toFixed(3)}` },
      { title: '4. Compute shadow price & utility', formula: `λ* = ${lambdaStar.toFixed(4)}  |  f* = ${fStar.toFixed(3)}` },
    ],
  };
}
