import {
  differentiateAst,
  evaluateAst,
  formatAst,
  parseExpression,
  simplifyAst,
  type ExprNode,
} from './expression';

export interface LagrangeCandidate {
  x: number;
  y: number;
  lambda: number;
  fValue: number;
  gValue: number;
  gradF: [number, number];
  gradG: [number, number];
  gradGNorm: number;
  tangentCurvature: number;
  borderedHessianDet: number;
  classification:
    | 'Local Minimum'
    | 'Local Maximum'
    | 'Inconclusive'
    | 'Singular Constraint (∇g = 0)';
  isGlobalMinCandidate: boolean;
  isGlobalMaxCandidate: boolean;
}

export interface LagrangeBoundaryPoint {
  x: number;
  y: number;
  fValue: number;
  label: string;
}

export interface LagrangeSolverInput {
  fExpr: string;
  gExpr: string;
  c: number;
  nonNegativeOnly: boolean;
  domainMin?: number;
  domainMax?: number;
}

export interface LagrangeSolverResult {
  fExpr: string;
  gExpr: string;
  c: number;
  nonNegativeOnly: boolean;
  domainMin: number;
  domainMax: number;
  symbolic: {
    lagrangian: string;
    fx: string;
    fy: string;
    gx: string;
    gy: string;
    eq1: string;
    eq2: string;
    eq3: string;
  };
  constraintGradientIdenticallyZero: boolean;
  candidates: LagrangeCandidate[];
  boundaryPoints: LagrangeBoundaryPoint[];
  constraintSegments: Array<Array<{ x: number; y: number }>>;
  domainAssessment: {
    boundedness: 'Compact / Bounded' | 'Unbounded';
    globalMaxNote: string;
    globalMinNote: string;
    warnings: string[];
  };
  steps: Array<{ title: string; detail: string; formula: string }>;
}

function solveLinear3x3(A: number[][], b: number[]): number[] | null {
  const M = [
    [A[0][0], A[0][1], A[0][2], b[0]],
    [A[1][0], A[1][1], A[1][2], b[1]],
    [A[2][0], A[2][1], A[2][2], b[2]],
  ];

  for (let col = 0; col < 3; col += 1) {
    let pivotRow = col;
    for (let r = col + 1; r < 3; r += 1) {
      if (Math.abs(M[r][col]) > Math.abs(M[pivotRow][col])) {
        pivotRow = r;
      }
    }
    if (Math.abs(M[pivotRow][col]) < 1e-11) {
      return null;
    }
    if (pivotRow !== col) {
      const tmp = M[col];
      M[col] = M[pivotRow];
      M[pivotRow] = tmp;
    }
    const div = M[col][col];
    for (let r = col + 1; r < 3; r += 1) {
      const factor = M[r][col] / div;
      for (let k = col; k < 4; k += 1) {
        M[r][k] -= factor * M[col][k];
      }
    }
  }

  const x = [0, 0, 0];
  for (let r = 2; r >= 0; r -= 1) {
    let sum = M[r][3];
    for (let k = r + 1; k < 3; k += 1) {
      sum -= M[r][k] * x[k];
    }
    x[r] = sum / M[r][r];
  }
  return x.every(Number.isFinite) ? x : null;
}

function extractContourSegments(
  evalG: (x: number, y: number) => number,
  target: number,
  minV: number,
  maxV: number,
  gridN = 72
): Array<Array<{ x: number; y: number }>> {
  const step = (maxV - minV) / gridN;
  const vals: number[][] = [];
  for (let i = 0; i <= gridN; i += 1) {
    const x = minV + i * step;
    const row: number[] = [];
    for (let j = 0; j <= gridN; j += 1) {
      const y = minV + j * step;
      const v = evalG(x, y) - target;
      row.push(Number.isFinite(v) ? v : NaN);
    }
    vals.push(row);
  }

  const segments: Array<Array<{ x: number; y: number }>> = [];
  const interp = (a: number, b: number, va: number, vb: number) => {
    const denom = va - vb;
    if (Math.abs(denom) < 1e-12) return (a + b) / 2;
    return a + (va / denom) * (b - a);
  };

  for (let i = 0; i < gridN; i += 1) {
    const x0 = minV + i * step;
    const x1 = minV + (i + 1) * step;
    for (let j = 0; j < gridN; j += 1) {
      const y0 = minV + j * step;
      const y1 = minV + (j + 1) * step;
      const v00 = vals[i][j];
      const v10 = vals[i + 1][j];
      const v11 = vals[i + 1][j + 1];
      const v01 = vals[i][j + 1];
      if (![v00, v10, v11, v01].every(Number.isFinite)) continue;
      // Avoid bogus segments across steep poles (e.g. 1/x)
      if (Math.max(Math.abs(v00), Math.abs(v10), Math.abs(v11), Math.abs(v01)) > 200) continue;

      const pts: Array<{ x: number; y: number }> = [];
      if ((v00 >= 0) !== (v10 >= 0)) pts.push({ x: interp(x0, x1, v00, v10), y: y0 });
      if ((v10 >= 0) !== (v11 >= 0)) pts.push({ x: x1, y: interp(y0, y1, v10, v11) });
      if ((v11 >= 0) !== (v01 >= 0)) pts.push({ x: interp(x1, x0, v11, v01), y: y1 });
      if ((v01 >= 0) !== (v00 >= 0)) pts.push({ x: x0, y: interp(y1, y0, v01, v00) });

      if (pts.length >= 2) {
        segments.push([pts[0], pts[1]]);
      }
      if (pts.length === 4) {
        segments.push([pts[2], pts[3]]);
      }
    }
  }
  return segments;
}

export function solveLagrangeGeneral(input: LagrangeSolverInput): LagrangeSolverResult {
  const { fExpr, gExpr, c, nonNegativeOnly } = input;
  if (!Number.isFinite(c)) {
    throw new Error('Constraint constant c must be a valid finite number.');
  }

  const fAst = parseExpression(fExpr);
  const gAst = parseExpression(gExpr);

  const fxAst = simplifyAst(differentiateAst(fAst, 'x'));
  const fyAst = simplifyAst(differentiateAst(fAst, 'y'));
  const fxxAst = simplifyAst(differentiateAst(fxAst, 'x'));
  const fyyAst = simplifyAst(differentiateAst(fyAst, 'y'));
  const fxyAst = simplifyAst(differentiateAst(fxAst, 'y'));

  const gxAst = simplifyAst(differentiateAst(gAst, 'x'));
  const gyAst = simplifyAst(differentiateAst(gAst, 'y'));
  const gxxAst = simplifyAst(differentiateAst(gxAst, 'x'));
  const gyyAst = simplifyAst(differentiateAst(gyAst, 'y'));
  const gxyAst = simplifyAst(differentiateAst(gxAst, 'y'));

  const fxSym = formatAst(fxAst);
  const fySym = formatAst(fyAst);
  const gxSym = formatAst(gxAst);
  const gySym = formatAst(gyAst);

  const evalSafe = (node: ExprNode, x: number, y: number) => evaluateAst(node, { x, y });
  const evalF = (x: number, y: number) => evalSafe(fAst, x, y);
  const evalG = (x: number, y: number) => evalSafe(gAst, x, y);
  const evalFx = (x: number, y: number) => evalSafe(fxAst, x, y);
  const evalFy = (x: number, y: number) => evalSafe(fyAst, x, y);
  const evalGx = (x: number, y: number) => evalSafe(gxAst, x, y);
  const evalGy = (x: number, y: number) => evalSafe(gyAst, x, y);

  const constraintGradientIdenticallyZero = gxSym === '0' && gySym === '0';

  const converged: Array<{ x: number; y: number; lambda: number; singularConstraint: boolean }> = [];

  if (!constraintGradientIdenticallyZero) {
    // Generate multi-start seeds covering positive, negative, and origin-proximate regions
    const coords = nonNegativeOnly
      ? [0.1, 0.5, 1, 2, 3.5, 5, 7.5, 10, 14]
      : [-8, -5, -3, -2, -1, -0.35, 0.35, 1, 2, 3, 5, 8];

    const seeds: Array<{ x: number; y: number }> = [];
    for (const sx of coords) {
      for (const sy of coords) {
        seeds.push({ x: sx, y: sy });
      }
    }

    // Add contour segment midpoints from marching squares as high-precision feasible seeds
    const roughSegments = extractContourSegments(evalG, c, nonNegativeOnly ? 0 : -12, 14, 36);
    for (let i = 0; i < roughSegments.length; i += Math.max(1, Math.floor(roughSegments.length / 24))) {
      const seg = roughSegments[i];
      const mx = (seg[0].x + seg[1].x) / 2;
      const my = (seg[0].y + seg[1].y) / 2;
      if (!nonNegativeOnly || (mx >= 0 && my >= 0)) {
        seeds.push({ x: mx, y: my });
      }
    }

    for (const seed of seeds) {
      let x = seed.x;
      let y = seed.y;
      const gx0 = evalGx(x, y);
      const gy0 = evalGy(x, y);
      const gNormSq0 = gx0 * gx0 + gy0 * gy0;
      let lambda =
        Number.isFinite(gNormSq0) && gNormSq0 > 1e-8
          ? (evalFx(x, y) * gx0 + evalFy(x, y) * gy0) / gNormSq0
          : 1;

      for (let iter = 0; iter < 35; iter += 1) {
        const fx = evalFx(x, y);
        const fy = evalFy(x, y);
        const gx = evalGx(x, y);
        const gy = evalGy(x, y);
        const gVal = evalG(x, y);

        if (![fx, fy, gx, gy, gVal].every(Number.isFinite)) break;

        const r1 = fx - lambda * gx;
        const r2 = fy - lambda * gy;
        const r3 = gVal - c;
        const err = Math.hypot(r1, r2, r3);
        if (err < 1e-9) break;

        const lxx = evalSafe(fxxAst, x, y) - lambda * evalSafe(gxxAst, x, y);
        const lyy = evalSafe(fyyAst, x, y) - lambda * evalSafe(gyyAst, x, y);
        const lxy = evalSafe(fxyAst, x, y) - lambda * evalSafe(gxyAst, x, y);

        if (![lxx, lyy, lxy].every(Number.isFinite)) break;

        const J = [
          [lxx, lxy, -gx],
          [lxy, lyy, -gy],
          [gx, gy, 0],
        ];
        const step = solveLinear3x3(J, [-r1, -r2, -r3]);
        if (!step) break;

        const maxStep = Math.max(Math.abs(step[0]), Math.abs(step[1]), Math.abs(step[2]));
        const damp = maxStep > 2 ? 2 / maxStep : 1;
        x += step[0] * damp;
        y += step[1] * damp;
        lambda += step[2] * damp;

        if (Math.abs(x) > 100 || Math.abs(y) > 100 || Math.abs(lambda) > 1e4) break;
      }

      const fxF = evalFx(x, y);
      const fyF = evalFy(x, y);
      const gxF = evalGx(x, y);
      const gyF = evalGy(x, y);
      const gF = evalG(x, y);
      const fF = evalF(x, y);

      if (![fxF, fyF, gxF, gyF, gF, fF].every(Number.isFinite)) continue;

      const residual = Math.hypot(fxF - lambda * gxF, fyF - lambda * gyF, gF - c);
      const gNorm = Math.hypot(gxF, gyF);

      if (residual < 1e-5) {
        if (nonNegativeOnly && (x < -1e-5 || y < -1e-5)) continue;
        const cx = Math.abs(x) < 1e-6 ? 0 : x;
        const cy = Math.abs(y) < 1e-6 ? 0 : y;
        const cl = Math.abs(lambda) < 1e-6 ? 0 : lambda;
        if (!converged.some((p) => Math.hypot(p.x - cx, p.y - cy) < 1e-3)) {
          converged.push({
            x: cx,
            y: cy,
            lambda: cl,
            singularConstraint: gNorm < 1e-6,
          });
        }
      }
    }
  }

  // Also scan rough contour segments for singular points where g = c and grad(g) ≈ 0
  if (!constraintGradientIdenticallyZero) {
    const scanSegs = extractContourSegments(evalG, c, nonNegativeOnly ? 0 : -8, 8, 28);
    for (const seg of scanSegs) {
      const mx = (seg[0].x + seg[1].x) / 2;
      const my = (seg[0].y + seg[1].y) / 2;
      const gx = evalGx(mx, my);
      const gy = evalGy(mx, my);
      if (Math.hypot(gx, gy) < 1e-3) {
        // Refine minimum of ||grad g||^2 + (g - c)^2? Check exact origin/grid if g=c
        const rx = Math.round(mx * 1000) / 1000;
        const ry = Math.round(my * 1000) / 1000;
        if (Math.abs(evalG(rx, ry) - c) < 1e-4 && Math.hypot(evalGx(rx, ry), evalGy(rx, ry)) < 1e-5) {
          if (!converged.some((p) => Math.hypot(p.x - rx, p.y - ry) < 1e-2)) {
            converged.push({ x: rx, y: ry, lambda: Number.NaN, singularConstraint: true });
          }
        }
      }
    }
  }

  // Check boundary points when nonNegativeOnly (x >= 0, y >= 0)
  const boundaryPoints: LagrangeBoundaryPoint[] = [];
  if (nonNegativeOnly) {
    const addBoundary1D = (axis: 'x0' | 'y0') => {
      // Find roots of g(0, t) = c or g(t, 0) = c for t in [0, 30]
      const fn = (t: number) => (axis === 'x0' ? evalG(0, t) - c : evalG(t, 0) - c);
      let prevT = 0;
      let prevV = fn(0);
      for (let i = 1; i <= 120; i += 1) {
        const t = (30 * i) / 120;
        const v = fn(t);
        if (Number.isFinite(prevV) && Math.abs(prevV) < 1e-6 && i === 1) {
          const bx = axis === 'x0' ? 0 : prevT;
          const by = axis === 'x0' ? prevT : 0;
          const fv = evalF(bx, by);
          if (Number.isFinite(fv)) {
            boundaryPoints.push({
              x: Number(bx.toFixed(4)),
              y: Number(by.toFixed(4)),
              fValue: Number(fv.toFixed(4)),
              label: `Boundary (${bx.toFixed(2)}, ${by.toFixed(2)})`,
            });
          }
        } else if (Number.isFinite(prevV) && Number.isFinite(v) && prevV * v <= 0) {
          let lo = prevT;
          let hi = t;
          let flo = prevV;
          for (let b = 0; b < 32; b += 1) {
            const mid = (lo + hi) / 2;
            const fmid = fn(mid);
            if (!Number.isFinite(fmid)) break;
            if (flo * fmid <= 0) hi = mid;
            else {
              lo = mid;
              flo = fmid;
            }
          }
          const root = (lo + hi) / 2;
          const bx = axis === 'x0' ? 0 : root;
          const by = axis === 'x0' ? root : 0;
          if (Math.abs(fn(root)) < 1e-4) {
            const fv = evalF(bx, by);
            if (
              Number.isFinite(fv) &&
              !boundaryPoints.some((bp) => Math.hypot(bp.x - bx, bp.y - by) < 1e-2)
            ) {
              boundaryPoints.push({
                x: Number(bx.toFixed(4)),
                y: Number(by.toFixed(4)),
                fValue: Number(fv.toFixed(4)),
                label: axis === 'x0' ? 'x = 0 boundary' : 'y = 0 boundary',
              });
            }
          }
        }
        prevT = t;
        prevV = v;
      }
    };
    addBoundary1D('x0');
    addBoundary1D('y0');
  }

  // Classify each candidate using Bordered Hessian / tangent second derivative
  const rawCandidates: LagrangeCandidate[] = converged
    .map((pt) => {
      const fVal = evalF(pt.x, pt.y);
      const gVal = evalG(pt.x, pt.y);
      const fx = evalFx(pt.x, pt.y);
      const fy = evalFy(pt.x, pt.y);
      const gx = evalGx(pt.x, pt.y);
      const gy = evalGy(pt.x, pt.y);
      const gNorm = Math.hypot(gx, gy);

      if (pt.singularConstraint || gNorm < 1e-6) {
        return {
          x: Number(pt.x.toFixed(4)),
          y: Number(pt.y.toFixed(4)),
          lambda: pt.lambda,
          fValue: Number(fVal.toFixed(4)),
          gValue: Number(gVal.toFixed(4)),
          gradF: [fx, fy] as [number, number],
          gradG: [gx, gy] as [number, number],
          gradGNorm: gNorm,
          tangentCurvature: Number.NaN,
          borderedHessianDet: 0,
          classification: 'Singular Constraint (∇g = 0)' as const,
          isGlobalMinCandidate: false,
          isGlobalMaxCandidate: false,
        };
      }

      const lxx = evalSafe(fxxAst, pt.x, pt.y) - pt.lambda * evalSafe(gxxAst, pt.x, pt.y);
      const lyy = evalSafe(fyyAst, pt.x, pt.y) - pt.lambda * evalSafe(gyyAst, pt.x, pt.y);
      const lxy = evalSafe(fxyAst, pt.x, pt.y) - pt.lambda * evalSafe(gxyAst, pt.x, pt.y);

      const gNormSq = gx * gx + gy * gy;
      const tangentCurvature = (gy * gy * lxx - 2 * gx * gy * lxy + gx * gx * lyy) / gNormSq;
      const borderedHessianDet = -gNormSq * tangentCurvature;

      let classification: LagrangeCandidate['classification'] = 'Inconclusive';
      if (tangentCurvature > 1e-5) classification = 'Local Minimum';
      else if (tangentCurvature < -1e-5) classification = 'Local Maximum';

      return {
        x: Number(pt.x.toFixed(4)),
        y: Number(pt.y.toFixed(4)),
        lambda: Number(pt.lambda.toFixed(4)),
        fValue: Number(fVal.toFixed(4)),
        gValue: Number(gVal.toFixed(4)),
        gradF: [fx, fy] as [number, number],
        gradG: [gx, gy] as [number, number],
        gradGNorm: gNorm,
        tangentCurvature,
        borderedHessianDet,
        classification,
        isGlobalMinCandidate: false,
        isGlobalMaxCandidate: false,
      };
    })
    .sort((a, b) => a.x - b.x || a.y - b.y);

  // Check boundedness by probing constraint far-field contour segments at radius 20..30
  const farCheckSegments = extractContourSegments(evalG, c, nonNegativeOnly ? 0 : -24, 24, 48);
  const hasFarPoints = farCheckSegments.some((seg) =>
    seg.some((p) => {
      if (nonNegativeOnly && (p.x < 0 || p.y < 0)) return false;
      return Math.hypot(p.x, p.y) > 15;
    })
  );

  // Evaluate f on far points along constraint if unbounded
  let farMin = Infinity;
  let farMax = -Infinity;
  for (const seg of farCheckSegments) {
    for (const p of seg) {
      if (nonNegativeOnly && (p.x < -1e-4 || p.y < -1e-4)) continue;
      if (Math.hypot(p.x, p.y) > 12) {
        const fv = evalF(p.x, p.y);
        if (Number.isFinite(fv)) {
          if (fv < farMin) farMin = fv;
          if (fv > farMax) farMax = fv;
        }
      }
    }
  }

  const allValues = [
    ...rawCandidates.map((cand) => cand.fValue),
    ...boundaryPoints.map((bp) => bp.fValue),
  ].filter(Number.isFinite);
  const bestCandidateMin =
    rawCandidates.length > 0 ? Math.min(...rawCandidates.map((cand) => cand.fValue)) : Infinity;
  const bestCandidateMax =
    rawCandidates.length > 0 ? Math.max(...rawCandidates.map((cand) => cand.fValue)) : -Infinity;
  const overallMin = allValues.length > 0 ? Math.min(...allValues) : Infinity;
  const overallMax = allValues.length > 0 ? Math.max(...allValues) : -Infinity;

  const unboundedAbove = hasFarPoints && farMax > overallMax + 1e-2;
  const unboundedBelow = hasFarPoints && farMin < overallMin - 1e-2;

  for (const cand of rawCandidates) {
    if (!unboundedBelow && Math.abs(cand.fValue - overallMin) < 1e-3) {
      cand.isGlobalMinCandidate = true;
    }
    if (!unboundedAbove && Math.abs(cand.fValue - overallMax) < 1e-3) {
      cand.isGlobalMaxCandidate = true;
    }
  }

  const warnings: string[] = [];
  if (constraintGradientIdenticallyZero) {
    warnings.push(
      'Constraint gradient ∇g(x, y) ≡ (0, 0) everywhere — the constraint is constant and Lagrange multipliers cannot be applied.'
    );
  }
  if (rawCandidates.some((cand) => cand.classification === 'Singular Constraint (∇g = 0)')) {
    warnings.push(
      'At least one point on g(x, y) = c has a vanishing constraint gradient ∇g = (0, 0). The Lagrange condition ∇f = λ∇g is not guaranteed there; inspect the point directly.'
    );
  }
  if (hasFarPoints) {
    warnings.push(
      'The feasible constraint curve extends beyond |x|, |y| > 15 (unbounded feasible set). Stationary points are local candidates and may not yield both a global maximum and global minimum.'
    );
  }
  if (nonNegativeOnly && boundaryPoints.length > 0) {
    warnings.push(
      `Domain restriction x ≥ 0, y ≥ 0 introduces ${boundaryPoints.length} boundary endpoint(s) that must be compared alongside interior stationary points.`
    );
  }

  const boundedness = hasFarPoints ? 'Unbounded' : 'Compact / Bounded';
  const globalMaxNote =
    rawCandidates.length === 0 && boundaryPoints.length === 0
      ? 'No feasible stationary candidates found inside search domain.'
      : unboundedAbove
        ? `No Global Maximum (f grows unboundedly along the constraint curve, reaching ≥ ${farMax.toFixed(2)} in far-field samples).`
        : Number.isFinite(overallMax)
          ? `Global Maximum = ${overallMax.toFixed(4)} (achieved within feasible domain${bestCandidateMax < overallMax ? ' at boundary' : ''}).`
          : 'Unable to confirm global maximum.';

  const globalMinNote =
    rawCandidates.length === 0 && boundaryPoints.length === 0
      ? 'No feasible stationary candidates found inside search domain.'
      : unboundedBelow
        ? `No Global Minimum (f decreases unboundedly along the constraint curve, reaching ≤ ${farMin.toFixed(2)} in far-field samples).`
        : Number.isFinite(overallMin)
          ? `Global Minimum = ${overallMin.toFixed(4)} (achieved within feasible domain${bestCandidateMin > overallMin ? ' at boundary' : ''}).`
          : 'Unable to confirm global minimum.';

  // Compute plot range enclosing all candidates & boundary points comfortably
  const xs = [...rawCandidates.map((p) => p.x), ...boundaryPoints.map((p) => p.x)];
  const ys = [...rawCandidates.map((p) => p.y), ...boundaryPoints.map((p) => p.y)];
  const maxAbs = Math.max(
    5,
    ...xs.map((v) => Math.abs(v) * 1.6 + 1.5),
    ...ys.map((v) => Math.abs(v) * 1.6 + 1.5)
  );
  const domainMax = Math.min(18, Math.ceil(maxAbs));
  const domainMin = nonNegativeOnly ? 0 : -domainMax;
  const constraintSegments = extractContourSegments(evalG, c, domainMin, domainMax, 68);

  const steps: LagrangeSolverResult['steps'] = [
    {
      title: '1. Construct the Lagrangian function ℒ(x, y, λ)',
      detail: `Combine objective f(x, y) = ${fExpr} and constraint g(x, y) − ${c} = 0.`,
      formula: `ℒ(x, y, λ) = (${fExpr}) − λ·((${gExpr}) − ${c})`,
    },
    {
      title: '2. Compute symbolic partial derivatives',
      detail: 'Differentiate both f(x, y) and g(x, y) partially with respect to x and y.',
      formula: `fx = ${fxSym},  fy = ${fySym}  |  gx = ${gxSym},  gy = ${gySym}`,
    },
    {
      title: '3. Form the Lagrange stationarity system',
      detail: 'Set ∇ℒ = (0, 0, 0), giving ∇f(x, y) = λ∇g(x, y) alongside the constraint.',
      formula: `${fxSym} = λ·(${gxSym})  |  ${fySym} = λ·(${gySym})  |  ${gExpr} = ${c}`,
    },
    {
      title: '4. Solve for stationary candidates and inspect bordered curvature',
      detail:
        rawCandidates.length > 0
          ? `Found ${rawCandidates.length} feasible candidate point(s) satisfying the stationarity system.`
          : 'No interior stationary points converged inside the feasible domain.',
      formula:
        rawCandidates.length > 0
          ? rawCandidates
              .map(
                (p) =>
                  `(${p.x}, ${p.y}) with λ = ${Number.isFinite(p.lambda) ? p.lambda : 'N/A'}, f = ${p.fValue} [${p.classification}]`
              )
              .join('  ·  ')
          : 'Check constraint feasibility or vanishing ∇g.',
    },
    {
      title: '5. Verify domain boundedness and boundary extrema',
      detail: `${boundedness} feasible set. Compare interior candidates against boundary intercepts (if constrained to x ≥ 0, y ≥ 0) and far-field behavior.`,
      formula: `${globalMaxNote}  |  ${globalMinNote}`,
    },
  ];

  return {
    fExpr,
    gExpr,
    c,
    nonNegativeOnly,
    domainMin,
    domainMax,
    symbolic: {
      lagrangian: `ℒ(x, y, λ) = ${fExpr} − λ(${gExpr} − ${c})`,
      fx: fxSym,
      fy: fySym,
      gx: gxSym,
      gy: gySym,
      eq1: `${fxSym} = λ(${gxSym})`,
      eq2: `${fySym} = λ(${gySym})`,
      eq3: `${gExpr} = ${c}`,
    },
    constraintGradientIdenticallyZero,
    candidates: rawCandidates,
    boundaryPoints,
    constraintSegments,
    domainAssessment: {
      boundedness,
      globalMaxNote,
      globalMinNote,
      warnings,
    },
    steps,
  };
}
