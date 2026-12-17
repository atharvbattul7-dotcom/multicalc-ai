import test from 'node:test';
import assert from 'node:assert/strict';
import { solveLagrangeGeneral } from './lagrange';

test('Lagrange Worked Example 1: Maximize x*y subject to x + y = 10, x >= 0, y >= 0', () => {
  const res = solveLagrangeGeneral({
    fExpr: 'x*y',
    gExpr: 'x + y',
    c: 10,
    nonNegativeOnly: true,
  });

  assert.equal(res.symbolic.fx, 'y');
  assert.equal(res.symbolic.fy, 'x');
  assert.equal(res.symbolic.gx, '1');
  assert.equal(res.symbolic.gy, '1');
  assert.equal(res.candidates.length, 1);

  const pt = res.candidates[0];
  assert.ok(Math.abs(pt.x - 5) < 1e-3);
  assert.ok(Math.abs(pt.y - 5) < 1e-3);
  assert.ok(Math.abs(pt.lambda - 5) < 1e-3);
  assert.ok(Math.abs(pt.fValue - 25) < 1e-3);
  assert.equal(pt.classification, 'Local Maximum');
  assert.equal(pt.isGlobalMaxCandidate, true);

  // Boundary intercepts (0, 10) and (10, 0) should be detected with f = 0
  assert.equal(res.boundaryPoints.length, 2);
  for (const bp of res.boundaryPoints) {
    assert.ok(Math.abs(bp.fValue) < 1e-3);
  }
  assert.equal(res.domainAssessment.boundedness, 'Compact / Bounded');
});

test('Lagrange Worked Example 2: Minimize x^2 + y^2 subject to x + y = 6', () => {
  const res = solveLagrangeGeneral({
    fExpr: 'x^2 + y^2',
    gExpr: 'x + y',
    c: 6,
    nonNegativeOnly: false,
  });

  assert.equal(res.symbolic.fx, '2x');
  assert.equal(res.symbolic.fy, '2y');
  assert.equal(res.candidates.length, 1);

  const pt = res.candidates[0];
  assert.ok(Math.abs(pt.x - 3) < 1e-3);
  assert.ok(Math.abs(pt.y - 3) < 1e-3);
  assert.ok(Math.abs(pt.lambda - 6) < 1e-3);
  assert.ok(Math.abs(pt.fValue - 18) < 1e-3);
  assert.equal(pt.classification, 'Local Minimum');
  assert.equal(pt.isGlobalMinCandidate, true);
  assert.equal(pt.isGlobalMaxCandidate, false);
  assert.equal(res.domainAssessment.boundedness, 'Unbounded');
});

test('Lagrange Worked Example 3: Optimize x^2 + y^2 subject to x*y = 4', () => {
  const res = solveLagrangeGeneral({
    fExpr: 'x^2 + y^2',
    gExpr: 'x*y',
    c: 4,
    nonNegativeOnly: false,
  });

  assert.equal(res.candidates.length, 2);
  const pos = res.candidates.find((p) => p.x > 0 && p.y > 0);
  const neg = res.candidates.find((p) => p.x < 0 && p.y < 0);

  assert.ok(pos && Math.abs(pos.x - 2) < 1e-3 && Math.abs(pos.y - 2) < 1e-3);
  assert.ok(pos && Math.abs(pos.fValue - 8) < 1e-3 && Math.abs(pos.lambda - 2) < 1e-3);
  assert.ok(pos && pos.classification === 'Local Minimum' && pos.isGlobalMinCandidate);

  assert.ok(neg && Math.abs(neg.x + 2) < 1e-3 && Math.abs(neg.y + 2) < 1e-3);
  assert.ok(neg && Math.abs(neg.fValue - 8) < 1e-3 && Math.abs(neg.lambda - 2) < 1e-3);
  assert.ok(neg && neg.classification === 'Local Minimum' && neg.isGlobalMinCandidate);

  assert.equal(res.domainAssessment.boundedness, 'Unbounded');
  assert.match(res.domainAssessment.globalMaxNote, /No Global Maximum/);
});

test('Lagrange detects vanishing constraint gradient', () => {
  const constConstraint = solveLagrangeGeneral({
    fExpr: 'x^2 + y^2',
    gExpr: '5',
    c: 5,
    nonNegativeOnly: false,
  });
  assert.equal(constConstraint.constraintGradientIdenticallyZero, true);
  assert.equal(constConstraint.candidates.length, 0);
  assert.ok(constConstraint.domainAssessment.warnings.length > 0);
});
