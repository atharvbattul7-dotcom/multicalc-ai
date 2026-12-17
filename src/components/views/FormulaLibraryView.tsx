import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  HelpCircle,
  RotateCcw,
  Search,
  XCircle,
} from 'lucide-react';
import type { StudioRoute } from '../../data/studioData';
import {
  computeQuizScoreSummary,
  filterQuizQuestions,
  filterUnit3Formulas,
  QUIZ_DIFFICULTIES,
  UNIT3_FORMULAS,
  UNIT3_QUIZ_QUESTIONS,
  UNIT3_TOPICS,
  type QuizDifficulty,
  type Unit3Topic,
} from '../../data/unit3LibraryQuiz';
import { ModuleHeader } from './ModuleHeader';

interface FormulaLibraryViewProps {
  onNavigate: (route: StudioRoute) => void;
}

type StudioSubMode = 'formulas' | 'quiz';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export function FormulaLibraryView({ onNavigate }: FormulaLibraryViewProps) {
  const [subMode, setSubMode] = useState<StudioSubMode>('formulas');

  // Formula Library state
  const [search, setSearch] = useState('');
  const [activeTopic, setActiveTopic] = useState<'All' | Unit3Topic>('All');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Quiz Center state
  const [quizTopic, setQuizTopic] = useState<'All' | Unit3Topic>('All');
  const [quizDifficulty, setQuizDifficulty] = useState<'All' | QuizDifficulty>('All');
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedOptions, setSelectedOptions] = useState<Record<string, number>>({});
  const [checkedAnswers, setCheckedAnswers] = useState<Record<string, number>>({});
  const [showSummary, setShowSummary] = useState(false);

  const filteredFormulas = useMemo(
    () => filterUnit3Formulas(UNIT3_FORMULAS, activeTopic, search),
    [activeTopic, search]
  );

  const quizQuestions = useMemo(
    () => filterQuizQuestions(UNIT3_QUIZ_QUESTIONS, quizTopic, quizDifficulty),
    [quizTopic, quizDifficulty]
  );

  const safeIdx = quizQuestions.length > 0 ? Math.min(currentIdx, quizQuestions.length - 1) : 0;
  const activeQuestion = quizQuestions[safeIdx];

  const scoreSummary = useMemo(
    () => computeQuizScoreSummary(quizQuestions, checkedAnswers),
    [quizQuestions, checkedAnswers]
  );

  const copyFormula = (id: string, expression: string) => {
    setCopiedId(id);
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(expression).catch(() => {
        // Clipboard may be unavailable in restricted frames
      });
    }
    window.setTimeout(() => {
      setCopiedId((prev) => (prev === id ? null : prev));
    }, 1500);
  };

  const handleSelectOption = (questionId: string, optionIdx: number) => {
    if (typeof checkedAnswers[questionId] === 'number') return;
    setSelectedOptions((prev) => ({ ...prev, [questionId]: optionIdx }));
  };

  const handleCheckAnswer = (questionId: string) => {
    const chosen = selectedOptions[questionId];
    if (typeof chosen !== 'number') return;
    setCheckedAnswers((prev) => ({ ...prev, [questionId]: chosen }));
  };

  const handleResetQuiz = () => {
    setSelectedOptions({});
    setCheckedAnswers({});
    setCurrentIdx(0);
    setShowSummary(false);
  };

  const handleFilterChange = (nextTopic: 'All' | Unit3Topic, nextDiff: 'All' | QuizDifficulty) => {
    setQuizTopic(nextTopic);
    setQuizDifficulty(nextDiff);
    setCurrentIdx(0);
    setShowSummary(false);
  };

  return (
    <div className="space-y-6">
      <ModuleHeader
        number="07"
        category="Reference"
        title="Unit III Formula Library & Practice Quiz Center"
        description="Complete B.Tech Semester 1 Unit III formula reference with explanations, worked examples, topic filters, and graded Beginner/Intermediate/Advanced MCQ quizzes."
        formula="Unit III · J · df · D · λ"
        actionLabel="Open AI Tutor"
        actionTarget="tutor"
        onNavigate={onNavigate}
      />

      {/* Top Mode Switcher: Formula Library vs Practice Quiz Center */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800/80 bg-[#0B1120]/90 p-3">
        <div role="tablist" aria-label="Module 07 sections" className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            role="tab"
            aria-selected={subMode === 'formulas'}
            onClick={() => setSubMode('formulas')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              subMode === 'formulas'
                ? 'bg-violet-600 text-white'
                : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            Formula Library ({UNIT3_FORMULAS.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subMode === 'quiz'}
            onClick={() => setSubMode('quiz')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              subMode === 'quiz'
                ? 'bg-violet-600 text-white'
                : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
            }`}
          >
            <HelpCircle className="h-3.5 w-3.5" />
            Practice Quiz Center ({UNIT3_QUIZ_QUESTIONS.length})
          </button>
        </div>

        {subMode === 'formulas' ? (
          <p className="px-2 font-mono text-xs text-slate-400 tabular-nums">
            Showing {filteredFormulas.length} of {UNIT3_FORMULAS.length} formulas
          </p>
        ) : (
          <p className="px-2 font-mono text-xs text-cyan-300 tabular-nums">
            Score: {scoreSummary.correctCount}/{scoreSummary.answeredCount} checked ({scoreSummary.percentage}% of {scoreSummary.totalQuestions})
          </p>
        )}
      </div>

      {subMode === 'formulas' ? (
        <div className="space-y-5">
          {/* Topic Filter & Search Bar */}
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div
              role="tablist"
              aria-label="Filter formulas by topic"
              className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-800/80 bg-[#0B1120]/90 p-1.5"
            >
              {(['All', ...UNIT3_TOPICS] as const).map((topic) => (
                <button
                  key={topic}
                  type="button"
                  role="tab"
                  aria-selected={activeTopic === topic}
                  onClick={() => setActiveTopic(topic)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    activeTopic === topic
                      ? 'bg-violet-600 text-white'
                      : 'text-slate-400 hover:bg-slate-800/60 hover:text-white'
                  }`}
                >
                  {topic}
                </button>
              ))}
            </div>

            <div className="w-full lg:w-72 shrink-0">
              <label htmlFor="formula-search" className="sr-only">
                Search formulas
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  id="formula-search"
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search formulas or examples..."
                  className="w-full rounded-xl border border-slate-800 bg-[#0B1120] py-2.5 pl-9 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-violet-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {filteredFormulas.length === 0 ? (
            <div className="rounded-2xl border border-slate-800/80 bg-[#0B1120]/80 p-10 text-center">
              <p className="text-sm font-medium text-slate-200">No formulas match your filter.</p>
              <button
                type="button"
                onClick={() => {
                  setActiveTopic('All');
                  setSearch('');
                }}
                className="mt-3 rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300 hover:text-white"
              >
                Clear Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {filteredFormulas.map((item) => (
                <article
                  key={item.id}
                  data-testid={`formula-card-${item.id}`}
                  className="flex flex-col justify-between rounded-2xl border border-slate-800/80 bg-[#0B1120]/90 p-6"
                >
                  <div className="space-y-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-medium text-violet-400">{item.topic}</p>
                    </div>
                    <h2 className="text-lg font-bold text-white">{item.title}</h2>
                    <div className="overflow-x-auto break-words rounded-xl border border-slate-800/80 bg-[#070B16] px-4 py-3 font-mono text-xs text-sky-200">
                      {item.expression}
                    </div>
                    <p className="text-xs leading-relaxed text-slate-300">{item.explanation}</p>

                    <div className="rounded-xl border border-slate-800/70 bg-[#070B16]/85 p-3.5">
                      <p className="text-[11px] font-semibold text-cyan-300">Worked Example</p>
                      <p className="mt-1 text-xs text-slate-200">{item.workedExample.problem}</p>
                      <p className="mt-1.5 font-mono text-xs leading-relaxed text-emerald-300/95">
                        {item.workedExample.solution}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-800/70 pt-4">
                    <button
                      type="button"
                      onClick={() => copyFormula(item.id, item.expression)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-[#070B16] px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-slate-500 hover:text-white whitespace-nowrap"
                    >
                      {copiedId === item.id ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          Copy Formula
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onNavigate(item.targetModule)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-violet-400 transition-colors hover:text-violet-300 whitespace-nowrap"
                    >
                      Open Studio
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Quiz Filter & Control Toolbar */}
          <section className="space-y-4 rounded-2xl border border-slate-800/80 bg-[#0B1120]/90 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by difficulty">
                <span className="text-xs font-medium text-slate-400">Difficulty:</span>
                {(['All', ...QUIZ_DIFFICULTIES] as const).map((diff) => (
                  <button
                    key={diff}
                    type="button"
                    onClick={() => handleFilterChange(quizTopic, diff)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      quizDifficulty === diff
                        ? 'bg-violet-600 text-white'
                        : 'border border-slate-800 bg-[#070B16] text-slate-300 hover:border-slate-600 hover:text-white'
                    }`}
                  >
                    {diff}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowSummary((s) => !s)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-3.5 py-2 text-xs font-semibold text-cyan-200 transition-colors hover:bg-cyan-500/20 whitespace-nowrap shrink-0"
                >
                  <Award className="h-3.5 w-3.5" />
                  {showSummary ? 'Back to Questions' : 'View Score Summary'}
                </button>
                <button
                  type="button"
                  onClick={handleResetQuiz}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-[#070B16] px-3.5 py-2 text-xs font-medium text-slate-300 transition-colors hover:border-slate-500 hover:text-white whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset Quiz
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-800/80 pt-3.5" role="group" aria-label="Filter by topic">
              <span className="mr-1 text-xs font-medium text-slate-400">Topic:</span>
              {(['All', ...UNIT3_TOPICS] as const).map((topic) => (
                <button
                  key={topic}
                  type="button"
                  onClick={() => handleFilterChange(topic, quizDifficulty)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    quizTopic === topic
                      ? 'bg-violet-600/25 text-violet-200 border border-violet-500/50'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {topic}
                </button>
              ))}
            </div>
          </section>

          {quizQuestions.length === 0 ? (
            <div className="rounded-2xl border border-slate-800/80 bg-[#0B1120]/90 p-10 text-center">
              <p className="text-sm font-medium text-slate-200">
                No quiz questions match this topic and difficulty combination.
              </p>
              <button
                type="button"
                onClick={() => handleFilterChange('All', 'All')}
                className="mt-3 rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-500"
              >
                Show All {UNIT3_QUIZ_QUESTIONS.length} Questions
              </button>
            </div>
          ) : showSummary ? (
            /* Score Summary View */
            <section
              data-testid="quiz-score-summary"
              className="space-y-6 rounded-2xl border border-slate-800/80 bg-[#0B1120]/90 p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800/80 pb-5">
                <div>
                  <p className="text-xs font-medium text-cyan-300">Practice Quiz Performance</p>
                  <h2 className="mt-1 text-2xl font-bold text-white">Score Summary</h2>
                  <p className="mt-1 text-xs text-slate-400">
                    Checked {scoreSummary.answeredCount} of {scoreSummary.totalQuestions} questions in
                    the current set.
                  </p>
                </div>

                <div className="rounded-xl border border-violet-500/40 bg-violet-600/15 px-6 py-3 text-right">
                  <p className="text-xs text-violet-200">Total Score</p>
                  <p className="font-mono text-3xl font-bold text-white tabular-nums">
                    {scoreSummary.correctCount} / {scoreSummary.totalQuestions}{' '}
                    <span className="text-lg text-cyan-300">({scoreSummary.percentage}%)</span>
                  </p>
                </div>
              </div>

              {/* Difficulty Breakdown */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {QUIZ_DIFFICULTIES.map((diff) => {
                  const stat = scoreSummary.byDifficulty[diff];
                  const pct = stat.total > 0 ? Math.round((stat.correct / stat.total) * 100) : 0;
                  return (
                    <div
                      key={diff}
                      className="rounded-xl border border-slate-800 bg-[#070B16] p-4"
                    >
                      <p className="text-xs font-medium text-slate-400">{diff} Level</p>
                      <p className="mt-1 font-mono text-xl font-bold text-white tabular-nums">
                        {stat.correct} / {stat.total}{' '}
                        <span className="text-xs font-normal text-cyan-300">({pct}%)</span>
                      </p>
                    </div>
                  );
                })}
              </div>

              {/* Question Review */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-white">Answer Review</h3>
                {quizQuestions.map((q, idx) => {
                  const chosen = checkedAnswers[q.id];
                  const isChecked = typeof chosen === 'number';
                  const isRight = isChecked && chosen === q.correctIndex;
                  return (
                    <div
                      key={q.id}
                      className="rounded-xl border border-slate-800/80 bg-[#070B16]/90 p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-mono text-slate-400">
                          Q{idx + 1} · {q.topic} · {q.difficulty}
                        </span>
                        <span
                          className={`font-semibold ${
                            !isChecked
                              ? 'text-slate-500'
                              : isRight
                                ? 'text-emerald-400'
                                : 'text-rose-400'
                          }`}
                        >
                          {!isChecked ? 'Not Checked' : isRight ? 'Correct' : 'Incorrect'}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs font-medium text-slate-100">{q.prompt}</p>
                      <p className="mt-1.5 font-mono text-xs text-emerald-300">
                        Correct: {OPTION_LETTERS[q.correctIndex]}. {q.options[q.correctIndex]}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">{q.explanation}</p>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleResetQuiz}
                  className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-violet-500"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Retake Quiz
                </button>
                <button
                  type="button"
                  onClick={() => setShowSummary(false)}
                  className="rounded-xl border border-slate-700 bg-[#070B16] px-4 py-2.5 text-xs font-medium text-slate-200 hover:text-white"
                >
                  Return to Questions
                </button>
              </div>
            </section>
          ) : (
            /* Active MCQ Question Card */
            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
              <section
                data-testid="quiz-question-card"
                className="space-y-5 rounded-2xl border border-slate-800/80 bg-[#0B1120]/90 p-6 lg:col-span-8"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-3.5">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-mono font-semibold text-violet-300 tabular-nums">
                      Question {safeIdx + 1} of {quizQuestions.length}
                    </span>
                    <span className="text-slate-600" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-slate-300">{activeQuestion.topic}</span>
                  </div>
                  <span
                    className={`font-mono text-xs font-semibold ${
                      activeQuestion.difficulty === 'Beginner'
                        ? 'text-emerald-400'
                        : activeQuestion.difficulty === 'Intermediate'
                          ? 'text-sky-400'
                          : 'text-amber-400'
                    }`}
                  >
                    {activeQuestion.difficulty}
                  </span>
                </div>

                <h2 className="text-base font-semibold leading-relaxed text-white">
                  {activeQuestion.prompt}
                </h2>

                <div className="space-y-2.5" role="radiogroup" aria-label="Answer choices">
                  {activeQuestion.options.map((opt, oIdx) => {
                    const checkedChoice = checkedAnswers[activeQuestion.id];
                    const isChecked = typeof checkedChoice === 'number';
                    const isSelected = selectedOptions[activeQuestion.id] === oIdx;
                    const isCorrectOption = oIdx === activeQuestion.correctIndex;

                    let cardStyle =
                      'border-slate-800 bg-[#070B16] text-slate-200 hover:border-slate-600';
                    if (isChecked) {
                      if (isCorrectOption) {
                        cardStyle = 'border-emerald-500/70 bg-emerald-500/15 text-emerald-100';
                      } else if (checkedChoice === oIdx) {
                        cardStyle = 'border-rose-500/70 bg-rose-500/15 text-rose-100';
                      } else {
                        cardStyle = 'border-slate-800/70 bg-[#070B16]/60 text-slate-400';
                      }
                    } else if (isSelected) {
                      cardStyle = 'border-violet-500 bg-violet-600/20 text-white';
                    }

                    return (
                      <button
                        key={`${activeQuestion.id}-opt-${oIdx}`}
                        type="button"
                        role="radio"
                        aria-checked={isSelected || checkedChoice === oIdx}
                        disabled={isChecked}
                        onClick={() => handleSelectOption(activeQuestion.id, oIdx)}
                        className={`flex min-h-[44px] w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left text-xs transition-colors ${cardStyle}`}
                      >
                        <span className="flex items-center gap-3">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-slate-700 bg-[#0B1120] font-mono text-[11px] font-semibold">
                            {OPTION_LETTERS[oIdx]}
                          </span>
                          <span className="leading-relaxed">{opt}</span>
                        </span>
                        {isChecked && isCorrectOption && (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                        )}
                        {isChecked && checkedChoice === oIdx && !isCorrectOption && (
                          <XCircle className="h-4 w-4 shrink-0 text-rose-400" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Answer Explanation Box after Check */}
                {typeof checkedAnswers[activeQuestion.id] === 'number' && (
                  <div
                    data-testid="quiz-answer-explanation"
                    className={`rounded-xl border p-4 ${
                      checkedAnswers[activeQuestion.id] === activeQuestion.correctIndex
                        ? 'border-emerald-500/40 bg-emerald-500/10'
                        : 'border-rose-500/40 bg-rose-500/10'
                    }`}
                  >
                    <p
                      className={`text-xs font-bold ${
                        checkedAnswers[activeQuestion.id] === activeQuestion.correctIndex
                          ? 'text-emerald-300'
                          : 'text-rose-300'
                      }`}
                    >
                      {checkedAnswers[activeQuestion.id] === activeQuestion.correctIndex
                        ? 'Correct!'
                        : `Incorrect — Correct Answer: ${OPTION_LETTERS[activeQuestion.correctIndex]}`}
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
                      {activeQuestion.explanation}
                    </p>
                  </div>
                )}

                {/* Navigation & Check Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 pt-4">
                  <button
                    type="button"
                    disabled={safeIdx === 0}
                    onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-[#070B16] px-3.5 py-2 text-xs font-medium text-slate-300 transition-colors hover:border-slate-600 hover:text-white disabled:opacity-45"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    Previous
                  </button>

                  <div className="flex items-center gap-2.5">
                    {typeof checkedAnswers[activeQuestion.id] !== 'number' && (
                      <button
                        type="button"
                        disabled={typeof selectedOptions[activeQuestion.id] !== 'number'}
                        onClick={() => handleCheckAnswer(activeQuestion.id)}
                        className="rounded-xl bg-violet-600 px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Check Answer
                      </button>
                    )}

                    {safeIdx < quizQuestions.length - 1 ? (
                      <button
                        type="button"
                        onClick={() => setCurrentIdx((i) => Math.min(quizQuestions.length - 1, i + 1))}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#070B16] px-4 py-2 text-xs font-semibold text-slate-100 transition-colors hover:border-violet-500"
                      >
                        Next Question
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setShowSummary(true)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-cyan-500"
                      >
                        Finish &amp; Score Summary
                        <Award className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </section>

              {/* Right Question Navigator & Live Progress */}
              <aside className="space-y-4 rounded-2xl border border-slate-800/80 bg-[#0B1120]/90 p-5 lg:col-span-4">
                <div>
                  <h3 className="text-xs font-semibold text-white">Question Navigator</h3>
                  <p className="mt-1 text-xs text-slate-400">
                    Jump between questions or check accuracy by level.
                  </p>
                </div>

                <div className="grid grid-cols-5 gap-2">
                  {quizQuestions.map((q, idx) => {
                    const chosen = checkedAnswers[q.id];
                    const isChecked = typeof chosen === 'number';
                    const isRight = isChecked && chosen === q.correctIndex;
                    const isActive = idx === safeIdx;
                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => setCurrentIdx(idx)}
                        aria-label={`Jump to question ${idx + 1}`}
                        className={`h-9 rounded-lg border font-mono text-xs font-semibold tabular-nums transition-colors ${
                          isActive
                            ? 'border-violet-400 bg-violet-600 text-white'
                            : isChecked
                              ? isRight
                                ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                                : 'border-rose-500/50 bg-rose-500/15 text-rose-300'
                              : 'border-slate-800 bg-[#070B16] text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-2 border-t border-slate-800/80 pt-4 text-xs">
                  <div className="flex items-center justify-between text-slate-300">
                    <span>Answered &amp; Checked</span>
                    <span className="font-mono tabular-nums">
                      {scoreSummary.answeredCount} / {scoreSummary.totalQuestions}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-emerald-400">
                    <span>Correct Answers</span>
                    <span className="font-mono tabular-nums">{scoreSummary.correctCount}</span>
                  </div>
                  <div className="flex items-center justify-between text-cyan-300">
                    <span>Current Accuracy</span>
                    <span className="font-mono tabular-nums">{scoreSummary.percentage}%</span>
                  </div>
                </div>
              </aside>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
