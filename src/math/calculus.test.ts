import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeFunctionalDependence,
  analyzeMaximaMinima,
  computeErrorApproximation,
  computeJacobian,
  solveLagrangePreset,
} from './calculus';
import { compileExpression, differentiateSymbolic } from './expression';

test('expression parser handles implicit multiplication, powers, and trig', () => {
  const { evalAt } = compileExpression('x^2 + 3xy - cos(0)');
  assert.equal(evalAt(2, 4), 4 + 24 - 1);

  const polar = compileExpression('x cos y');
  assert.ok(Math.abs(polar.evalAt(3, Math.PI / 3) - 1.5) < 1e-9);
});

test('symbolic differentiation produces exact simplified partials', () => {
  assert.equal(differentiateSymbolic('x^2 + y^2', 'x').formatted, '2x');
  assert.equal(differentiateSymbolic('x^2 + y^2', 'y').formatted, '2y');
  assert.equal(differentiateSymbolic('x*y', 'x').formatted, 'y');
});

test('Jacobian calculator evaluates polynomial and polar examples accurately', () => {
  const poly = computeJacobian('x^2 + y^2', 'xy', 2, 1);
  assert.equal(poly.symbolicDet, '2x^2 - 2y^2');
  assert.ok(Math.abs(poly.determinantValue - 6) < 1e-9);
  assert.equal(poly.mappedU, 5);
  assert.equal(poly.mappedV, 2);

  const polar = computeJacobian('x cos y', 'x sin y', 3, 0.5);
  assert.equal(polar.symbolicDet, 'x');
  assert.ok(Math.abs(polar.determinantValue - 3) < 1e-9);
});

test('Functional dependence classifies independent vs dependent pairs', () => {
  const indep = analyzeFunctionalDependence('x + y', 'x - y', 1, 1);
  assert.equal(indep.status, 'independent');
  assert.equal(indep.jacobian.symbolicDet, '-2');
  assert.equal(indep.nonzeroCount, 25);

  const dep = analyzeFunctionalDependence('x + y', '2x + 2y', 1, 1);
  assert.equal(dep.status, 'dependent');
  assert.equal(dep.zeroCount, 25);
  assert.equal(dep.relationHint, 'v = 2·u (Linear)');

  const nonlinearDep = analyzeFunctionalDependence('x^2 + y^2', '(x^2 + y^2)^2', 1, 1);
  assert.equal(nonlinearDep.status, 'dependent');
  assert.equal(nonlinearDep.relationHint, 'v = u² (Algebraic)');

  const trigDep = analyzeFunctionalDependence('sin(x)', 'cos(x)', 0.5, 0.5);
  assert.equal(trigDep.status, 'dependent');
  assert.equal(trigDep.relationHint, 'u² + v² = 1 (Circular)');
});

test('Errors and approximations computes total differential and relative error', () => {
  const res = computeErrorApproximation('x^2 + y^2', 3, 4, 0.1, 0.2);
  assert.equal(res.originalValue, 25);
  assert.ok(Math.abs(res.totalDifferentialDz - 2.2) < 1e-9);
  assert.ok(Math.abs(res.approxNewValue - 27.2) < 1e-9);
  assert.ok(Math.abs(res.actualNewValue - 27.25) < 1e-9);
  assert.ok(Math.abs(res.absError - 0.05) < 1e-9);
  assert.ok(res.pctError !== null && Math.abs(res.pctError - (0.05 / 27.25) * 100) < 1e-6);
});

test('Maxima and minima finds and classifies stationary points on paraboloid and cubic', () => {
  const paraboloid = analyzeMaximaMinima('x^2 + y^2', -3, 3, -3, 3, 32);
  assert.equal(paraboloid.stationaryPoints.length, 1);
  assert.equal(paraboloid.stationaryPoints[0].classification, 'Local Minimum');
  assert.equal(paraboloid.stationaryPoints[0].discriminant, 4);

  const cubic = analyzeMaximaMinima('x^3 + y^3 - 3xy', -2.5, 2.5, -2.5, 2.5, 32);
  const saddle = cubic.stationaryPoints.find((p) => Math.abs(p.x) < 0.01 && Math.abs(p.y) < 0.01);
  const minPt = cubic.stationaryPoints.find((p) => Math.abs(p.x - 1) < 0.01 && Math.abs(p.y - 1) < 0.01);
  assert.ok(saddle && saddle.classification === 'Saddle Point');
  assert.ok(minPt && minPt.classification === 'Local Minimum');
});

test('Lagrange multipliers solves perimeter-area problem accurately', () => {
  const sol = solveLagrangePreset('perimeter-area', 40);
  assert.equal(sol.xStar, 10);
  assert.equal(sol.yStar, 10);
  assert.equal(sol.lambdaStar, 5);
  assert.equal(sol.fStar, 100);
});
