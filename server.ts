import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { handleTutorRequest, type TutorRequestBody } from './src/server/tutorService.ts';
import { verifyOwnerRequest } from './src/server/firebaseAuth.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const app = express();
app.use(express.json({ limit: '1mb' }));

app.post('/api/tutor', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const authCheck = await verifyOwnerRequest(req.headers.authorization);
  if (!authCheck.ok) {
    res.status(authCheck.status).json({ error: authCheck.error });
    return;
  }

  const payload = (req.body && typeof req.body === 'object' ? req.body : {}) as TutorRequestBody;
  const result = await handleTutorRequest(payload);
  res.status(result.status).json(result.body);
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(path.resolve(__dirname, 'dist'));

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MultiCalc AI Studio listening on http://localhost:${PORT}`);
  });
}

startServer();
