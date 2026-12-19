import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  Copy,
  Lightbulb,
  Loader2,
  RefreshCw,
  RotateCcw,
  Send,
} from 'lucide-react';
import { TUTOR_PROMPTS, type StudioRoute } from '../../data/studioData';
import type {
  StructuredTutorResponse,
  TutorMode,
  TutorTopicId,
} from '../../math/tutorHelpers';
import { ModuleHeader } from './ModuleHeader';

interface TutorViewProps {
  onNavigate: (route: StudioRoute) => void;
  getIdToken?: () => Promise<string>;
}

interface TutorMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  mode?: TutorMode;
  topic?: TutorTopicId;
  structured?: StructuredTutorResponse;
  recommendedModule?: { id: StudioRoute; label: string };
}

const TOPICS: Array<{
  id: TutorTopicId;
  label: string;
  formula: string;
  moduleRoute?: Exclude<StudioRoute, 'home' | 'about' | 'tutor' | 'formulas'>;
}> = [
  { id: 'all', label: 'All Unit III', formula: 'Unit III · Multivariable Calculus' },
  {
    id: 'jacobian',
    label: 'Jacobians',
    formula: 'J = ∂(u, v) / ∂(x, y)',
    moduleRoute: 'jacobian',
  },
  {
    id: 'dependence',
    label: 'Functional Dependence',
    formula: 'det(J(u, v)) ≡ 0 ⇒ F(u, v) = 0',
    moduleRoute: 'dependence',
  },
  {
    id: 'errors',
    label: 'Errors & Approx.',
    formula: 'df = (∂f/∂x)dx + (∂f/∂y)dy',
    moduleRoute: 'errors',
  },
  {
    id: 'extrema',
    label: 'Maxima & Minima',
    formula: 'D = r·t − s²  (r = fxx, s = fxy, t = fyy)',
    moduleRoute: 'extrema',
  },
  {
    id: 'lagrange',
    label: 'Lagrange Multipliers',
    formula: 'ℒ = f − λ(g − c),  ∇f = λ∇g',
    moduleRoute: 'lagrange',
  },
];

const MODES: Array<{ id: TutorMode; label: string; description: string }> = [
  { id: 'solution', label: 'Step-by-Step', description: 'Full derivation & equations' },
  { id: 'example', label: 'Worked Example', description: 'Solved Unit III problem' },
  { id: 'formula', label: 'Formulas', description: 'Core identities & rules' },
  { id: 'hint', label: 'Hint Only', description: 'Guiding setup without spoiler' },
];

export function TutorView({ onNavigate, getIdToken }: TutorViewProps) {
  const [selectedTopic, setSelectedTopic] = useState<TutorTopicId>('all');
  const [selectedMode, setSelectedMode] = useState<TutorMode>('solution');
  const [messages, setMessages] = useState<TutorMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastFailedRequest, setLastFailedRequest] = useState<{
    question: string;
    topic: TutorTopicId;
    mode: TutorMode;
  } | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const activeTopicMeta = useMemo(
    () => TOPICS.find((t) => t.id === selectedTopic) ?? TOPICS[0],
    [selectedTopic]
  );

  const visiblePrompts = useMemo(() => {
    if (selectedTopic === 'all') return TUTOR_PROMPTS;
    return TUTOR_PROMPTS.filter((p) => p.topic === selectedTopic);
  }, [selectedTopic]);

  const copyExpression = async (key: string, expr: string) => {
    try {
      await navigator.clipboard.writeText(expr);
      setCopiedKey(key);
      setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 1500);
    } catch {
      // ignore clipboard errors in restricted frames
    }
  };

  const askTutor = async (
    questionText: string,
    opts?: {
      topicOverride?: TutorTopicId;
      modeOverride?: TutorMode;
      skipAppendUser?: boolean;
    }
  ) => {
    const trimmed = questionText.trim();
    if (!trimmed || loading) return;

    const topicToUse = opts?.topicOverride ?? selectedTopic;
    const modeToUse = opts?.modeOverride ?? selectedMode;

    const priorHistory = messages.map((m) => ({ role: m.role, text: m.text }));

    if (!opts?.skipAppendUser) {
      const userMsg: TutorMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        text: trimmed,
        mode: modeToUse,
        topic: topicToUse,
      };
      setMessages((prev) => [...prev, userMsg]);
      setInput('');
    }

    setError(null);
    setLastFailedRequest(null);
    setLoading(true);

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    let timedOut = false;
    const timeoutId = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 28000);

    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (getIdToken) {
        const idToken = await getIdToken();
        headers.Authorization = `Bearer ${idToken}`;
      }

      const response = await fetch('/api/tutor', {
        method: 'POST',
        headers,
        signal: controller.signal,
        body: JSON.stringify({
          question: trimmed,
          topic: topicToUse,
          mode: modeToUse,
          history: priorHistory,
        }),
      });

      const data = (await response.json()) as {
        answer?: string;
        structured?: StructuredTutorResponse;
        recommendedModule?: { id: StudioRoute; label: string };
        error?: string;
      };

      if (!response.ok || (!data.answer && !data.structured)) {
        const message = data.error || `Tutor request failed (HTTP ${response.status}).`;
        setError(message);
        setLastFailedRequest({ question: trimmed, topic: topicToUse, mode: modeToUse });
        return;
      }

      const structured = data.structured;
      const summaryText = structured?.summary || data.answer || '';

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: summaryText,
          mode: modeToUse,
          topic: topicToUse,
          structured,
          recommendedModule: data.recommendedModule ?? structured?.recommendedModule,
        },
      ]);

      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
      }, 60);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        if (timedOut) {
          setError('Tutor request timed out. Please retry in a moment.');
          setLastFailedRequest({ question: trimmed, topic: topicToUse, mode: modeToUse });
        }
        return;
      }
      setError(err instanceof Error ? err.message : 'Network error contacting AI Math Tutor.');
      setLastFailedRequest({ question: trimmed, topic: topicToUse, mode: modeToUse });
    } finally {
      clearTimeout(timeoutId);
      setLoading(false);
    }
  };

  const handleReset = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setMessages([]);
    setInput('');
    setLoading(false);
    setError(null);
    setLastFailedRequest(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    askTutor(input);
  };

  return (
    <div className="space-y-6">
      <ModuleHeader
        number="06"
        category="Visualization & AI"
        title="AI Math Tutor"
        description="Interactive B.Tech Semester 1 Unit III tutor powered by Gemini for Jacobians, functional dependence, errors & approximations, maxima & minima, and Lagrange multipliers."
        formula="Unit III · ∂ · det(J) · D · λ"
        actionLabel="Formula Library"
        actionTarget="formulas"
        onNavigate={onNavigate}
      />

      {/* Unit III Topic Selector Bar */}
      <section
        aria-label="Unit III topic filter"
        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800/80 bg-[#0B1120]/90 p-3"
      >
        <div className="flex flex-wrap items-center gap-1.5">
          {TOPICS.map((topic) => (
            <button
              key={topic.id}
              type="button"
              onClick={() => setSelectedTopic(topic.id)}
              className={`min-h-[38px] rounded-xl px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                selectedTopic === topic.id
                  ? 'bg-violet-600 text-white'
                  : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
              }`}
            >
              {topic.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 px-2">
          <span className="font-mono text-xs text-cyan-300">{activeTopicMeta.formula}</span>
          {activeTopicMeta.moduleRoute && (
            <button
              type="button"
              onClick={() => onNavigate(activeTopicMeta.moduleRoute!)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-violet-400 transition-colors hover:text-violet-300 whitespace-nowrap shrink-0"
            >
              Open Tool
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </section>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left Prompts & Mode Controls */}
        <section className="space-y-5 rounded-2xl border border-slate-800/80 bg-[#0B1120]/90 p-5 lg:col-span-4">
          <div>
            <p className="mb-2 text-xs font-medium text-slate-300">Tutor Response Mode</p>
            <div className="grid grid-cols-2 gap-2">
              {MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedMode(m.id)}
                  className={`rounded-xl border px-3 py-2 text-left transition-colors ${
                    selectedMode === m.id
                      ? 'border-violet-500 bg-violet-600/20 text-white'
                      : 'border-slate-800 bg-[#070B16] text-slate-300 hover:border-slate-600 hover:text-white'
                  }`}
                >
                  <span className="block text-xs font-semibold">{m.label}</span>
                  <span className="mt-0.5 block text-[11px] text-slate-400">{m.description}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-slate-800/80 pt-4">
            <div className="mb-2.5 flex items-center justify-between">
              <h2 className="text-xs font-medium text-slate-300">Unit III Worked &amp; Guided Prompts</h2>
              <span className="font-mono text-[11px] text-slate-500">
                {visiblePrompts.length} prompts
              </span>
            </div>
            <div className="max-h-[420px] space-y-2.5 overflow-y-auto pr-1">
              {visiblePrompts.map((item) => (
                <button
                  key={item.question}
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    setSelectedTopic(item.topic);
                    setSelectedMode(item.mode);
                    askTutor(item.question, {
                      topicOverride: item.topic,
                      modeOverride: item.mode,
                    });
                  }}
                  className="w-full rounded-xl border border-slate-800/80 bg-[#070B16]/90 p-3.5 text-left transition-colors hover:border-violet-500/60 hover:bg-[#0D1426] disabled:opacity-60"
                >
                  <div className="mb-1 flex items-center justify-between font-mono text-[11px]">
                    <span className="text-violet-300">{item.moduleLabel}</span>
                    <span className="text-cyan-400 capitalize">{item.mode}</span>
                  </div>
                  <span className="block text-xs leading-relaxed text-slate-200">
                    {item.question}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Right Interactive Chat Workspace */}
        <section className="flex min-h-[540px] flex-col rounded-2xl border border-slate-800/80 bg-[#0B1120]/90 p-5 lg:col-span-8">
          {/* Conversation Toolbar */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-3.5">
            <div>
              <h2 className="text-sm font-bold text-white">
                B.Tech Semester 1 · Unit III Interactive Session
              </h2>
              <p className="text-xs text-slate-400">
                Topic: <span className="text-slate-200">{activeTopicMeta.label}</span>
                <span className="mx-1.5 text-slate-600" aria-hidden="true">
                  ·
                </span>
                Mode:{' '}
                <span className="text-cyan-300">
                  {MODES.find((m) => m.id === selectedMode)?.label}
                </span>
              </p>
            </div>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-[#070B16] px-3.5 py-2 text-xs font-medium text-slate-300 transition-colors hover:border-slate-500 hover:text-white whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Conversation
            </button>
          </div>

          {/* Chat Feed */}
          <div className="flex-1 space-y-4 overflow-y-auto pr-1 max-h-[560px]">
            {messages.length === 0 ? (
              <div className="space-y-4 rounded-xl border border-slate-800/80 bg-[#070B16]/85 p-6">
                <div>
                  <h3 className="text-base font-bold text-white">
                    Welcome to Module 06: B.Tech Unit III Mathematics Tutor
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-300">
                    Ask any question on <strong className="text-white">Jacobians</strong>,{' '}
                    <strong className="text-white">Functional Dependence</strong>,{' '}
                    <strong className="text-white">Errors &amp; Approximations</strong>,{' '}
                    <strong className="text-white">Maxima &amp; Minima</strong>, or{' '}
                    <strong className="text-white">Lagrange Multipliers</strong>. Every reply
                    provides Unit III formulas, step-by-step derivations, worked examples, and
                    verification hints.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="rounded-xl border border-slate-800/80 bg-[#0B1120] p-3.5">
                    <p className="text-xs font-semibold text-violet-300">1. Step-by-Step Proofs</p>
                    <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                      Follow every partial derivative, determinant, and bordered Hessian check.
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-800/80 bg-[#0B1120] p-3.5">
                    <p className="text-xs font-semibold text-cyan-300">2. Hint-First Practice</p>
                    <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                      Switch to Hint Only mode to get the setup without spoiling the final answer.
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-800/80 bg-[#0B1120] p-3.5">
                    <p className="text-xs font-semibold text-emerald-300">3. Studio Cross-Links</p>
                    <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                      Jump directly from a tutor walkthrough into the live 2D/3D calculators.
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  data-testid={msg.role === 'user' ? 'tutor-user-msg' : 'tutor-assistant-msg'}
                  className={`rounded-xl border p-4 ${
                    msg.role === 'user'
                      ? 'ml-6 border-violet-500/35 bg-violet-600/15 text-slate-100 sm:ml-12'
                      : 'border-slate-800/80 bg-[#070B16]/95 text-slate-200'
                  }`}
                >
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                    <span className="font-semibold text-slate-300">
                      {msg.role === 'user' ? 'Student' : 'MultiCalc AI Tutor (Gemini)'}
                    </span>
                    {msg.mode && (
                      <span className="font-mono text-cyan-400 capitalize">
                        Mode: {msg.mode}
                      </span>
                    )}
                  </div>

                  {msg.role === 'user' || !msg.structured ? (
                    <div className="whitespace-pre-wrap text-xs leading-relaxed">{msg.text}</div>
                  ) : (
                    <div className="space-y-4">
                      {/* Summary */}
                      <p className="text-xs leading-relaxed text-slate-100 sm:text-[13px]">
                        {msg.structured.summary}
                      </p>

                      {/* Key Formulas */}
                      {msg.structured.formulas.length > 0 && (
                        <div className="space-y-2">
                          <p className="flex items-center gap-1.5 text-[11px] font-semibold text-violet-300">
                            <BookOpen className="h-3.5 w-3.5" />
                            Key Unit III Formulas
                          </p>
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            {msg.structured.formulas.map((f, idx) => {
                              const cKey = `${msg.id}-f-${idx}`;
                              return (
                                <div
                                  key={cKey}
                                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#0B1120] px-3 py-2"
                                >
                                  <div className="min-w-0">
                                    <p className="text-[11px] text-slate-400">{f.name}</p>
                                    <p className="truncate font-mono text-xs text-cyan-300">
                                      {f.expression}
                                    </p>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => copyExpression(cKey, f.expression)}
                                    aria-label={`Copy formula ${f.name}`}
                                    className="rounded p-1 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white shrink-0"
                                  >
                                    {copiedKey === cKey ? (
                                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                                    ) : (
                                      <Copy className="h-3.5 w-3.5" />
                                    )}
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Step-by-Step Derivation */}
                      {msg.structured.steps.length > 0 && (
                        <div className="space-y-2">
                          <p className="text-[11px] font-semibold text-slate-300">
                            Step-by-Step Walkthrough
                          </p>
                          <div className="space-y-2">
                            {msg.structured.steps.map((step) => (
                              <div
                                key={`${msg.id}-s-${step.stepNumber}`}
                                className="rounded-lg border border-slate-800/80 bg-[#0B1120]/90 p-3"
                              >
                                <p className="text-xs font-semibold text-white">
                                  <span className="mr-1.5 font-mono text-violet-400">
                                    {step.stepNumber}.
                                  </span>
                                  {step.title}
                                </p>
                                {step.equation && (
                                  <p className="mt-1.5 overflow-x-auto break-words rounded bg-[#070B16] px-2.5 py-1.5 font-mono text-xs text-cyan-200">
                                    {step.equation}
                                  </p>
                                )}
                                {step.explanation && (
                                  <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                                    {step.explanation}
                                  </p>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Worked Example */}
                      {msg.structured.workedExample && (
                        <div className="rounded-lg border border-violet-500/30 bg-violet-600/10 p-3.5">
                          <p className="text-xs font-semibold text-violet-200">
                            Worked Example: {msg.structured.workedExample.title}
                          </p>
                          {msg.structured.workedExample.problem && (
                            <p className="mt-1 text-xs text-slate-200">
                              <span className="font-semibold text-slate-300">Problem: </span>
                              {msg.structured.workedExample.problem}
                            </p>
                          )}
                          {msg.structured.workedExample.solution && (
                            <p className="mt-1.5 font-mono text-xs leading-relaxed text-cyan-200">
                              {msg.structured.workedExample.solution}
                            </p>
                          )}
                        </div>
                      )}

                      {/* Hint / Verification */}
                      {msg.structured.hint && (
                        <div className="flex items-start gap-2.5 rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-3.5 py-2.5">
                          <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" />
                          <p className="text-xs leading-relaxed text-cyan-100">
                            <span className="font-semibold">Hint / Check: </span>
                            {msg.structured.hint}
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Message Footer Actions */}
                  {msg.role === 'assistant' && (
                    <div className="mt-3.5 flex flex-wrap items-center gap-4 border-t border-slate-800/70 pt-2.5">
                      {msg.recommendedModule && (
                        <button
                          type="button"
                          onClick={() => onNavigate(msg.recommendedModule!.id)}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-400 transition-colors hover:text-violet-300"
                        >
                          Open {msg.recommendedModule.label}
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      )}
                      {msg.mode === 'hint' && (
                        <button
                          type="button"
                          disabled={loading}
                          onClick={() =>
                            askTutor(
                              'Now reveal the full step-by-step solution and final numerical answer for the question above.',
                              {
                                topicOverride: msg.topic ?? selectedTopic,
                                modeOverride: 'solution',
                              }
                            )
                          }
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-300 transition-colors hover:text-cyan-200 disabled:opacity-60"
                        >
                          Reveal Full Step-by-Step Solution
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))
            )}

            {loading && (
              <div
                role="status"
                aria-live="polite"
                className="flex items-center gap-2.5 rounded-xl border border-violet-500/30 bg-[#070B16]/90 px-4 py-3 text-xs text-slate-200"
              >
                <Loader2 className="h-4 w-4 animate-spin text-violet-400" />
                Deriving step-by-step Unit III explanation with Gemini...
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-200"
              >
                <span>{error}</span>
                {lastFailedRequest && (
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() =>
                      askTutor(lastFailedRequest.question, {
                        topicOverride: lastFailedRequest.topic,
                        modeOverride: lastFailedRequest.mode,
                        skipAppendUser: true,
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-400/50 bg-rose-500/20 px-3 py-1.5 font-semibold text-rose-100 transition-colors hover:bg-rose-500/30"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Retry
                  </button>
                )}
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Bar */}
          <form
            onSubmit={handleSubmit}
            className="mt-5 flex flex-col gap-2.5 border-t border-slate-800/80 pt-4 sm:flex-row"
          >
            <label htmlFor="tutor-input" className="sr-only">
              Ask a B.Tech Unit III multivariable calculus question
            </label>
            <input
              id="tutor-input"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about Jacobians, dependence, errors, extrema, or Lagrange multipliers..."
              className="flex-1 rounded-xl border border-slate-800 bg-[#070B16] px-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-violet-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              Ask Tutor
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
