import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeQuizScoreSummary,
  filterQuizQuestions,
  filterUnit3Formulas,
  UNIT3_FORMULAS,
  UNIT3_QUIZ_QUESTIONS,
  UNIT3_TOPICS,
} from './unit3LibraryQuiz.ts';

test('UNIT3_FORMULAS covers all 7 required Unit III topics with worked examples', () => {
  for (const topic of UNIT3_TOPICS) {
    const matches = UNIT3_FORMULAS.filter((f) => f.topic === topic);
    assert.ok(matches.length >= 2, `Expected at least 2 formulas for topic ${topic}`);
    for (const item of matches) {
      assert.ok(item.explanation.length > 20);
      assert.ok(item.workedExample.problem.length > 10);
      assert.ok(item.workedExample.solution.length > 10);
    }
  }
});

test('UNIT3_QUIZ_QUESTIONS covers Beginner, Intermediate, and Advanced with valid answers', () => {
  assert.equal(filterQuizQuestions(UNIT3_QUIZ_QUESTIONS, 'All', 'Beginner').length, 5);
  assert.equal(filterQuizQuestions(UNIT3_QUIZ_QUESTIONS, 'All', 'Intermediate').length, 5);
  assert.equal(filterQuizQuestions(UNIT3_QUIZ_QUESTIONS, 'All', 'Advanced').length, 5);

  for (const q of UNIT3_QUIZ_QUESTIONS) {
    assert.equal(q.options.length, 4);
    assert.ok(q.correctIndex >= 0 && q.correctIndex <= 3);
    assert.ok(q.explanation.length > 15);
  }
});

test('filterUnit3Formulas filters accurately by topic and search keyword', () => {
  const hessian = filterUnit3Formulas(UNIT3_FORMULAS, 'Hessian Determinant', '');
  assert.ok(hessian.length >= 2);
  assert.ok(hessian.every((f) => f.topic === 'Hessian Determinant'));

  const lagrangeSearch = filterUnit3Formulas(UNIT3_FORMULAS, 'All', 'xy = 4');
  assert.equal(lagrangeSearch.length, 1);
  assert.equal(lagrangeSearch[0].topic, 'Lagrange Multipliers');
});

test('computeQuizScoreSummary computes totals and per-difficulty accuracy', () => {
  const checked: Record<string, number> = {};
  for (const q of UNIT3_QUIZ_QUESTIONS) {
    // Answer Beginner & Intermediate correctly, Advanced incorrectly
    checked[q.id] = q.difficulty === 'Advanced' ? ((q.correctIndex + 1) % 4) : q.correctIndex;
  }

  const summary = computeQuizScoreSummary(UNIT3_QUIZ_QUESTIONS, checked);
  assert.equal(summary.totalQuestions, 15);
  assert.equal(summary.answeredCount, 15);
  assert.equal(summary.correctCount, 10);
  assert.equal(summary.percentage, 67);
  assert.equal(summary.byDifficulty.Beginner.correct, 5);
  assert.equal(summary.byDifficulty.Intermediate.correct, 5);
  assert.equal(summary.byDifficulty.Advanced.correct, 0);
});
