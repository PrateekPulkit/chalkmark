import { Router } from 'express';
import crypto from 'node:crypto';
import { z } from 'zod';
import { db } from './db.js';
import { hashPassword, verifyPassword, signToken, requireAuth, type AuthenticatedRequest } from './auth.js';
import {
  listPlaybooks,
  getPlaybookByIdOrSlug,
  createPlaybook,
  updatePlaybook,
  deletePlaybook,
  submitQuizAttempt,
  getCertificateById,
} from './playbookService.js';

export const apiRouter = Router();

const stepSchema = z.object({
  title: z.string().min(1),
  content: z.string().min(1),
  estimatedMinutes: z.number().int().min(1).max(120).optional(),
});

const questionSchema = z.object({
  question: z.string().min(1),
  options: z.array(z.string().min(1)).min(2).max(6),
  correctIndex: z.number().int().min(0),
  explanation: z.string().optional(),
});

const createPlaybookSchema = z.object({
  title: z.string().min(2).max(200),
  description: z.string().min(2).max(1000),
  category: z.string().min(1).max(80).optional(),
  passingScore: z.number().int().min(1).max(100).optional(),
  status: z.enum(['published', 'draft']).optional(),
  steps: z.array(stepSchema).min(1),
  quizQuestions: z.array(questionSchema).min(1),
});

const updatePlaybookSchema = createPlaybookSchema.partial();

apiRouter.get('/health', (_req, res) => {
  res.json({ ok: true, aiInside: false, service: 'Chalkmark' });
});

// Auth routes
apiRouter.post('/auth/login', (req, res) => {
  const { email, password } = req.body ?? {};
  if (!email || !password) {
    res.status(400).json({ error: 'Email and password are required' });
    return;
  }
  const user = db
    .prepare('SELECT id, email, name, password_hash, workspace_name FROM users WHERE email = ?')
    .get(String(email).trim().toLowerCase()) as Record<string, unknown> | undefined;

  if (!user || !verifyPassword(String(password), String(user.password_hash))) {
    res.status(401).json({ error: 'Invalid email or password' });
    return;
  }

  const token = signToken({
    userId: String(user.id),
    email: String(user.email),
    name: String(user.name),
  });

  res.json({
    token,
    user: {
      id: String(user.id),
      email: String(user.email),
      name: String(user.name),
      workspaceName: String(user.workspace_name),
    },
  });
});

apiRouter.post('/auth/register', (req, res) => {
  const schema = z.object({
    email: z.string().email(),
    password: z.string().min(6),
    name: z.string().min(2),
    workspaceName: z.string().min(2).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid registration details', details: parsed.error.flatten() });
    return;
  }

  const email = parsed.data.email.trim().toLowerCase();
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) {
    res.status(409).json({ error: 'An account with this email already exists' });
    return;
  }

  const id = `user-${crypto.randomBytes(4).toString('hex')}`;
  const now = new Date().toISOString();
  const workspaceName = parsed.data.workspaceName?.trim() || `${parsed.data.name.trim()}'s Team`;

  db.prepare(
    'INSERT INTO users (id, email, name, password_hash, workspace_name, created_at) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(id, email, parsed.data.name.trim(), hashPassword(parsed.data.password), workspaceName, now);

  const token = signToken({ userId: id, email, name: parsed.data.name.trim() });
  res.status(201).json({
    token,
    user: { id, email, name: parsed.data.name.trim(), workspaceName },
  });
});

apiRouter.get('/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
  const user = db
    .prepare('SELECT id, email, name, workspace_name FROM users WHERE id = ?')
    .get(req.user!.userId) as Record<string, unknown> | undefined;
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  res.json({
    user: {
      id: String(user.id),
      email: String(user.email),
      name: String(user.name),
      workspaceName: String(user.workspace_name),
    },
  });
});

// Manager Playbook CRUD
apiRouter.get('/playbooks', requireAuth, (req: AuthenticatedRequest, res) => {
  res.json({ playbooks: listPlaybooks(req.user!.userId) });
});

apiRouter.get('/playbooks/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const playbook = getPlaybookByIdOrSlug(String(req.params.id));
  if (!playbook) {
    res.status(404).json({ error: 'Playbook not found' });
    return;
  }
  res.json({ playbook });
});

apiRouter.post('/playbooks', requireAuth, (req: AuthenticatedRequest, res) => {
  const parsed = createPlaybookSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid playbook payload', details: parsed.error.flatten() });
    return;
  }
  const playbook = createPlaybook(req.user!.userId, {
    ...parsed.data,
    createdVia: 'web',
  });
  res.status(201).json({ playbook });
});

apiRouter.put('/playbooks/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const parsed = updatePlaybookSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid update payload', details: parsed.error.flatten() });
    return;
  }
  const updated = updatePlaybook(String(req.params.id), req.user!.userId, parsed.data);
  if (!updated) {
    res.status(404).json({ error: 'Playbook not found' });
    return;
  }
  res.json({ playbook: updated });
});

apiRouter.delete('/playbooks/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const ok = deletePlaybook(String(req.params.id), req.user!.userId);
  if (!ok) {
    res.status(404).json({ error: 'Playbook not found' });
    return;
  }
  res.json({ deleted: true });
});

// Public Learner Portal endpoints (no auth required — real employees/team members use these!)
apiRouter.get('/public/playbooks/:slug', (req, res) => {
  const playbook = getPlaybookByIdOrSlug(String(req.params.slug));
  if (!playbook || playbook.status !== 'published') {
    res.status(404).json({ error: 'Published playbook not found' });
    return;
  }
  // Strip correctIndex & explanations before quiz submission
  res.json({
    playbook: {
      id: playbook.id,
      slug: playbook.slug,
      title: playbook.title,
      description: playbook.description,
      category: playbook.category,
      passingScore: playbook.passingScore,
      steps: playbook.steps,
      quizQuestions: playbook.quizQuestions.map((q) => ({
        id: q.id,
        questionOrder: q.questionOrder,
        question: q.question,
        options: q.options,
      })),
    },
  });
});

apiRouter.post('/public/playbooks/:slug/submit', (req, res) => {
  const schema = z.object({
    learnerName: z.string().min(1).max(120),
    learnerEmail: z.string().email(),
    answers: z.array(z.number().int()),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter your name, valid email, and answer all questions.' });
    return;
  }
  const result = submitQuizAttempt(
    String(req.params.slug),
    parsed.data.learnerName,
    parsed.data.learnerEmail,
    parsed.data.answers
  );
  if (!result) {
    res.status(404).json({ error: 'Published playbook not found' });
    return;
  }
  res.status(201).json({ result });
});

apiRouter.get('/public/certificates/:certId', (req, res) => {
  const cert = getCertificateById(String(req.params.certId));
  if (!cert) {
    res.status(404).json({ error: 'Certificate not found' });
    return;
  }
  res.json({ certificate: cert });
});
