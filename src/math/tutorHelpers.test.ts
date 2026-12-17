import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildTutorPrompt,
  inferRecommendedModule,
  parseStructuredTutorOutput,
} from './tutorHelpers.ts';

test('inferRecommendedModule maps Unit III keywords to exact calculator modules', () => {
  assert.equal(
    inferRecommendedModule('How do I optimize f(x,y) using Lagrange multipliers?').id,
    'lagrange'
  );
  assert.equal(
    inferRecommendedModule('Test functional dependence for u = x+y, v = x^2+y^2').id,
    'dependence'
  );
  assert.equal(
    inferRecommendedModule('Find percentage error using total differential').id,
    'errors'
  );
  assert.equal(
    inferRecommendedModule('Classify saddle points with the Hessian matrix').id,
    'extrema'
  );
  assert.equal(
    inferRecommendedModule('Compute the Jacobian of polar coordinates').id,
    'jacobian'
  );
});

test('parseStructuredTutorOutput parses valid JSON and strips code fences', () => {
  const sample = `\`\`\`json
  {
    "summary": "The polar Jacobian determinant equals r.",
    "formulas": [{ "name": "2D Jacobian", "expression": "J = xr*yth - xth*yr" }],
    "steps": [{ "stepNumber": 1, "title": "Compute partials", "equation": "xr = cos(th)", "explanation": "Differentiate x = r cos(th)." }],
    "workedExample": { "title": "Polar area", "problem": "Find J", "solution": "J = r" },
    "hint": "Use cos²θ + sin²θ = 1.",
    "recommendedModule": "jacobian"
  }
  \`\`\``;

  const parsed = parseStructuredTutorOutput(sample, 'Polar Jacobian', 'jacobian');
  assert.equal(parsed.summary, 'The polar Jacobian determinant equals r.');
  assert.equal(parsed.formulas.length, 1);
  assert.equal(parsed.steps.length, 1);
  assert.equal(parsed.workedExample?.solution, 'J = r');
  assert.equal(parsed.hint, 'Use cos²θ + sin²θ = 1.');
  assert.equal(parsed.recommendedModule.id, 'jacobian');
});

test('parseStructuredTutorOutput falls back cleanly to plain text when non-JSON', () => {
  const parsed = parseStructuredTutorOutput('Use df = fx dx + fy dy.', 'error bound', 'errors');
  assert.equal(parsed.summary, 'Use df = fx dx + fy dy.');
  assert.equal(parsed.formulas.length, 0);
  assert.equal(parsed.recommendedModule.id, 'errors');
});

test('buildTutorPrompt includes mode instruction, topic context, and prior turns', () => {
  const prompt = buildTutorPrompt({
    question: 'Solve xy = 4 extrema',
    topic: 'lagrange',
    mode: 'hint',
    history: [{ role: 'user', text: 'What is Lagrangian?' }],
  });
  assert.ok(prompt.includes('What is Lagrangian?'));
  assert.ok(prompt.includes('HINT'));
  assert.ok(prompt.includes('Lagrange'));
});
