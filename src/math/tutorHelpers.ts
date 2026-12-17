export type TutorTopicId =
  | 'all'
  | 'jacobian'
  | 'dependence'
  | 'errors'
  | 'extrema'
  | 'lagrange';

export type TutorMode = 'solution' | 'example' | 'formula' | 'hint';

export type RecommendedModuleId =
  | 'jacobian'
  | 'dependence'
  | 'errors'
  | 'extrema'
  | 'lagrange'
  | 'visual3d'
  | 'formulas';

export interface TutorFormulaItem {
  name: string;
  expression: string;
}

export interface TutorStepItem {
  stepNumber: number;
  title: string;
  equation: string;
  explanation: string;
}

export interface TutorWorkedExample {
  title: string;
  problem: string;
  solution: string;
}

export interface StructuredTutorResponse {
  summary: string;
  formulas: TutorFormulaItem[];
  steps: TutorStepItem[];
  workedExample: TutorWorkedExample | null;
  hint: string;
  recommendedModule: {
    id: RecommendedModuleId;
    label: string;
  };
}

const MODULE_LABELS: Record<RecommendedModuleId, string> = {
  jacobian: 'Jacobian Calculator',
  dependence: 'Functional Dependence',
  errors: 'Errors and Approximations',
  extrema: 'Maxima and Minima',
  lagrange: 'Lagrange Multipliers',
  visual3d: '3D Visualization',
  formulas: 'Formula Library',
};

export function inferRecommendedModule(
  question: string,
  topic: TutorTopicId = 'all',
  modelHint?: string
): { id: RecommendedModuleId; label: string } {
  if (modelHint && modelHint in MODULE_LABELS) {
    const id = modelHint as RecommendedModuleId;
    return { id, label: MODULE_LABELS[id] };
  }

  const lower = question.toLowerCase();
  if (lower.includes('lagrange') || lower.includes('constraint') || lower.includes('multiplier')) {
    return { id: 'lagrange', label: MODULE_LABELS.lagrange };
  }
  if (lower.includes('depend') || lower.includes('rank') || lower.includes('implicit relation')) {
    return { id: 'dependence', label: MODULE_LABELS.dependence };
  }
  if (
    lower.includes('error') ||
    lower.includes('approx') ||
    lower.includes('differential') ||
    lower.includes('tolerance') ||
    lower.includes('percentage')
  ) {
    return { id: 'errors', label: MODULE_LABELS.errors };
  }
  if (
    lower.includes('max') ||
    lower.includes('min') ||
    lower.includes('saddle') ||
    lower.includes('hessian') ||
    lower.includes('stationary') ||
    lower.includes('extrema')
  ) {
    return { id: 'extrema', label: MODULE_LABELS.extrema };
  }
  if (lower.includes('jacobian') || lower.includes('polar') || lower.includes('spherical')) {
    return { id: 'jacobian', label: MODULE_LABELS.jacobian };
  }
  if (lower.includes('3d') || lower.includes('surface') || lower.includes('plot')) {
    return { id: 'visual3d', label: MODULE_LABELS.visual3d };
  }

  if (topic !== 'all' && topic in MODULE_LABELS) {
    const id = topic as RecommendedModuleId;
    return { id, label: MODULE_LABELS[id] };
  }

  return { id: 'jacobian', label: MODULE_LABELS.jacobian };
}

export function parseStructuredTutorOutput(
  rawText: string,
  question: string,
  topic: TutorTopicId = 'all'
): StructuredTutorResponse {
  const cleaned = rawText
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    const parsed = JSON.parse(cleaned) as {
      summary?: unknown;
      formulas?: unknown;
      steps?: unknown;
      workedExample?: unknown;
      hint?: unknown;
      recommendedModule?: unknown;
    };

    const summary =
      typeof parsed.summary === 'string' && parsed.summary.trim()
        ? parsed.summary.trim()
        : cleaned;

    const formulas: TutorFormulaItem[] = Array.isArray(parsed.formulas)
      ? parsed.formulas
          .filter(
            (item): item is { name?: unknown; expression?: unknown } =>
              Boolean(item && typeof item === 'object')
          )
          .map((item) => ({
            name: typeof item.name === 'string' ? item.name.trim() : 'Formula',
            expression: typeof item.expression === 'string' ? item.expression.trim() : '',
          }))
          .filter((item) => item.expression.length > 0)
      : [];

    const steps: TutorStepItem[] = Array.isArray(parsed.steps)
      ? parsed.steps
          .filter(
            (item): item is {
              stepNumber?: unknown;
              title?: unknown;
              equation?: unknown;
              explanation?: unknown;
            } => Boolean(item && typeof item === 'object')
          )
          .map((item, idx) => ({
            stepNumber:
              typeof item.stepNumber === 'number' && Number.isFinite(item.stepNumber)
                ? item.stepNumber
                : idx + 1,
            title: typeof item.title === 'string' ? item.title.trim() : `Step ${idx + 1}`,
            equation: typeof item.equation === 'string' ? item.equation.trim() : '',
            explanation: typeof item.explanation === 'string' ? item.explanation.trim() : '',
          }))
          .filter((item) => item.title.length > 0 || item.explanation.length > 0)
      : [];

    let workedExample: TutorWorkedExample | null = null;
    if (parsed.workedExample && typeof parsed.workedExample === 'object') {
      const we = parsed.workedExample as {
        title?: unknown;
        problem?: unknown;
        solution?: unknown;
      };
      const problem = typeof we.problem === 'string' ? we.problem.trim() : '';
      const solution = typeof we.solution === 'string' ? we.solution.trim() : '';
      if (problem || solution) {
        workedExample = {
          title:
            typeof we.title === 'string' && we.title.trim()
              ? we.title.trim()
              : 'Worked Example',
          problem,
          solution,
        };
      }
    }

    const hint = typeof parsed.hint === 'string' ? parsed.hint.trim() : '';
    const modelModule =
      typeof parsed.recommendedModule === 'string' ? parsed.recommendedModule.trim() : undefined;

    return {
      summary,
      formulas,
      steps,
      workedExample,
      hint,
      recommendedModule: inferRecommendedModule(question, topic, modelModule),
    };
  } catch {
    return {
      summary: rawText.trim(),
      formulas: [],
      steps: [],
      workedExample: null,
      hint: '',
      recommendedModule: inferRecommendedModule(question, topic),
    };
  }
}

export function buildTutorPrompt(params: {
  question: string;
  topic: TutorTopicId;
  mode: TutorMode;
  history: Array<{ role: 'user' | 'assistant'; text: string }>;
}): string {
  const { question, topic, mode, history } = params;

  const topicLabels: Record<TutorTopicId, string> = {
    all: 'B.Tech Semester 1 Unit III (Multivariable Calculus: Jacobians, Functional Dependence, Errors & Approximations, Maxima & Minima, Lagrange Multipliers)',
    jacobian: 'Jacobians (∂(u,v)/∂(x,y), coordinate transformations, Jacobian chain rule J·J′ = 1)',
    dependence: 'Functional Dependence (det(J) = 0, finding F(u,v) = 0, independence test)',
    errors: 'Errors and Approximations (total differential dz = fx·dx + fy·dy, absolute/relative/percentage error)',
    extrema: 'Maxima and Minima (fx=0, fy=0, Hessian discriminant D = rt - s², saddle points)',
    lagrange: "Lagrange's Method of Undetermined Multipliers (L = f - λ(g - c), ∇f = λ∇g, boundary/domain checks)",
  };

  const modeInstructions: Record<TutorMode, string> = {
    solution:
      'Provide a complete step-by-step derivation, key formulas, a brief worked example if helpful, and a verification hint.',
    example:
      'Focus on teaching through a concrete B.Tech Semester 1 Unit III worked numerical example with full step-by-step calculations and formulas.',
    formula:
      'Focus on core Unit III formulas, theorem conditions, geometric intuition, and common exam pitfalls.',
    hint: 'Do NOT reveal the final numerical answer immediately. Give guiding Socratic hints, the key formula to start with, and the first setup step so the student can solve it themselves.',
  };

  const trimmedHistory = history.slice(-8);
  const contextBlock =
    trimmedHistory.length > 0
      ? `Previous conversation:\n${trimmedHistory
          .map((turn) => `${turn.role === 'user' ? 'Student' : 'Tutor'}: ${turn.text}`)
          .join('\n\n')}\n\n`
      : '';

  return `${contextBlock}Selected Syllabus Topic: ${topicLabels[topic]}
Requested Pedagogical Mode: ${mode.toUpperCase()} — ${modeInstructions[mode]}

Student Question:
${question}`;
}
