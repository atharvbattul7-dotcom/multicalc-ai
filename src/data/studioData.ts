export type StudioRoute =
  | 'home'
  | 'about'
  | 'jacobian'
  | 'dependence'
  | 'errors'
  | 'extrema'
  | 'lagrange'
  | 'visual3d'
  | 'tutor'
  | 'formulas';

export type ModuleCategory =
  | 'Partial Derivatives'
  | 'Optimization'
  | 'Visualization & AI'
  | 'Reference';

export interface StudioModuleInfo {
  id: Exclude<StudioRoute, 'home' | 'about'>;
  number: string;
  title: string;
  category: ModuleCategory;
  formula: string;
  description: string;
  highlights: string;
  navLabel: string;
}

export const STUDIO_MODULES: StudioModuleInfo[] = [
  {
    id: 'jacobian',
    number: '01',
    title: 'Jacobian Calculator',
    category: 'Partial Derivatives',
    formula: 'J = ∂(u, v) / ∂(x, y)',
    description:
      'Compute 2×2 Jacobian matrices, coordinate transformation determinants, and local area scaling factors.',
    highlights: 'Central difference partials · Determinant scaling · Live unit-grid warp',
    navLabel: 'Jacobian Calculator',
  },
  {
    id: 'dependence',
    number: '02',
    title: 'Functional Dependence',
    category: 'Partial Derivatives',
    formula: 'det(J(u, v)) ≡ 0',
    description:
      'Test whether multivariable functions share an implicit relation by evaluating Jacobian rank and vanishing determinants.',
    highlights: 'Multi-point determinant scan · Dependence classification · Sensitivity profile',
    navLabel: 'Functional Dependence',
  },
  {
    id: 'errors',
    number: '03',
    title: 'Errors and Approximations',
    category: 'Partial Derivatives',
    formula: 'dz ≈ (∂f/∂x)Δx + (∂f/∂y)Δy',
    description:
      'Estimate total differentials, absolute propagation bounds, and percentage tolerance across engineering formulas.',
    highlights: 'Total differential split · Exact vs linear error · Relative % breakdown',
    navLabel: 'Errors and Approximations',
  },
  {
    id: 'extrema',
    number: '04',
    title: 'Maxima and Minima',
    category: 'Optimization',
    formula: 'D = fxx·fyy − (fxy)²',
    description:
      'Classify stationary points on surfaces using the Hessian matrix, gradient norm, and second-derivative discriminant.',
    highlights: 'Hessian matrix readout · Saddle & extremum test · 3D surface plot',
    navLabel: 'Maxima and Minima',
  },
  {
    id: 'lagrange',
    number: '05',
    title: 'Lagrange Multipliers',
    category: 'Optimization',
    formula: '∇f(x, y) = λ ∇g(x, y)',
    description:
      'Solve constrained optimization problems along boundary curves and inspect optimal multiplier values.',
    highlights: 'Constraint tangent plot · Optimal (x*, y*, λ*) · Condition verification',
    navLabel: 'Lagrange Multipliers',
  },
  {
    id: 'tutor',
    number: '06',
    title: 'AI Math Tutor',
    category: 'Visualization & AI',
    formula: '∇ · ∂ · ∫ → Step Proof',
    description:
      'B.Tech Semester 1 Unit III interactive tutor for Jacobians, dependence, error bounds, extrema, and Lagrange multipliers.',
    highlights: 'Step-by-step derivations · Unit III formulas · Worked examples & hints',
    navLabel: 'AI Math Tutor',
  },
  {
    id: 'formulas',
    number: '07',
    title: 'Formula Library & Practice Quiz Center',
    category: 'Reference',
    formula: 'df = ∇f · dr',
    description:
      'Unit III reference formulas, worked examples, search & topic filters, and interactive MCQ quizzes across Beginner, Intermediate, and Advanced levels.',
    highlights: '16 Unit III formulas · Worked examples · Graded MCQ practice & score summary',
    navLabel: 'Formula & Quiz Center',
  },
  {
    id: 'visual3d',
    number: '08',
    title: '3D Visualization',
    category: 'Visualization & AI',
    formula: 'z = f(x, y), (x, y) ∈ ℝ²',
    description:
      'Orbit interactive 3D wireframe and shaded surface meshes with adjustable elevation, azimuth, and mesh density.',
    highlights: 'Drag-to-orbit 3D mesh · Preset engineering surfaces · Gradient shading',
    navLabel: '3D Visualization',
  },
];

export interface FormulaEntry {
  id: string;
  category: Exclude<ModuleCategory, 'Reference'>;
  title: string;
  expression: string;
  description: string;
  targetModule: Exclude<StudioRoute, 'home' | 'about' | 'formulas'>;
}

export const FORMULA_LIBRARY: FormulaEntry[] = [
  {
    id: 'jacobian-2d',
    category: 'Partial Derivatives',
    title: '2D Jacobian Determinant',
    expression: 'J = (∂u/∂x)(∂v/∂y) − (∂u/∂y)(∂v/∂x)',
    description: 'Measures local oriented area scaling under the mapping (x, y) → (u, v).',
    targetModule: 'jacobian',
  },
  {
    id: 'polar-element',
    category: 'Partial Derivatives',
    title: 'Polar Coordinate Element',
    expression: 'dx dy = |∂(x, y)/∂(r, θ)| dr dθ = r dr dθ',
    description: 'Standard Jacobian factor r when integrating in polar coordinates.',
    targetModule: 'jacobian',
  },
  {
    id: 'func-dep',
    category: 'Partial Derivatives',
    title: 'Functional Dependence Test',
    expression: '∂(u, v) / ∂(x, y) = 0  ∀ (x, y) ∈ D',
    description: 'Vanishing Jacobian across a domain implies an implicit relation F(u, v) = 0 exists.',
    targetModule: 'dependence',
  },
  {
    id: 'total-diff',
    category: 'Partial Derivatives',
    title: 'Total Differential Approximation',
    expression: 'Δf ≈ df = (∂f/∂x)Δx + (∂f/∂y)Δy',
    description: 'First-order linear propagation of measurement tolerances in two variables.',
    targetModule: 'errors',
  },
  {
    id: 'monomial-error',
    category: 'Partial Derivatives',
    title: 'Product & Quotient Relative Error',
    expression: 'δ(xᵃyᵇ) / (xᵃyᵇ) ≈ |a|(δx/x) + |b|(δy/y)',
    description: 'Worst-case relative error bound for monomial engineering laws.',
    targetModule: 'errors',
  },
  {
    id: 'hessian-test',
    category: 'Optimization',
    title: 'Second Derivative Test (Hessian)',
    expression: 'D = r·t − s²,  r = fxx, s = fxy, t = fyy',
    description:
      'D > 0 and r > 0 gives a local minimum; D > 0 and r < 0 gives a local max; D < 0 is a saddle.',
    targetModule: 'extrema',
  },
  {
    id: 'lagrange-cond',
    category: 'Optimization',
    title: 'Lagrange Multiplier Condition',
    expression: '∇f(x, y) = λ ∇g(x, y),  g(x, y) = c',
    description: 'At constrained extrema, objective and constraint gradients align collinearly.',
    targetModule: 'lagrange',
  },
  {
    id: 'taylor-2d',
    category: 'Optimization',
    title: '2D Quadratic Taylor Expansion',
    expression: 'f(a+h, b+k) ≈ f + fx·h + fy·k + ½(fxx·h² + 2fxy·hk + fyy·k²)',
    description: 'Local quadratic surface model around (a, b) powering numerical optimization.',
    targetModule: 'extrema',
  },
  {
    id: 'directional-deriv',
    category: 'Partial Derivatives',
    title: 'Directional Derivative',
    expression: 'D_u f(x, y) = ∇f(x, y) · û = |∇f| cos(θ)',
    description: 'Steepest ascent occurs in the direction of the gradient vector ∇f.',
    targetModule: 'visual3d',
  },
  {
    id: 'spherical-vol',
    category: 'Visualization & AI',
    title: 'Spherical Volume Element',
    expression: 'dV = ρ² sin(φ) dρ dφ dθ',
    description: '3D Jacobian determinant for spherical coordinate transformations.',
    targetModule: 'visual3d',
  },
];

export interface TutorPromptPreset {
  topic: 'jacobian' | 'dependence' | 'errors' | 'extrema' | 'lagrange';
  question: string;
  mode: 'solution' | 'example' | 'formula' | 'hint';
  suggestedModule: Exclude<StudioRoute, 'home' | 'about' | 'formulas' | 'tutor'>;
  moduleLabel: string;
}

export const TUTOR_PROMPTS: TutorPromptPreset[] = [
  {
    topic: 'jacobian',
    mode: 'solution',
    question: 'Derive the Jacobian J = ∂(x, y)/∂(r, θ) for polar coordinates and verify J · J′ = 1.',
    suggestedModule: 'jacobian',
    moduleLabel: 'Jacobian Calculator',
  },
  {
    topic: 'jacobian',
    mode: 'example',
    question: 'If u = x² − y² and v = 2xy, compute ∂(u, v)/∂(x, y) step by step.',
    suggestedModule: 'jacobian',
    moduleLabel: 'Jacobian Calculator',
  },
  {
    topic: 'dependence',
    mode: 'solution',
    question: 'Test whether u = x + y and v = x² + 2xy + y² are functionally dependent and find the relation F(u, v) = 0.',
    suggestedModule: 'dependence',
    moduleLabel: 'Functional Dependence',
  },
  {
    topic: 'dependence',
    mode: 'formula',
    question: 'Why does det(J) ≡ 0 imply functional dependence between u(x, y) and v(x, y)?',
    suggestedModule: 'dependence',
    moduleLabel: 'Functional Dependence',
  },
  {
    topic: 'errors',
    mode: 'example',
    question: 'Compute the percentage error in Z = x²y³ when x has 1.5% error and y has 2% error.',
    suggestedModule: 'errors',
    moduleLabel: 'Errors and Approximations',
  },
  {
    topic: 'errors',
    mode: 'formula',
    question: 'Explain total differential approximation dz ≈ fx·Δx + fy·Δy and worst-case error bounds.',
    suggestedModule: 'errors',
    moduleLabel: 'Errors and Approximations',
  },
  {
    topic: 'extrema',
    mode: 'example',
    question: 'Find and classify all stationary points of f(x, y) = x³ + y³ − 3xy using the Hessian test D = rt − s².',
    suggestedModule: 'extrema',
    moduleLabel: 'Maxima and Minima',
  },
  {
    topic: 'extrema',
    mode: 'hint',
    question: 'Give me a hint to classify stationary points when D = rt − s² = 0 or D < 0.',
    suggestedModule: 'extrema',
    moduleLabel: 'Maxima and Minima',
  },
  {
    topic: 'lagrange',
    mode: 'solution',
    question: 'Maximize f(x, y) = xy subject to x + y = 10 (x ≥ 0, y ≥ 0) using Lagrange multipliers.',
    suggestedModule: 'lagrange',
    moduleLabel: 'Lagrange Multipliers',
  },
  {
    topic: 'lagrange',
    mode: 'example',
    question: 'Optimize f(x, y) = x² + y² subject to xy = 4 and explain why there is no global maximum.',
    suggestedModule: 'lagrange',
    moduleLabel: 'Lagrange Multipliers',
  },
];
