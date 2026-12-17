import { GoogleGenAI } from '@google/genai';
import {
  buildTutorPrompt,
  parseStructuredTutorOutput,
  type StructuredTutorResponse,
  type TutorMode,
  type TutorTopicId,
} from '../math/tutorHelpers';
import type { StudioRoute } from '../data/studioData';

export interface TutorRequestBody {
  question?: unknown;
  history?: unknown;
  topic?: unknown;
  mode?: unknown;
}

export interface TutorServiceResult {
  status: number;
  body: {
    answer?: string;
    structured?: StructuredTutorResponse;
    recommendedModule?: { id: StudioRoute; label: string };
    error?: string;
  };
}

const TUTOR_SYSTEM_INSTRUCTION = `You are the MultiCalc AI Mathematics Tutor for B.Tech Semester 1 Unit III (Multivariable Calculus).
You teach and solve problems rigorously across the five core Unit III topics:
1. Jacobians: J = ∂(u, v)/∂(x, y), 3D Jacobians, chain property J · J' = 1, polar/cylindrical/spherical volume elements.
2. Functional Dependence: Testing det(J) ≡ 0 across a domain, finding explicit implicit relations F(u, v) = 0, and Jacobian rank.
3. Errors and Approximations: Total differential df = (∂f/∂x)dx + (∂f/∂y)dy, absolute error bounds, relative/percentage error tolerances.
4. Maxima and Minima: Stationary points fx = 0, fy = 0, Hessian discriminant D = fxx·fyy - fxy^2 (D = rt - s^2), saddle points, and inconclusive cases.
5. Lagrange's Method of Undetermined Multipliers: L(x, y, λ) = f(x, y) - λ(g(x, y) - c), ∇f = λ∇g, candidate evaluation, boundary & domain checks, and ∇g = 0 singular cases.

Mathematical Rigor & Notation:
- Use clean Unicode/ASCII math notation (∂f/∂x, ∇f, λ, Δx, x², √, det(J)) rather than raw LaTeX delimiters so equations read clearly in monospace blocks.
- When mode is HINT: do NOT give the final numerical answer; provide guiding hints, key starting formulas, and the first algebraic setup step.
- When mode is SOLUTION, EXAMPLE, or FORMULA: show every intermediate derivative, algebraic substitution, and sanity check clearly in 3 to 5 concise steps (1-2 sentences each).
- Always output valid JSON matching the requested schema.`;

const TUTOR_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    summary: {
      type: 'string',
      description: 'Concise overview or direct conceptual summary answering the student question.',
    },
    formulas: {
      type: 'array',
      description: 'Up to 3 key B.Tech Unit III formulas relevant to this question.',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string', description: 'Short formula title.' },
          expression: { type: 'string', description: 'Readable Unicode/ASCII math formula.' },
        },
        required: ['name', 'expression'],
      },
    },
    steps: {
      type: 'array',
      description: '3 to 5 ordered step-by-step mathematical derivation or hint steps.',
      items: {
        type: 'object',
        properties: {
          stepNumber: { type: 'integer', description: '1-based step index.' },
          title: { type: 'string', description: 'Short step heading.' },
          equation: { type: 'string', description: 'Key equation or symbolic result for this step.' },
          explanation: { type: 'string', description: 'Concise 1-2 sentence explanation of this step.' },
        },
        required: ['stepNumber', 'title', 'equation', 'explanation'],
      },
    },
    workedExample: {
      type: 'object',
      description:
        'A concise worked numerical example illustrating the method. Leave problem and solution empty strings when in hint-only mode.',
      properties: {
        title: { type: 'string', description: 'Short worked example title.' },
        problem: { type: 'string', description: 'Problem statement.' },
        solution: { type: 'string', description: 'Concise worked solution summary with final values.' },
      },
      required: ['title', 'problem', 'solution'],
    },
    hint: {
      type: 'string',
      description: 'Actionable study hint, verification check, or next step for the student.',
    },
    recommendedModule: {
      type: 'string',
      enum: ['jacobian', 'dependence', 'errors', 'extrema', 'lagrange', 'visual3d', 'formulas'],
      description: 'Most relevant interactive MultiCalc AI module for practicing this question.',
    },
  },
  required: ['summary', 'formulas', 'steps', 'workedExample', 'hint', 'recommendedModule'],
};

const VALID_TOPICS = new Set<TutorTopicId>([
  'all',
  'jacobian',
  'dependence',
  'errors',
  'extrema',
  'lagrange',
]);
const VALID_MODES = new Set<TutorMode>(['solution', 'example', 'formula', 'hint']);

export function getGeminiApiKey(): string | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return apiKey;
}

function getAiClient(): GoogleGenAI | null {
  const apiKey = getGeminiApiKey();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'multicalc-ai-studio' } },
  });
}

function extractStatusCode(err: unknown): number {
  if (err && typeof err === 'object') {
    const maybe = err as { status?: unknown; statusCode?: unknown; code?: unknown };
    if (typeof maybe.status === 'number') return maybe.status;
    if (typeof maybe.statusCode === 'number') return maybe.statusCode;
    if (typeof maybe.code === 'number') return maybe.code;
  }
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('403') || msg.includes('PERMISSION_DENIED')) return 403;
  if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('Rate limit')) {
    return 429;
  }
  if (msg.includes('503') || msg.includes('UNAVAILABLE')) return 503;
  if (msg.includes('504') || msg.includes('timed out')) return 504;
  if (msg.includes('400') || msg.includes('API_KEY_INVALID') || msg.includes('INVALID_ARGUMENT')) {
    return 400;
  }
  if (msg.includes('404') || msg.includes('NOT_FOUND')) return 404;
  return 500;
}

async function createTutorInteractionWithTimeout(
  ai: GoogleGenAI,
  prompt: string,
  timeoutMs = 24000
) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(
        new Error('Gemini request timed out (504). Upstream quota or network may be saturated.')
      );
    }, timeoutMs);
  });

  try {
    return await Promise.race([
      ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: prompt,
        system_instruction: TUTOR_SYSTEM_INSTRUCTION,
        generation_config: { thinking_level: 'low' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: TUTOR_RESPONSE_SCHEMA,
        },
        store: false,
      }),
      timeoutPromise,
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function handleTutorRequest(
  payload: TutorRequestBody,
  deps?: { client?: GoogleGenAI | null }
): Promise<TutorServiceResult> {
  try {
    const { question, history, topic, mode } = payload;

    const trimmed = typeof question === 'string' ? question.trim() : '';
    if (!trimmed) {
      return {
        status: 400,
        body: { error: 'Please enter a B.Tech Unit III multivariable calculus question.' },
      };
    }
    if (trimmed.length > 2000) {
      return {
        status: 400,
        body: { error: 'Question is too long (maximum 2000 characters).' },
      };
    }

    const ai = deps && 'client' in deps ? (deps.client ?? null) : getAiClient();
    if (!ai) {
      return {
        status: 503,
        body: {
          error:
            'AI Mathematics Tutor requires a server-side GEMINI_API_KEY environment variable. All symbolic calculators, 3D plots, formulas, and quizzes remain available.',
        },
      };
    }

    const safeTopic: TutorTopicId =
      typeof topic === 'string' && VALID_TOPICS.has(topic as TutorTopicId)
        ? (topic as TutorTopicId)
        : 'all';
    const safeMode: TutorMode =
      typeof mode === 'string' && VALID_MODES.has(mode as TutorMode)
        ? (mode as TutorMode)
        : 'solution';

    const safeHistory = Array.isArray(history)
      ? history
          .filter(
            (m): m is { role: 'user' | 'assistant'; text: string } =>
              Boolean(
                m &&
                  typeof m === 'object' &&
                  ((m as { role?: unknown }).role === 'user' ||
                    (m as { role?: unknown }).role === 'assistant') &&
                  typeof (m as { text?: unknown }).text === 'string'
              )
          )
          .slice(-12)
      : [];

    const fullPrompt = buildTutorPrompt({
      question: trimmed,
      topic: safeTopic,
      mode: safeMode,
      history: safeHistory,
    });

    const interaction = await createTutorInteractionWithTimeout(ai, fullPrompt);
    const rawOutput = interaction.output_text?.trim();
    if (!rawOutput) {
      return {
        status: 502,
        body: { error: 'Gemini returned an empty response. Please try again.' },
      };
    }

    const structured = parseStructuredTutorOutput(rawOutput, trimmed, safeTopic);
    return {
      status: 200,
      body: {
        answer: structured.summary,
        structured,
        recommendedModule: structured.recommendedModule,
      },
    };
  } catch (err) {
    const status = extractStatusCode(err);
    const rawMessage = err instanceof Error ? err.message : 'Unexpected server error.';
    if (status === 403 || status === 400) {
      return {
        status,
        body: {
          error: `Gemini API rejected the request (${status}). Please verify the server-side GEMINI_API_KEY configuration.`,
        },
      };
    }
    if (status === 429) {
      return {
        status: 429,
        body: {
          error:
            'Gemini API quota reached (429 Free Tier limit). Try again shortly or configure a billing-enabled GEMINI_API_KEY on the server.',
        },
      };
    }
    return {
      status: status >= 400 && status < 600 ? status : 500,
      body: {
        error: `Tutor request failed: ${rawMessage}`,
      },
    };
  }
}
