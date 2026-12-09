import express from 'express';
import { fileURLToPath } from 'node:url';
import { validateFeedback } from '../shared/validation.js';

const root = (dir) => fileURLToPath(new URL(`../${dir}/`, import.meta.url));

/**
 * Builds the Express app. The repository is injected so tests can use an in-memory database.
 * @param {{ repo: ReturnType<import('./db.js').openDatabase> }} deps
 */
export function createApp({ repo }) {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '20kb' }));

  app.use(express.static(root('public'), { extensions: ['html'] }));
  app.use('/shared', express.static(root('shared')));

  app.get('/api/subjects', (req, res) => {
    res.json(repo.listSubjects());
  });

  app.post('/api/feedback', (req, res) => {
    const { valid, errors, value } = validateFeedback(req.body);
    if (!errors.subjectId && !repo.getSubject(value.subjectId)) {
      errors.subjectId = 'Valitud õppeaine ei ole sobiv.';
    }
    if (!valid || errors.subjectId) {
      return res.status(400).json({ error: 'Tagasiside sisaldab vigu.', errors });
    }
    res.status(201).json(repo.addFeedback(value));
  });

  app.get('/api/feedback', (req, res) => {
    const { subjectId } = req.query;
    if (subjectId !== undefined && !/^\d+$/.test(String(subjectId))) {
      return res.status(400).json({ error: 'subjectId peab olema positiivne täisarv.' });
    }
    res.json(repo.listFeedback(subjectId ? Number(subjectId) : undefined));
  });

  app.get('/api/stats', (req, res) => {
    res.json(repo.stats());
  });

  app.use('/api', (req, res) => {
    res.status(404).json({ error: 'Sellist API aadressi ei ole.' });
  });

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Päringu sisu ei ole korrektne JSON.' });
    }
    if (err.type === 'entity.too.large') {
      return res.status(413).json({ error: 'Päring on liiga suur.' });
    }
    console.error(err);
    res.status(500).json({ error: 'Serveris tekkis viga. Proovi hiljem uuesti.' });
  });

  return app;
}
