# MultiCalc AI – Smart Engineering Mathematics Laboratory

A public, responsive B.Tech Semester 1 Unit III multivariable calculus web application with 8 interactive modules:

- **01 · Jacobian Calculator**: Symbolic partials, 2×2 matrix, determinant evaluation, and live unit-square warp visualization.
- **02 · Functional Dependence**: Multi-point Jacobian scan and dependence relation classification (`v = k·u`, `v = k·u²`, `v - u = c`, `u² + v² = c`).
- **03 · Errors and Approximations**: Total differential `dz = fx·dx + fy·dy`, linear approximation vs exact error breakdown.
- **04 · Maxima and Minima**: Multi-start stationary point finder, Hessian discriminant `D = fxx·fyy − (fxy)²`, and interactive 3D surface plot.
- **05 · Lagrange Multipliers**: Constrained optimization `∇f = λ∇g`, Bordered Hessian classification, domain assessment, 3D surface + constraint curve, and 2D contour plot.
- **06 · AI Math Tutor**: Server-side Gemini Unit III tutor (`/api/tutor`) with step-by-step derivations, hints, and worked examples.
- **07 · Formula Library & Quiz Center**: Searchable Unit III formulas, worked examples, and Beginner/Intermediate/Advanced MCQ quizzes with score summaries.
- **08 · 3D Visualization**: Interactive 3D surface plotter with drag/touch orbit, pinch-to-zoom, and presets.

## Architecture & Owner-Only Private Mode

- **Private Access Gate**: Currently locked strictly to the authorized owner Google account (`battulatharv1@gmail.com`) via Firebase Authentication (Google Sign-In). All calculators, 3D visualizations, formulas, quizzes, and navigation remain hidden until the owner signs in.
- **Server-Side Verification**: `POST /api/tutor` (both `server.ts` and `netlify/functions/tutor.ts`) cryptographically verifies the caller's Firebase ID token and requires a verified owner email before invoking Gemini.
- **Database Rules**: `firestore.rules` uses a default-deny posture restricting all reads/writes strictly to the verified owner email.
- **Secure API Boundary**: `GEMINI_API_KEY` stays strictly on the server and is never exposed in frontend code.

## Local Development

```bash
npm install
cp .env.example .env
# Optional: set GEMINI_API_KEY in .env for Module 06 AI Tutor
npm run dev
```

Run tests and production checks:

```bash
npm test
npm run lint
npm run build
```

## Deploying via GitHub & Netlify

1. Push this repository to GitHub (never commit `.env`; `.gitignore` excludes `.env*`).
2. In Netlify, choose **Add new site → Import an existing project** and select your GitHub repository.
3. Netlify reads `netlify.toml` automatically:
   - **Build command**: `npm run build`
   - **Publish directory**: `dist`
   - **Functions directory**: `netlify/functions`
4. *(Optional for Module 06 AI Tutor)* In Netlify **Site configuration → Environment variables**, add `GEMINI_API_KEY` with your Gemini API key, then trigger a deploy.
5. Add your live Netlify domain under **Firebase Console → Authentication → Settings → Authorized domains** so Google Sign-In works on your custom URL.
