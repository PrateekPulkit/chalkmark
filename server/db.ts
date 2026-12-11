import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { hashPassword } from './auth.js';

const dbPath = process.env.DATABASE_PATH || path.join(process.cwd(), 'data', 'chalkmark.db');
fs.mkdirSync(path.dirname(dbPath), { recursive: true });

export const db = new DatabaseSync(dbPath);
db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA journal_mode = WAL;');

export function initDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      workspace_name TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS playbooks (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Operations',
      passing_score INTEGER NOT NULL DEFAULT 80,
      status TEXT NOT NULL DEFAULT 'published',
      created_via TEXT NOT NULL DEFAULT 'web',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS playbook_steps (
      id TEXT PRIMARY KEY,
      playbook_id TEXT NOT NULL REFERENCES playbooks(id) ON DELETE CASCADE,
      step_order INTEGER NOT NULL,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      estimated_minutes INTEGER NOT NULL DEFAULT 3
    );

    CREATE TABLE IF NOT EXISTS quiz_questions (
      id TEXT PRIMARY KEY,
      playbook_id TEXT NOT NULL REFERENCES playbooks(id) ON DELETE CASCADE,
      question_order INTEGER NOT NULL,
      question TEXT NOT NULL,
      options_json TEXT NOT NULL,
      correct_index INTEGER NOT NULL,
      explanation TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS completions (
      id TEXT PRIMARY KEY,
      playbook_id TEXT NOT NULL REFERENCES playbooks(id) ON DELETE CASCADE,
      learner_name TEXT NOT NULL,
      learner_email TEXT NOT NULL,
      score INTEGER NOT NULL,
      correct_count INTEGER NOT NULL,
      total_questions INTEGER NOT NULL,
      passed INTEGER NOT NULL,
      answers_json TEXT NOT NULL,
      certificate_id TEXT UNIQUE,
      completed_at TEXT NOT NULL
    );
  `);

  seedDemoData();
}

export function slugify(text: string): string {
  const base = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'playbook';
  const suffix = crypto.randomBytes(2).toString('hex');
  return `${base}-${suffix}`;
}

interface SeedPlaybook {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  passingScore: number;
  status: 'published' | 'draft';
  createdVia: 'mcp' | 'web';
  steps: Array<{ title: string; content: string; estimatedMinutes: number }>;
  questions: Array<{
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }>;
  completions: Array<{
    name: string;
    email: string;
    score: number;
    correct: number;
    total: number;
    passed: number;
    cert: string | null;
    answers: number[];
  }>;
}

function ensureSeedPlaybook(userId: string, now: string, pb: SeedPlaybook): void {
  const exists = db.prepare('SELECT id FROM playbooks WHERE id = ?').get(pb.id) as { id: string } | undefined;
  if (exists) return;

  db.prepare(
    `INSERT INTO playbooks (id, slug, user_id, title, description, category, passing_score, status, created_via, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    pb.id,
    pb.slug,
    userId,
    pb.title,
    pb.description,
    pb.category,
    pb.passingScore,
    pb.status,
    pb.createdVia,
    now,
    now
  );

  const stepStmt = db.prepare(
    'INSERT INTO playbook_steps (id, playbook_id, step_order, title, content, estimated_minutes) VALUES (?, ?, ?, ?, ?, ?)'
  );
  pb.steps.forEach((step, idx) => {
    stepStmt.run(crypto.randomUUID(), pb.id, idx + 1, step.title, step.content, step.estimatedMinutes);
  });

  const qStmt = db.prepare(
    'INSERT INTO quiz_questions (id, playbook_id, question_order, question, options_json, correct_index, explanation) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );
  pb.questions.forEach((q, idx) => {
    qStmt.run(crypto.randomUUID(), pb.id, idx + 1, q.question, JSON.stringify(q.options), q.correctIndex, q.explanation);
  });

  const compStmt = db.prepare(
    `INSERT INTO completions (id, playbook_id, learner_name, learner_email, score, correct_count, total_questions, passed, answers_json, certificate_id, completed_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  pb.completions.forEach((c) => {
    compStmt.run(
      crypto.randomUUID(),
      pb.id,
      c.name,
      c.email,
      c.score,
      c.correct,
      c.total,
      c.passed,
      JSON.stringify(c.answers),
      c.cert,
      now
    );
  });
}

function seedDemoData(): void {
  const now = new Date().toISOString();
  const demoEmail = 'demo@chalkmark.app';
  const existingUser = db.prepare('SELECT id FROM users WHERE email = ?').get(demoEmail) as
    | { id: string }
    | undefined;

  const userId = existingUser?.id || 'user-demo-volopay';
  if (!existingUser) {
    db.prepare(
      'INSERT INTO users (id, email, name, password_hash, workspace_name, created_at) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(userId, demoEmail, 'Maya Lin (Ops Lead)', hashPassword('volopay2026'), 'Acme Ops Team', now);
  }

  const seedPlaybooks: SeedPlaybook[] = [
    {
      id: 'pb-refund-sop',
      slug: 'customer-refund-escalation-sop',
      title: 'Customer Refund & Escalation SOP',
      description:
        'Standard operating procedure for support specialists handling refund requests, SLA tiers, and fraud escalations.',
      category: 'Customer Support',
      passingScore: 80,
      status: 'published',
      createdVia: 'mcp',
      steps: [
        {
          title: '1. Verify Account & Transaction Eligibility',
          content:
            'Confirm the customer email matches the billing owner on file. Check transaction age:\n- Under 14 days: Eligible for instant self-serve or Tier-1 approval.\n- 15 to 30 days: Requires manager sign-off and usage check.\n- Over 30 days: Non-refundable unless a documented outage occurred.',
          estimatedMinutes: 3,
        },
        {
          title: '2. Check Fraud & Chargeback Signals',
          content:
            'Before issuing any refund over $250, inspect the Risk tab:\n- Verify no open Stripe dispute/chargeback exists (issuing a refund on an active dispute causes double-debit!).\n- Confirm IP country matches billing country or prior verified logins.',
          estimatedMinutes: 4,
        },
        {
          title: '3. Execute Refund & Log Reason Code',
          content:
            'Process the refund in the billing console and select one of the standardized reason codes (`duplicate_charge`, `service_outage`, `accidental_renewal`, `other`). Send the confirmation macro within 2 hours of approval.',
          estimatedMinutes: 2,
        },
      ],
      questions: [
        {
          question:
            'What is the maximum transaction age for a Tier-1 support specialist to approve a refund without manager sign-off?',
          options: ['7 days', '14 days', '30 days', '60 days'],
          correctIndex: 1,
          explanation: 'Transactions under 14 days are eligible for Tier-1 approval; 15-30 days require manager sign-off.',
        },
        {
          question: 'What must you check before issuing a refund on an account with an open Stripe dispute?',
          options: [
            'Issue the refund immediately to close the ticket',
            'Ask the customer for a new credit card',
            'Do NOT issue a manual refund if a dispute/chargeback is already open',
            'Wait 90 days and then refund',
          ],
          correctIndex: 2,
          explanation: 'Issuing a manual refund while a Stripe dispute is active can result in a double-debit.',
        },
        {
          question: 'Within how many hours should the confirmation macro be sent after refund approval?',
          options: ['30 minutes', '2 hours', '24 hours', '48 hours'],
          correctIndex: 1,
          explanation: 'Our SLA requires sending the confirmation macro within 2 hours of approval.',
        },
      ],
      completions: [
        { name: 'Jordan Lee', email: 'jordan@acme.io', score: 100, correct: 3, total: 3, passed: 1, cert: 'CERT-9A41F2', answers: [1, 2, 1] },
        { name: 'Priya Nair', email: 'priya@acme.io', score: 100, correct: 3, total: 3, passed: 1, cert: 'CERT-7C18E0', answers: [1, 2, 1] },
        { name: 'Samir Patel', email: 'samir@acme.io', score: 67, correct: 2, total: 3, passed: 0, cert: null, answers: [1, 0, 1] },
      ],
    },
    {
      id: 'pb-eng-security-sop',
      slug: 'new-engineer-security-onboarding',
      title: 'New Engineer Security & Access Onboarding',
      description:
        'Day-1 security checklist covering SSO/MFA enrollment, secrets management, and production incident escalation.',
      category: 'Engineering',
      passingScore: 80,
      status: 'published',
      createdVia: 'mcp',
      steps: [
        {
          title: '1. Enable Hardware MFA & SSO',
          content:
            'Enroll your YubiKey or hardware passkey in Okta within 24 hours of onboarding. SMS-based 2FA is disabled for all engineering accounts.',
          estimatedMinutes: 4,
        },
        {
          title: '2. Secrets & Environment Variables Policy',
          content:
            'Never commit `.env` files, API keys, or service-account JSONs to Git. All production secrets must be fetched from 1Password CLI or AWS Secrets Manager.',
          estimatedMinutes: 3,
        },
        {
          title: '3. Production Incident Escalation',
          content:
            'If a P1 alert fires in PagerDuty, acknowledge within 5 minutes, open a `#inc-YYYYMMDD` Slack channel, and page the on-call Engineering Manager if unresolved after 15 minutes.',
          estimatedMinutes: 3,
        },
      ],
      questions: [
        {
          question: 'Which MFA method is required for all engineering Okta accounts?',
          options: ['SMS text codes', 'Hardware key / passkey', 'Email magic links', 'No MFA needed'],
          correctIndex: 1,
          explanation: 'SMS 2FA is disabled; engineers must enroll a hardware key or passkey.',
        },
        {
          question: 'Where should production API keys and secrets be stored?',
          options: [
            'Committed in a private .env file',
            'Shared in Slack DMs',
            '1Password CLI or AWS Secrets Manager',
            'Hardcoded in config.ts',
          ],
          correctIndex: 2,
          explanation: 'Secrets must never be committed to Git and belong in 1Password CLI or AWS Secrets Manager.',
        },
        {
          question: 'How quickly must a P1 PagerDuty alert be acknowledged?',
          options: ['Within 5 minutes', 'Within 30 minutes', 'Within 2 hours', 'Next business day'],
          correctIndex: 0,
          explanation: 'Our P1 SLA requires acknowledging alerts within 5 minutes.',
        },
      ],
      completions: [
        { name: 'Elena Rostova', email: 'elena@acme.io', score: 100, correct: 3, total: 3, passed: 1, cert: 'CERT-4B20D1', answers: [1, 2, 0] },
        { name: 'Devon Brooks', email: 'devon@acme.io', score: 100, correct: 3, total: 3, passed: 1, cert: 'CERT-8E33A9', answers: [1, 2, 0] },
      ],
    },
    {
      id: 'pb-remote-expense-sop',
      slug: 'remote-expense-reimbursement-policy',
      title: 'Remote Expense & Travel Reimbursement Policy',
      description:
        'Clear guidelines for home internet stipends, office equipment pre-approvals, and monthly receipt submission SLAs.',
      category: 'Finance',
      passingScore: 80,
      status: 'published',
      createdVia: 'mcp',
      steps: [
        {
          title: '1. Monthly Stipends & Limits',
          content:
            'Full-time remote employees can expense up to $50/month for home internet and up to $100/quarter for ergonomic office supplies without prior approval.',
          estimatedMinutes: 2,
        },
        {
          title: '2. Equipment Pre-Approval Threshold',
          content:
            'Any single hardware or furniture purchase over $250 requires written manager approval in `#finance-approvals` before purchasing.',
          estimatedMinutes: 2,
        },
        {
          title: '3. 14-Day Receipt Submission SLA',
          content:
            'Upload itemized PDF receipts in Volopay within 14 days of the transaction date. Credit card summary screenshots without line items cannot be reimbursed.',
          estimatedMinutes: 3,
        },
      ],
      questions: [
        {
          question: 'What is the monthly reimbursement limit for home internet?',
          options: ['$25/month', '$50/month', '$100/month', 'Unlimited'],
          correctIndex: 1,
          explanation: 'Employees may expense up to $50/month for home internet.',
        },
        {
          question: 'At what purchase amount is manager pre-approval required?',
          options: ['Over $50', 'Over $100', 'Over $250', 'Over $1,000'],
          correctIndex: 2,
          explanation: 'Equipment purchases over $250 require manager approval before buying.',
        },
        {
          question: 'Within how many days must itemized receipts be uploaded?',
          options: ['7 days', '14 days', '30 days', '60 days'],
          correctIndex: 1,
          explanation: 'Receipts must be uploaded within 14 days of purchase.',
        },
      ],
      completions: [
        { name: 'Marcus Chen', email: 'marcus@acme.io', score: 100, correct: 3, total: 3, passed: 1, cert: 'CERT-2F91C4', answers: [1, 2, 1] },
        { name: 'Nina Alvarez', email: 'nina@acme.io', score: 67, correct: 2, total: 3, passed: 0, cert: null, answers: [1, 1, 1] },
      ],
    },
    {
      id: 'pb-sales-handoff-sop',
      slug: 'enterprise-sales-discovery-handoff',
      title: 'Enterprise Sales Discovery & CS Handoff',
      description:
        'Deal qualification checklist, security questionnaire routing, and post-close Customer Success handoff protocol.',
      category: 'Sales',
      passingScore: 80,
      status: 'published',
      createdVia: 'web',
      steps: [
        {
          title: '1. Complete MEDDPICC Qualification',
          content:
            'Before moving an opportunity to Stage 3 (Technical Evaluation), log Metrics, Economic Buyer, Decision Criteria, and Paper Process in the CRM.',
          estimatedMinutes: 4,
        },
        {
          title: '2. Route Security Questionnaires',
          content:
            'Send all SOC-2 and SIG Lite requests through the `#sec-reviews` queue with the target close date. Never fill out compliance answers from memory.',
          estimatedMinutes: 3,
        },
        {
          title: '3. 48-Hour CS Handoff Brief',
          content:
            'Within 48 hours of Closed-Won, host a 20-minute handoff call with the assigned Customer Success Manager and attach the kickoff goals doc.',
          estimatedMinutes: 3,
        },
      ],
      questions: [
        {
          question: 'When must MEDDPICC fields be logged in the CRM?',
          options: [
            'After the deal is Closed-Won',
            'Before moving to Stage 3 (Technical Evaluation)',
            'Only for deals under $5,000',
            'At the end of the quarter',
          ],
          correctIndex: 1,
          explanation: 'MEDDPICC qualification is required before advancing a deal to Stage 3.',
        },
        {
          question: 'Within how many hours of Closed-Won should the CS handoff call be scheduled?',
          options: ['12 hours', '48 hours', '14 days', '30 days'],
          correctIndex: 1,
          explanation: 'Account Executives must complete the CS handoff within 48 hours of Closed-Won.',
        },
      ],
      completions: [
        { name: 'Taylor Kim', email: 'taylor@acme.io', score: 100, correct: 2, total: 2, passed: 1, cert: 'CERT-6D52B8', answers: [1, 1] },
      ],
    },
  ];

  seedPlaybooks.forEach((pb) => ensureSeedPlaybook(userId, now, pb));
}
