import type { StudioRoute } from './studioData';

export type Unit3Topic =
  | 'Jacobians'
  | 'Functional Dependence'
  | 'Total Differentials'
  | 'Errors & Approximations'
  | 'Maxima & Minima'
  | 'Hessian Determinant'
  | 'Lagrange Multipliers';

export type QuizDifficulty = 'Beginner' | 'Intermediate' | 'Advanced';

export interface Unit3FormulaEntry {
  id: string;
  topic: Unit3Topic;
  title: string;
  expression: string;
  explanation: string;
  workedExample: {
    problem: string;
    solution: string;
  };
  targetModule: Exclude<StudioRoute, 'home' | 'about' | 'formulas'>;
}

export interface QuizQuestion {
  id: string;
  topic: Unit3Topic;
  difficulty: QuizDifficulty;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export const UNIT3_TOPICS: Unit3Topic[] = [
  'Jacobians',
  'Functional Dependence',
  'Total Differentials',
  'Errors & Approximations',
  'Maxima & Minima',
  'Hessian Determinant',
  'Lagrange Multipliers',
];

export const QUIZ_DIFFICULTIES: QuizDifficulty[] = ['Beginner', 'Intermediate', 'Advanced'];

export const UNIT3_FORMULAS: Unit3FormulaEntry[] = [
  {
    id: 'jac-2d-det',
    topic: 'Jacobians',
    title: '2D Jacobian Determinant',
    expression: 'J = ∂(u, v) / ∂(x, y) = (∂u/∂x)(∂v/∂y) − (∂u/∂y)(∂v/∂x)',
    explanation:
      'Measures the local oriented area scaling factor and orientation preservation when mapping (x, y) to (u, v). A nonzero determinant guarantees local invertibility.',
    workedExample: {
      problem: 'Compute ∂(x, y)/∂(r, θ) for polar coordinates x = r cosθ, y = r sinθ.',
      solution:
        'J = (cosθ)(r cosθ) − (−r sinθ)(sinθ) = r(cos²θ + sin²θ) = r.',
    },
    targetModule: 'jacobian',
  },
  {
    id: 'jac-3d-spherical',
    topic: 'Jacobians',
    title: '3D Cylindrical & Spherical Jacobians',
    expression: 'Cylindrical: J = r  |  Spherical: J = ∂(x, y, z)/∂(ρ, φ, θ) = ρ² sin φ',
    explanation:
      'Transforms volume elements dV = dx dy dz into curvilinear coordinates during triple integration over cylinders, cones, and spheres.',
    workedExample: {
      problem: 'Express dV for x = ρ sinφ cosθ, y = ρ sinφ sinθ, z = ρ cosφ.',
      solution:
        'Evaluating the 3×3 determinant of partial derivatives gives dV = |J| dρ dφ dθ = ρ² sinφ dρ dφ dθ.',
    },
    targetModule: 'jacobian',
  },
  {
    id: 'jac-chain-inverse',
    topic: 'Jacobians',
    title: 'Jacobian Inverse & Chain Rule',
    expression: 'J · J′ = [∂(u, v)/∂(x, y)] · [∂(x, y)/∂(u, v)] = 1',
    explanation:
      'If a transformation is invertible with J ≠ 0, the Jacobian of the inverse map equals the reciprocal 1/J.',
    workedExample: {
      problem: 'Verify J · J′ = 1 for u = x + y, v = x − y.',
      solution:
        'J = |1  1; 1  −1| = −2. Inverting gives x = (u+v)/2, y = (u−v)/2 with J′ = |1/2  1/2; 1/2  −1/2| = −1/2, so J · J′ = (−2)(−1/2) = 1.',
    },
    targetModule: 'jacobian',
  },
  {
    id: 'dep-vanishing',
    topic: 'Functional Dependence',
    title: 'Jacobian Test for Functional Dependence',
    expression: '∂(u, v) / ∂(x, y) ≡ 0  ∀ (x, y) ∈ D  ⇔  F(u, v) = 0',
    explanation:
      'Two smooth functions u(x, y) and v(x, y) share a nontrivial implicit relationship F(u, v) = 0 on domain D if and only if their Jacobian determinant vanishes identically.',
    workedExample: {
      problem: 'Check whether u = x + y and v = x² + 2xy + y² are functionally dependent.',
      solution:
        'ux = 1, uy = 1, vx = 2(x+y), vy = 2(x+y) ⇒ det(J) = 2(x+y) − 2(x+y) = 0. Hence dependent via v = u².',
    },
    targetModule: 'dependence',
  },
  {
    id: 'dep-3var',
    topic: 'Functional Dependence',
    title: 'Three-Variable Dependence Condition',
    expression: '∂(u, v, w) / ∂(x, y, z) ≡ 0  ⇒  Φ(u, v, w) = 0',
    explanation:
      'When three scalar fields u, v, w of (x, y, z) have a 3×3 Jacobian determinant identically zero, one field can be expressed algebraically in terms of the others.',
    workedExample: {
      problem: 'Relate u = x + y + z, v = x² + y² + z², w = xy + yz + zx.',
      solution:
        'Since det(J) ≡ 0, expanding (x + y + z)² gives the functional identity u² − v − 2w = 0.',
    },
    targetModule: 'dependence',
  },
  {
    id: 'td-first-order',
    topic: 'Total Differentials',
    title: 'Total Differential (First-Order Increment)',
    expression: 'df = (∂f/∂x) dx + (∂f/∂y) dy  (+ (∂f/∂z) dz)',
    explanation:
      'Represents the principal linear part of the total change Δf resulting from simultaneous small changes dx and dy in independent variables.',
    workedExample: {
      problem: 'Find df for f(x, y) = x²y at (2, 3) when dx = 0.01, dy = −0.02.',
      solution:
        'fx = 2xy = 12, fy = x² = 4 ⇒ df = 12(0.01) + 4(−0.02) = 0.12 − 0.08 = 0.04.',
    },
    targetModule: 'errors',
  },
  {
    id: 'td-tangent-approx',
    topic: 'Total Differentials',
    title: 'Linear Tangent-Plane Approximation',
    expression: 'f(a + h, b + k) ≈ f(a, b) + fx(a, b)·h + fy(a, b)·k',
    explanation:
      'Uses the tangent plane at a convenient base point (a, b) to estimate function values at nearby decimal inputs (a + h, b + k).',
    workedExample: {
      problem: 'Approximate √((3.02)² + (3.96)²) using base point (3, 4).',
      solution:
        'f(3, 4) = 5, fx = 3/5 = 0.6, fy = 4/5 = 0.8. With h = 0.02, k = −0.04: Δf ≈ 0.6(0.02) + 0.8(−0.04) = −0.020 ⇒ f ≈ 4.980.',
    },
    targetModule: 'errors',
  },
  {
    id: 'err-abs-bound',
    topic: 'Errors & Approximations',
    title: 'Worst-Case Absolute Error Bound',
    expression: '|Δf|_max ≈ |∂f/∂x|·|Δx| + |∂f/∂y|·|Δy|',
    explanation:
      'Because measurement errors Δx and Δy can combine with either sign, taking absolute values gives a guaranteed upper bound on linear error propagation.',
    workedExample: {
      problem: 'Find max error in area A = l·w for l = 10 ± 0.1 cm and w = 5 ± 0.05 cm.',
      solution:
        '|ΔA|_max ≈ w|Δl| + l|Δw| = 5(0.1) + 10(0.05) = 0.5 + 0.5 = 1.0 cm².',
    },
    targetModule: 'errors',
  },
  {
    id: 'err-rel-percent',
    topic: 'Errors & Approximations',
    title: 'Relative & Percentage Error for Power Laws',
    expression: 'Z = k·xᵃyᵇ/zᶜ  ⇒  (|ΔZ|/Z)% ≈ |a|(Δx/x)% + |b|(Δy/y)% + |c|(Δz/z)%',
    explanation:
      'Taking logarithms ln Z = ln k + a ln x + b ln y − c ln z and differentiating turns powers into linear percentage weights.',
    workedExample: {
      problem: 'For pendulum period T = 2π√(l/g), find max % error if l has 2% and g has 1% error.',
      solution:
        'T = 2π l^(1/2) g^(−1/2) ⇒ %ΔT ≈ (1/2)(2%) + (1/2)(1%) = 1.5%.',
    },
    targetModule: 'errors',
  },
  {
    id: 'max-stationary',
    topic: 'Maxima & Minima',
    title: 'Necessary Conditions for Stationary Points',
    expression: 'fx(a, b) = 0  and  fy(a, b) = 0  (∇f(a, b) = 0)',
    explanation:
      'Every interior local maximum, minimum, or saddle point of a differentiable function f(x, y) must flatten the tangent plane so both first partials vanish.',
    workedExample: {
      problem: 'Locate the stationary point of f(x, y) = x² + y² − 4x − 6y + 13.',
      solution:
        'fx = 2x − 4 = 0 ⇒ x = 2; fy = 2y − 6 = 0 ⇒ y = 3. Unique candidate: (2, 3).',
    },
    targetModule: 'extrema',
  },
  {
    id: 'max-taylor-2d',
    topic: 'Maxima & Minima',
    title: 'Second-Order Taylor Expansion Near Extremum',
    expression: 'f(a+h, b+k) − f(a, b) ≈ ½(r·h² + 2s·hk + t·k²)',
    explanation:
      'When fx = fy = 0, the local surface curvature is governed by the quadratic form of second derivatives r = fxx, s = fxy, t = fyy.',
    workedExample: {
      problem: 'Analyze f(x, y) = x² − y² near (0, 0).',
      solution:
        'r = 2, s = 0, t = −2 ⇒ Δf ≈ h² − k², which is positive along k = 0 and negative along h = 0, proving a saddle point.',
    },
    targetModule: 'extrema',
  },
  {
    id: 'hess-discriminant',
    topic: 'Hessian Determinant',
    title: 'Hessian Matrix & Second-Derivative Test',
    expression: 'D = r·t − s²  (r = fxx, s = fxy, t = fyy)',
    explanation:
      'D > 0 & r > 0 ⇒ Local Minimum; D > 0 & r < 0 ⇒ Local Maximum; D < 0 ⇒ Saddle Point; D = 0 ⇒ Test inconclusive (check directional slices).',
    workedExample: {
      problem: 'Classify (0, 0) and (1, 1) for f(x, y) = x³ + y³ − 3xy.',
      solution:
        'At (0, 0): r = 0, s = −3, t = 0 ⇒ D = −9 < 0 (Saddle). At (1, 1): r = 6, s = −3, t = 6 ⇒ D = 27 > 0, r > 0 (Local Min, f = −1).',
    },
    targetModule: 'extrema',
  },
  {
    id: 'hess-eigen',
    topic: 'Hessian Determinant',
    title: 'Hessian Trace & Definiteness Criterion',
    expression: 'det(H) = λ₁λ₂ = r·t − s²,  tr(H) = λ₁ + λ₂ = r + t',
    explanation:
      'A symmetric 2×2 Hessian H is positive definite (local minimum) iff both eigenvalues λ₁, λ₂ > 0, which holds iff det(H) > 0 and tr(H) > 0 (equivalently r > 0).',
    workedExample: {
      problem: 'Determine definiteness of H = [4  1; 1  3].',
      solution:
        'det(H) = 12 − 1 = 11 > 0 and r = 4 > 0 (tr = 7 > 0), so H is positive definite (strict local minimum).',
    },
    targetModule: 'extrema',
  },
  {
    id: 'lag-method',
    topic: 'Lagrange Multipliers',
    title: "Lagrange's Method of Undetermined Multipliers",
    expression: 'ℒ(x, y, λ) = f(x, y) − λ(g(x, y) − c)  ⇒  fx = λgx, fy = λgy, g = c',
    explanation:
      'At an interior constrained extremum where ∇g ≠ 0, level curves of f and g are tangent, meaning ∇f and ∇g are parallel.',
    workedExample: {
      problem: 'Maximize f(x, y) = xy subject to x + y = 10 with x, y ≥ 0.',
      solution:
        'y = λ and x = λ ⇒ x = y = 5, λ = 5, giving global max f(5, 5) = 25 (boundary endpoints give 0).',
    },
    targetModule: 'lagrange',
  },
  {
    id: 'lag-two-constraints',
    topic: 'Lagrange Multipliers',
    title: 'Two-Constraint Lagrangian (3D)',
    expression: '∇f(x, y, z) = λ∇g₁ + μ∇g₂,  g₁ = c₁,  g₂ = c₂',
    explanation:
      'Extends Lagrange multipliers to optimizing f(x, y, z) along the curve of intersection of two constraint surfaces g₁ = c₁ and g₂ = c₂.',
    workedExample: {
      problem: 'Setup stationarity for minimizing x² + y² + z² on x + y + z = 6 and x − y + z = 2.',
      solution:
        'Solve 2x = λ + μ, 2y = λ − μ, 2z = λ + μ alongside both planes to obtain y = 2, x = z = 2.',
    },
    targetModule: 'lagrange',
  },
  {
    id: 'lag-domain-check',
    topic: 'Lagrange Multipliers',
    title: 'Regularity & Feasible Domain Verification',
    expression: 'Check ∇g(x, y) ≠ (0, 0), boundary points, and unboundedness of g(x, y) = c',
    explanation:
      'Stationary points are only candidates: if g(x, y) = c is unbounded, global maxima or minima may not exist; singular points where ∇g = 0 must be inspected separately.',
    workedExample: {
      problem: 'Optimize f(x, y) = x² + y² subject to xy = 4.',
      solution:
        'Candidates (2, 2) and (−2, −2) give global min f = 8 (λ = 2), but f → ∞ along the hyperbola, so no global max exists.',
    },
    targetModule: 'lagrange',
  },
];

export const UNIT3_QUIZ_QUESTIONS: QuizQuestion[] = [
  // BEGINNER (5)
  {
    id: 'q-beg-1',
    topic: 'Jacobians',
    difficulty: 'Beginner',
    prompt: 'For the polar transformation x = r cosθ, y = r sinθ, what is the Jacobian determinant ∂(x, y)/∂(r, θ)?',
    options: ['r', 'r²', 'cosθ + sinθ', '1 / r'],
    correctIndex: 0,
    explanation:
      'det([cosθ, −r sinθ; sinθ, r cosθ]) = r cos²θ + r sin²θ = r(cos²θ + sin²θ) = r.',
  },
  {
    id: 'q-beg-2',
    topic: 'Functional Dependence',
    difficulty: 'Beginner',
    prompt: 'Two differentiable functions u(x, y) and v(x, y) are functionally dependent on a domain D if and only if:',
    options: [
      '∂(u, v)/∂(x, y) = 1 everywhere on D',
      '∂(u, v)/∂(x, y) ≡ 0 identically on D',
      'u(x, y) + v(x, y) = 0',
      '∂u/∂x = ∂v/∂y on D',
    ],
    correctIndex: 1,
    explanation:
      'By the functional dependence theorem, a nontrivial relation F(u, v) = 0 exists on D if and only if the Jacobian determinant vanishes identically on D.',
  },
  {
    id: 'q-beg-3',
    topic: 'Total Differentials',
    difficulty: 'Beginner',
    prompt: 'What is the first-order total differential dz of z = x² + 3xy?',
    options: [
      '2x dx + 3y dy',
      '(2x + 3y) dx + 3x dy',
      '(2x + 3) dx + 3y dy',
      '3x dx + (2x + 3y) dy',
    ],
    correctIndex: 1,
    explanation:
      '∂z/∂x = 2x + 3y and ∂z/∂y = 3x, so dz = (∂z/∂x)dx + (∂z/∂y)dy = (2x + 3y)dx + 3x dy.',
  },
  {
    id: 'q-beg-4',
    topic: 'Maxima & Minima',
    difficulty: 'Beginner',
    prompt: 'At an interior stationary point (a, b) of a differentiable function f(x, y), which condition must hold?',
    options: [
      'fxx(a, b) = 0 and fyy(a, b) = 0',
      'fx(a, b) = 0 and fy(a, b) = 0',
      'f(a, b) = 0',
      'fxy(a, b) = 1',
    ],
    correctIndex: 1,
    explanation:
      'A point (a, b) is stationary when the gradient vanishes: ∇f(a, b) = (fx(a, b), fy(a, b)) = (0, 0).',
  },
  {
    id: 'q-beg-5',
    topic: 'Lagrange Multipliers',
    difficulty: 'Beginner',
    prompt: 'In Lagrange’s method for optimizing f(x, y) subject to g(x, y) = c, the gradient condition at a regular stationary point is:',
    options: [
      '∇f · ∇g = 0',
      '∇f + ∇g = c',
      '∇f = λ∇g',
      'fxx + fyy = λ',
    ],
    correctIndex: 2,
    explanation:
      'Setting partial derivatives of L = f − λ(g − c) to zero gives fx = λgx and fy = λgy, i.e., ∇f = λ∇g.',
  },

  // INTERMEDIATE (5)
  {
    id: 'q-int-1',
    topic: 'Jacobians',
    difficulty: 'Intermediate',
    prompt: 'Given u = x² − y² and v = 2xy, compute the Jacobian ∂(u, v)/∂(x, y) at (x, y) = (2, 1).',
    options: ['12', '16', '20', '24'],
    correctIndex: 2,
    explanation:
      'ux = 2x, uy = −2y, vx = 2y, vy = 2x ⇒ det(J) = (2x)(2x) − (−2y)(2y) = 4(x² + y²). At (2, 1), J = 4(4 + 1) = 20.',
  },
  {
    id: 'q-int-2',
    topic: 'Functional Dependence',
    difficulty: 'Intermediate',
    prompt: 'Consider u = x + y and v = x² + 2xy + y² − 3. Which statement is true?',
    options: [
      'They are functionally independent because det(J) = 2x',
      'They are functionally dependent via v = u² − 3',
      'They are functionally dependent via v = 2u − 3',
      'They are functionally dependent via u² + v = 3',
    ],
    correctIndex: 1,
    explanation:
      'det(J) = 1·2(x+y) − 1·2(x+y) ≡ 0, and algebraically (x + y)² − 3 = u² − 3 = v.',
  },
  {
    id: 'q-int-3',
    topic: 'Errors & Approximations',
    difficulty: 'Intermediate',
    prompt: 'For Z = x² y³, if x has a 1.5% error and y has a 2% error, what is the maximum approximate percentage error in Z?',
    options: ['3.5%', '6.0%', '9.0%', '12.0%'],
    correctIndex: 2,
    explanation:
      'Taking log-differentials gives (%ΔZ)_max ≈ 2(%Δx) + 3(%Δy) = 2(1.5%) + 3(2%) = 3% + 6% = 9.0%.',
  },
  {
    id: 'q-int-4',
    topic: 'Hessian Determinant',
    difficulty: 'Intermediate',
    prompt: 'For f(x, y) = x³ + y³ − 3xy, how does the Hessian discriminant D = r·t − s² classify the stationary point (0, 0)?',
    options: [
      'Local Minimum (D > 0, r > 0)',
      'Local Maximum (D > 0, r < 0)',
      'Saddle Point (D = −9 < 0)',
      'Inconclusive (D = 0)',
    ],
    correctIndex: 2,
    explanation:
      'At (0, 0): r = fxx = 6x = 0, t = fyy = 6y = 0, s = fxy = −3. Thus D = (0)(0) − (−3)² = −9 < 0, proving (0, 0) is a saddle point.',
  },
  {
    id: 'q-int-5',
    topic: 'Lagrange Multipliers',
    difficulty: 'Intermediate',
    prompt: 'Minimize f(x, y) = x² + y² subject to x + y = 6. What are the optimal point, multiplier λ, and minimum value?',
    options: [
      '(2, 4), λ = 4, f_min = 20',
      '(3, 3), λ = 6, f_min = 18',
      '(3, 3), λ = 3, f_min = 18',
      '(6, 0), λ = 12, f_min = 36',
    ],
    correctIndex: 1,
    explanation:
      'From 2x = λ and 2y = λ we get x = y. Substituting into x + y = 6 gives (3, 3), λ = 2(3) = 6, and f(3, 3) = 3² + 3² = 18.',
  },

  // ADVANCED (5)
  {
    id: 'q-adv-1',
    topic: 'Jacobians',
    difficulty: 'Advanced',
    prompt: 'If x + y + z = u, y + z = u·v, and z = u·v·w, what is the 3D Jacobian ∂(x, y, z)/∂(u, v, w)?',
    options: ['u·v·w', 'u²·v', 'u·v²', 'u²·v²·w'],
    correctIndex: 1,
    explanation:
      'Writing x = u(1−v), y = uv(1−w), z = uvw and adding rows (row2 += row3, row1 += row2) reduces the Jacobian to a lower-triangular matrix with diagonal (1, u, uv), so J = u²·v.',
  },
  {
    id: 'q-adv-2',
    topic: 'Total Differentials',
    difficulty: 'Advanced',
    prompt: 'Using the total differential of f(x, y) = √(x² + y²) at (3, 4), approximate √((3.02)² + (3.96)²).',
    options: ['4.980', '4.960', '5.020', '5.012'],
    correctIndex: 0,
    explanation:
      'f(3, 4) = 5, fx = 3/5 = 0.6, fy = 4/5 = 0.8. With Δx = +0.02, Δy = −0.04: df = 0.6(0.02) + 0.8(−0.04) = 0.012 − 0.032 = −0.020 ⇒ f ≈ 4.980.',
  },
  {
    id: 'q-adv-3',
    topic: 'Hessian Determinant',
    difficulty: 'Advanced',
    prompt: 'For f(x, y) = x⁴ + y⁴ − 2(x − y)² at the stationary point (0, 0), what does the Hessian test give and what is its true nature?',
    options: [
      'D > 0 ⇒ Local Minimum',
      'D < 0 ⇒ Saddle Point directly from D',
      'D = 0 (Inconclusive), true nature is a Saddle Point',
      'D = 0 (Inconclusive), true nature is a Local Minimum',
    ],
    correctIndex: 2,
    explanation:
      'At (0, 0): r = −4, s = 4, t = −4, so D = (−4)(−4) − 16 = 0 (inconclusive). Along y = x, f(x, x) = 2x⁴ > 0, whereas along y = −x, f(x, −x) = 2x⁴ − 8x² < 0 for small x ≠ 0, so (0, 0) is a saddle point.',
  },
  {
    id: 'q-adv-4',
    topic: 'Lagrange Multipliers',
    difficulty: 'Advanced',
    prompt: 'Optimize f(x, y) = x² + y² subject to x·y = 4. How are the stationary points (2, 2) and (−2, −2) classified?',
    options: [
      '(2, 2) is a global maximum and (−2, −2) is a global minimum',
      'Both give Global Minimum f = 8 (λ = 2); no global maximum exists since xy = 4 is unbounded',
      '(2, 2) is the unique minimum; (−2, −2) is not stationary',
      'Both are constrained saddle points',
    ],
    correctIndex: 1,
    explanation:
      'On xy = 4, f(x, y) = (x − y)² + 2xy = (x − y)² + 8 ≥ 8, achieved at (2, 2) and (−2, −2) with λ = 2. Because |x| → ∞ along xy = 4 sends f → ∞, no global maximum exists.',
  },
  {
    id: 'q-adv-5',
    topic: 'Errors & Approximations',
    difficulty: 'Advanced',
    prompt: 'A right circular cylinder has volume V = π r² h. If r is overestimated by +1% and h is underestimated by −1.5%, what is the approximate net signed percentage change in V?',
    options: ['+0.5%', '−0.5%', '+3.5%', '+2.5%'],
    correctIndex: 0,
    explanation:
      'dV/V = 2(dr/r) + (dh/h) = 2(+1%) + (−1.5%) = +2.0% − 1.5% = +0.5%.',
  },
];

export function filterUnit3Formulas(
  formulas: Unit3FormulaEntry[],
  topic: 'All' | Unit3Topic,
  searchQuery: string
): Unit3FormulaEntry[] {
  const q = searchQuery.trim().toLowerCase();
  return formulas.filter((item) => {
    if (topic !== 'All' && item.topic !== topic) return false;
    if (!q) return true;
    return (
      item.title.toLowerCase().includes(q) ||
      item.topic.toLowerCase().includes(q) ||
      item.expression.toLowerCase().includes(q) ||
      item.explanation.toLowerCase().includes(q) ||
      item.workedExample.problem.toLowerCase().includes(q) ||
      item.workedExample.solution.toLowerCase().includes(q)
    );
  });
}

export function filterQuizQuestions(
  questions: QuizQuestion[],
  topic: 'All' | Unit3Topic,
  difficulty: 'All' | QuizDifficulty
): QuizQuestion[] {
  return questions.filter((q) => {
    if (topic !== 'All' && q.topic !== topic) return false;
    if (difficulty !== 'All' && q.difficulty !== difficulty) return false;
    return true;
  });
}

export interface QuizScoreSummary {
  totalQuestions: number;
  answeredCount: number;
  correctCount: number;
  percentage: number;
  byDifficulty: Record<QuizDifficulty, { total: number; correct: number }>;
}

export function computeQuizScoreSummary(
  questions: QuizQuestion[],
  checkedAnswers: Record<string, number>
): QuizScoreSummary {
  const byDifficulty: Record<QuizDifficulty, { total: number; correct: number }> = {
    Beginner: { total: 0, correct: 0 },
    Intermediate: { total: 0, correct: 0 },
    Advanced: { total: 0, correct: 0 },
  };

  let answeredCount = 0;
  let correctCount = 0;

  for (const q of questions) {
    byDifficulty[q.difficulty].total += 1;
    const chosen = checkedAnswers[q.id];
    if (typeof chosen === 'number') {
      answeredCount += 1;
      if (chosen === q.correctIndex) {
        correctCount += 1;
        byDifficulty[q.difficulty].correct += 1;
      }
    }
  }

  const totalQuestions = questions.length;
  const percentage = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

  return {
    totalQuestions,
    answeredCount,
    correctCount,
    percentage,
    byDifficulty,
  };
}
