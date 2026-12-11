import type { Express, Request, Response } from 'express';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { z } from 'zod';
import { db } from './db.js';
import {
  listPlaybooks,
  getPlaybookByIdOrSlug,
  createPlaybook,
  updatePlaybook,
} from './playbookService.js';

function resolveUserId(req: Request): string {
  const emailParam = typeof req.query.email === 'string' ? req.query.email.trim().toLowerCase() : null;
  if (emailParam) {
    const row = db.prepare('SELECT id FROM users WHERE email = ?').get(emailParam) as { id: string } | undefined;
    if (row) return row.id;
  }
  const demo = db.prepare('SELECT id FROM users WHERE email = ?').get('demo@chalkmark.app') as
    | { id: string }
    | undefined;
  if (demo) return demo.id;
  const anyUser = db.prepare('SELECT id FROM users LIMIT 1').get() as { id: string } | undefined;
  return anyUser?.id || 'user-demo-volopay';
}

function getBaseUrl(req: Request): string {
  const proto = (req.headers['x-forwarded-proto'] as string) || req.protocol || 'http';
  const host = (req.headers['x-forwarded-host'] as string) || req.get('host') || 'localhost:3001';
  return `${proto}://${host}`;
}

function createMcpServerInstance(userId: string, baseUrl: string): McpServer {
  const server = new McpServer({
    name: 'Chalkmark',
    version: '1.0.0',
  });

  server.tool(
    'create_playbook',
    'Create a new interactive SOP & Team Training Quiz playbook in Chalkmark from structured steps and quiz questions.',
    {
      title: z.string().min(2).describe('Clear title of the SOP or training playbook'),
      description: z.string().min(2).describe('Short summary of what this playbook teaches and who it is for'),
      category: z.string().optional().default('Operations').describe('Department or category, e.g. Customer Support, Engineering, HR, Sales'),
      passingScore: z.number().int().min(1).max(100).optional().default(80).describe('Minimum percentage score (1-100) required to pass and earn a certificate'),
      status: z.enum(['published', 'draft']).optional().default('published').describe('Whether the playbook is immediately live for learners'),
      steps: z
        .array(
          z.object({
            title: z.string().min(1).describe('Step heading, e.g. "1. Verify Account Eligibility"'),
            content: z.string().min(1).describe('Detailed SOP instructions, rules, or checklist in plain text or markdown'),
            estimatedMinutes: z.number().int().min(1).max(120).optional().default(3),
          })
        )
        .min(1)
        .describe('Ordered list of SOP training steps'),
      quizQuestions: z
        .array(
          z.object({
            question: z.string().min(1).describe('Multiple-choice certification question'),
            options: z.array(z.string().min(1)).min(2).max(6).describe('Answer choices'),
            correctIndex: z.number().int().min(0).describe('0-based index of the correct option'),
            explanation: z.string().optional().default('').describe('Why this answer is correct, shown to learners after submission'),
          })
        )
        .min(1)
        .describe('Certification quiz questions to test comprehension'),
    },
    async (args) => {
      const playbook = createPlaybook(userId, {
        ...args,
        createdVia: 'mcp',
      });
      const liveUrl = `${baseUrl}/p/${playbook.slug}`;
      const editUrl = `${baseUrl}/playbooks/${playbook.id}/edit`;

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                message: `Created playbook "${playbook.title}" (${playbook.steps.length} steps, ${playbook.quizQuestions.length} quiz questions).`,
                id: playbook.id,
                slug: playbook.slug,
                status: playbook.status,
                liveLearnerUrl: liveUrl,
                managerEditorUrl: editUrl,
              },
              null,
              2
            ),
          },
        ],
      };
    }
  );

  server.tool(
    'list_playbooks',
    'List all SOP training playbooks in the Chalkmark workspace with completion counts, pass rates, and live URLs.',
    {
      status: z.enum(['all', 'published', 'draft']).optional().default('all'),
    },
    async ({ status }) => {
      const all = listPlaybooks(userId);
      const filtered = status === 'all' ? all : all.filter((p) => p.status === status);
      const result = filtered.map((p) => ({
        id: p.id,
        slug: p.slug,
        title: p.title,
        category: p.category,
        status: p.status,
        passingScore: p.passingScore,
        stepCount: p.stepCount,
        questionCount: p.questionCount,
        completionCount: p.completionCount,
        passRate: `${p.passRate}%`,
        liveLearnerUrl: `${baseUrl}/p/${p.slug}`,
        managerEditorUrl: `${baseUrl}/playbooks/${p.id}/edit`,
      }));
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    }
  );

  server.tool(
    'get_playbook',
    'Get full details of a specific playbook including all SOP steps, quiz questions, and recent learner completions.',
    {
      idOrSlug: z.string().min(1).describe('Playbook ID (e.g. pb-refund-sop) or URL slug'),
    },
    async ({ idOrSlug }) => {
      const pb = getPlaybookByIdOrSlug(idOrSlug);
      if (!pb) {
        return {
          isError: true,
          content: [{ type: 'text', text: `Playbook "${idOrSlug}" not found.` }],
        };
      }
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                ...pb,
                liveLearnerUrl: `${baseUrl}/p/${pb.slug}`,
                managerEditorUrl: `${baseUrl}/playbooks/${pb.id}/edit`,
              },
              null,
              2
            ),
          },
        ],
      };
    }
  );

  server.tool(
    'update_playbook',
    'Update an existing playbook title, description, passing score, status, steps, or quiz questions.',
    {
      idOrSlug: z.string().min(1).describe('Playbook ID or slug to update'),
      title: z.string().min(2).optional(),
      description: z.string().min(2).optional(),
      category: z.string().optional(),
      passingScore: z.number().int().min(1).max(100).optional(),
      status: z.enum(['published', 'draft']).optional(),
      steps: z
        .array(
          z.object({
            title: z.string().min(1),
            content: z.string().min(1),
            estimatedMinutes: z.number().int().min(1).max(120).optional(),
          })
        )
        .min(1)
        .optional(),
      quizQuestions: z
        .array(
          z.object({
            question: z.string().min(1),
            options: z.array(z.string().min(1)).min(2).max(6),
            correctIndex: z.number().int().min(0),
            explanation: z.string().optional(),
          })
        )
        .min(1)
        .optional(),
    },
    async ({ idOrSlug, ...updates }) => {
      const updated = updatePlaybook(idOrSlug, userId, updates);
      if (!updated) {
        return {
          isError: true,
          content: [{ type: 'text', text: `Playbook "${idOrSlug}" not found.` }],
        };
      }
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                message: `Updated playbook "${updated.title}".`,
                id: updated.id,
                slug: updated.slug,
                liveLearnerUrl: `${baseUrl}/p/${updated.slug}`,
                managerEditorUrl: `${baseUrl}/playbooks/${updated.id}/edit`,
              },
              null,
              2
            ),
          },
        ],
      };
    }
  );

  server.tool(
    'get_completion_stats',
    'Get learner completion records, scores, pass rates, and issued certificates for a playbook.',
    {
      idOrSlug: z.string().min(1).describe('Playbook ID or slug'),
    },
    async ({ idOrSlug }) => {
      const pb = getPlaybookByIdOrSlug(idOrSlug);
      if (!pb) {
        return {
          isError: true,
          content: [{ type: 'text', text: `Playbook "${idOrSlug}" not found.` }],
        };
      }
      const avgScore =
        pb.completions.length > 0
          ? Math.round(pb.completions.reduce((sum, c) => sum + c.score, 0) / pb.completions.length)
          : 0;
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                title: pb.title,
                passingScore: pb.passingScore,
                totalAttempts: pb.completionCount,
                passedCount: pb.passCount,
                passRate: `${pb.passRate}%`,
                averageScore: `${avgScore}%`,
                completions: pb.completions,
              },
              null,
              2
            ),
          },
        ],
      };
    }
  );

  return server;
}

export function registerMcpRoutes(app: Express): void {
  app.post('/mcp', async (req: Request, res: Response) => {
    const userId = resolveUserId(req);
    const baseUrl = getBaseUrl(req);
    const server = createMcpServerInstance(userId, baseUrl);
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
    });

    res.on('close', () => {
      transport.close().catch(() => {});
      server.close().catch(() => {});
    });

    try {
      await server.connect(transport);
      await transport.handleRequest(req, res, req.body);
    } catch (err) {
      console.error('MCP request error:', err);
      if (!res.headersSent) {
        res.status(500).json({
          jsonrpc: '2.0',
          error: { code: -32603, message: 'Internal MCP server error' },
          id: null,
        });
      }
    }
  });

  app.get('/mcp', (req: Request, res: Response) => {
    const baseUrl = getBaseUrl(req);
    res.json({
      name: 'Chalkmark MCP Server',
      version: '1.0.0',
      transport: 'Streamable HTTP (POST /mcp)',
      aiInside: false,
      tools: [
        'create_playbook',
        'list_playbooks',
        'get_playbook',
        'update_playbook',
        'get_completion_stats',
      ],
      connectUrl: `${baseUrl}/mcp`,
    });
  });

  app.delete('/mcp', (_req: Request, res: Response) => {
    res.status(405).json({ error: 'Stateless MCP server; session termination not needed.' });
  });
}
