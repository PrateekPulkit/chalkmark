import crypto from 'node:crypto';
import { db, slugify } from './db.js';

export interface StepInput {
  title: string;
  content: string;
  estimatedMinutes?: number;
}

export interface QuestionInput {
  question: string;
  options: string[];
  correctIndex: number;
  explanation?: string;
}

export interface CreatePlaybookInput {
  title: string;
  description: string;
  category?: string;
  passingScore?: number;
  status?: 'published' | 'draft';
  createdVia?: 'mcp' | 'web';
  steps: StepInput[];
  quizQuestions: QuestionInput[];
}

export interface UpdatePlaybookInput {
  title?: string;
  description?: string;
  category?: string;
  passingScore?: number;
  status?: 'published' | 'draft';
  steps?: StepInput[];
  quizQuestions?: QuestionInput[];
}

export interface PlaybookSummary {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  passingScore: number;
  status: 'published' | 'draft';
  createdVia: 'mcp' | 'web';
  createdAt: string;
  updatedAt: string;
  stepCount: number;
  questionCount: number;
  completionCount: number;
  passCount: number;
  passRate: number;
}

export interface PlaybookDetail extends PlaybookSummary {
  steps: Array<{
    id: string;
    stepOrder: number;
    title: string;
    content: string;
    estimatedMinutes: number;
  }>;
  quizQuestions: Array<{
    id: string;
    questionOrder: number;
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }>;
  completions: Array<{
    id: string;
    learnerName: string;
    learnerEmail: string;
    score: number;
    correctCount: number;
    totalQuestions: number;
    passed: boolean;
    certificateId: string | null;
    completedAt: string;
  }>;
}

function runInTransaction<T>(fn: () => T): T {
  db.exec('BEGIN');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

export function listPlaybooks(userId?: string): PlaybookSummary[] {
  const rows = (
    userId
      ? db.prepare('SELECT * FROM playbooks WHERE user_id = ? ORDER BY updated_at DESC').all(userId)
      : db.prepare('SELECT * FROM playbooks ORDER BY updated_at DESC').all()
  ) as Array<Record<string, unknown>>;

  return rows.map((row) => buildSummary(row));
}

function buildSummary(row: Record<string, unknown>): PlaybookSummary {
  const id = String(row.id);
  const stepCount = Number(
    (db.prepare('SELECT COUNT(*) as c FROM playbook_steps WHERE playbook_id = ?').get(id) as { c: number }).c
  );
  const questionCount = Number(
    (db.prepare('SELECT COUNT(*) as c FROM quiz_questions WHERE playbook_id = ?').get(id) as { c: number }).c
  );
  const compRow = db
    .prepare('SELECT COUNT(*) as total, COALESCE(SUM(passed), 0) as passed FROM completions WHERE playbook_id = ?')
    .get(id) as { total: number; passed: number };

  const completionCount = Number(compRow.total);
  const passCount = Number(compRow.passed);

  return {
    id,
    slug: String(row.slug),
    title: String(row.title),
    description: String(row.description),
    category: String(row.category),
    passingScore: Number(row.passing_score),
    status: (row.status as 'published' | 'draft') || 'published',
    createdVia: (row.created_via as 'mcp' | 'web') || 'web',
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    stepCount,
    questionCount,
    completionCount,
    passCount,
    passRate: completionCount > 0 ? Math.round((passCount / completionCount) * 100) : 0,
  };
}

export function getPlaybookByIdOrSlug(idOrSlug: string): PlaybookDetail | null {
  const row = db
    .prepare('SELECT * FROM playbooks WHERE id = ? OR slug = ?')
    .get(idOrSlug, idOrSlug) as Record<string, unknown> | undefined;

  if (!row) return null;

  const summary = buildSummary(row);
  const steps = (
    db
      .prepare('SELECT * FROM playbook_steps WHERE playbook_id = ? ORDER BY step_order ASC')
      .all(summary.id) as Array<Record<string, unknown>>
  ).map((s) => ({
    id: String(s.id),
    stepOrder: Number(s.step_order),
    title: String(s.title),
    content: String(s.content),
    estimatedMinutes: Number(s.estimated_minutes),
  }));

  const quizQuestions = (
    db
      .prepare('SELECT * FROM quiz_questions WHERE playbook_id = ? ORDER BY question_order ASC')
      .all(summary.id) as Array<Record<string, unknown>>
  ).map((q) => ({
    id: String(q.id),
    questionOrder: Number(q.question_order),
    question: String(q.question),
    options: JSON.parse(String(q.options_json)) as string[],
    correctIndex: Number(q.correct_index),
    explanation: String(q.explanation || ''),
  }));

  const completions = (
    db
      .prepare('SELECT * FROM completions WHERE playbook_id = ? ORDER BY completed_at DESC')
      .all(summary.id) as Array<Record<string, unknown>>
  ).map((c) => ({
    id: String(c.id),
    learnerName: String(c.learner_name),
    learnerEmail: String(c.learner_email),
    score: Number(c.score),
    correctCount: Number(c.correct_count),
    totalQuestions: Number(c.total_questions),
    passed: Boolean(c.passed),
    certificateId: c.certificate_id ? String(c.certificate_id) : null,
    completedAt: String(c.completed_at),
  }));

  return { ...summary, steps, quizQuestions, completions };
}

function insertStepsAndQuestions(
  playbookId: string,
  steps?: StepInput[],
  quizQuestions?: QuestionInput[]
): void {
  if (steps) {
    db.prepare('DELETE FROM playbook_steps WHERE playbook_id = ?').run(playbookId);
    const stmt = db.prepare(
      'INSERT INTO playbook_steps (id, playbook_id, step_order, title, content, estimated_minutes) VALUES (?, ?, ?, ?, ?, ?)'
    );
    steps.forEach((step, idx) => {
      stmt.run(
        crypto.randomUUID(),
        playbookId,
        idx + 1,
        step.title,
        step.content,
        step.estimatedMinutes ?? 3
      );
    });
  }

  if (quizQuestions) {
    db.prepare('DELETE FROM quiz_questions WHERE playbook_id = ?').run(playbookId);
    const stmt = db.prepare(
      'INSERT INTO quiz_questions (id, playbook_id, question_order, question, options_json, correct_index, explanation) VALUES (?, ?, ?, ?, ?, ?, ?)'
    );
    quizQuestions.forEach((q, idx) => {
      const safeIndex = Math.max(0, Math.min(q.correctIndex, Math.max(0, q.options.length - 1)));
      stmt.run(
        crypto.randomUUID(),
        playbookId,
        idx + 1,
        q.question,
        JSON.stringify(q.options),
        safeIndex,
        q.explanation ?? ''
      );
    });
  }
}

export function createPlaybook(userId: string, input: CreatePlaybookInput): PlaybookDetail {
  const id = `pb-${crypto.randomBytes(4).toString('hex')}`;
  const slug = slugify(input.title);
  const now = new Date().toISOString();

  runInTransaction(() => {
    db.prepare(
      `INSERT INTO playbooks (id, slug, user_id, title, description, category, passing_score, status, created_via, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      slug,
      userId,
      input.title,
      input.description,
      input.category || 'Operations',
      input.passingScore ?? 80,
      input.status || 'published',
      input.createdVia || 'web',
      now,
      now
    );
    insertStepsAndQuestions(id, input.steps, input.quizQuestions);
  });

  return getPlaybookByIdOrSlug(id)!;
}

export function updatePlaybook(
  idOrSlug: string,
  userId: string,
  input: UpdatePlaybookInput
): PlaybookDetail | null {
  const existing = db
    .prepare('SELECT * FROM playbooks WHERE (id = ? OR slug = ?) AND user_id = ?')
    .get(idOrSlug, idOrSlug, userId) as Record<string, unknown> | undefined;

  if (!existing) return null;
  const id = String(existing.id);
  const now = new Date().toISOString();

  runInTransaction(() => {
    db.prepare(
      `UPDATE playbooks
       SET title = ?, description = ?, category = ?, passing_score = ?, status = ?, updated_at = ?
       WHERE id = ?`
    ).run(
      input.title ?? String(existing.title),
      input.description ?? String(existing.description),
      input.category ?? String(existing.category),
      input.passingScore ?? Number(existing.passing_score),
      input.status ?? String(existing.status),
      now,
      id
    );
    insertStepsAndQuestions(id, input.steps, input.quizQuestions);
  });

  return getPlaybookByIdOrSlug(id);
}

export function deletePlaybook(idOrSlug: string, userId: string): boolean {
  const res = db
    .prepare('DELETE FROM playbooks WHERE (id = ? OR slug = ?) AND user_id = ?')
    .run(idOrSlug, idOrSlug, userId);
  return res.changes > 0;
}

export function submitQuizAttempt(
  idOrSlug: string,
  learnerName: string,
  learnerEmail: string,
  answers: number[]
) {
  const playbook = getPlaybookByIdOrSlug(idOrSlug);
  if (!playbook || playbook.status !== 'published') return null;

  const totalQuestions = playbook.quizQuestions.length;
  let correctCount = 0;

  const breakdown = playbook.quizQuestions.map((q, idx) => {
    const selected = typeof answers[idx] === 'number' ? answers[idx] : -1;
    const isCorrect = selected === q.correctIndex;
    if (isCorrect) correctCount += 1;
    return {
      questionId: q.id,
      question: q.question,
      selectedIndex: selected,
      correctIndex: q.correctIndex,
      isCorrect,
      explanation: q.explanation,
    };
  });

  const score = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 100;
  const passed = score >= playbook.passingScore;
  const certificateId = passed ? `CERT-${crypto.randomBytes(3).toString('hex').toUpperCase()}` : null;
  const completedAt = new Date().toISOString();
  const completionId = crypto.randomUUID();

  db.prepare(
    `INSERT INTO completions (id, playbook_id, learner_name, learner_email, score, correct_count, total_questions, passed, answers_json, certificate_id, completed_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    completionId,
    playbook.id,
    learnerName.trim(),
    learnerEmail.trim().toLowerCase(),
    score,
    correctCount,
    totalQuestions,
    passed ? 1 : 0,
    JSON.stringify(answers),
    certificateId,
    completedAt
  );

  return {
    completionId,
    playbookId: playbook.id,
    playbookTitle: playbook.title,
    learnerName: learnerName.trim(),
    learnerEmail: learnerEmail.trim().toLowerCase(),
    score,
    passingScore: playbook.passingScore,
    correctCount,
    totalQuestions,
    passed,
    certificateId,
    completedAt,
    breakdown,
  };
}

export function getCertificateById(certId: string) {
  const row = db
    .prepare(
      `SELECT c.*, p.title as playbook_title, p.slug as playbook_slug, p.category as playbook_category, u.workspace_name
       FROM completions c
       JOIN playbooks p ON p.id = c.playbook_id
       JOIN users u ON u.id = p.user_id
       WHERE c.certificate_id = ?`
    )
    .get(certId) as Record<string, unknown> | undefined;

  if (!row) return null;
  return {
    certificateId: String(row.certificate_id),
    learnerName: String(row.learner_name),
    learnerEmail: String(row.learner_email),
    score: Number(row.score),
    correctCount: Number(row.correct_count),
    totalQuestions: Number(row.total_questions),
    completedAt: String(row.completed_at),
    playbookTitle: String(row.playbook_title),
    playbookSlug: String(row.playbook_slug),
    playbookCategory: String(row.playbook_category),
    workspaceName: String(row.workspace_name),
  };
}
