import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Plug,
  Plus,
  ExternalLink,
  Copy,
  Check,
  Edit3,
  Trash2,
  LogOut,
  Users,
  Award,
  Layers,
  RefreshCw,
} from 'lucide-react';
import { api, setToken, type PlaybookSummary, type User } from '../lib/api';
import { McpConnectModal } from '../components/McpConnectModal';

interface DashboardPageProps {
  user: User;
  onLogout: () => void;
}

export function DashboardPage({ user, onLogout }: DashboardPageProps) {
  const navigate = useNavigate();
  const [playbooks, setPlaybooks] = useState<PlaybookSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [mcpOpen, setMcpOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  async function loadPlaybooks() {
    setLoading(true);
    try {
      const res = await api.listPlaybooks();
      setPlaybooks(res.playbooks);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPlaybooks();
  }, []);

  async function handleCreateBlank() {
    const res = await api.createPlaybook({
      title: 'New Team Training Playbook',
      description: 'Step-by-step operating procedure and certification quiz.',
      category: 'Operations',
      passingScore: 80,
      status: 'draft',
      steps: [
        {
          title: '1. Overview & Purpose',
          content: 'Describe the core goal of this SOP and when your team should follow it.',
          estimatedMinutes: 2,
        },
      ],
      quizQuestions: [
        {
          question: 'What is the primary goal of this SOP?',
          options: ['Consistent execution', 'Guesswork', 'Skipping review'],
          correctIndex: 0,
          explanation: 'SOPs ensure consistent, repeatable execution across the team.',
        },
      ],
    });
    navigate(`/playbooks/${res.playbook.id}/edit`);
  }

  async function handleDelete(id: string, title: string) {
    if (!window.confirm(`Delete "${title}"? This will also remove its completion records.`)) return;
    await api.deletePlaybook(id);
    setPlaybooks((prev) => prev.filter((p) => p.id !== id));
  }

  function copyShareLink(pb: PlaybookSummary) {
    const url = `${window.location.origin}/p/${pb.slug}`;
    navigator.clipboard.writeText(url);
    setCopiedId(pb.id);
    setTimeout(() => setCopiedId(null), 1800);
  }

  const totalCompletions = playbooks.reduce((s, p) => s + p.completionCount, 0);
  const totalPasses = playbooks.reduce((s, p) => s + p.passCount, 0);
  const avgPassRate = totalCompletions > 0 ? Math.round((totalPasses / totalCompletions) * 100) : 0;
  const mcpCreatedCount = playbooks.filter((p) => p.createdVia === 'mcp').length;

  return (
    <div className="min-h-screen bg-[#FEF08A]">
      <header className="border-b-2 border-[#86EFAC] bg-[#BBF7D0]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#16A34A] text-white">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <span className="text-base font-extrabold text-stone-900">Chalkmark</span>
              <span className="ml-2.5 rounded-full bg-white px-3 py-0.5 text-xs font-semibold text-stone-800">
                {user.workspaceName}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setMcpOpen(true)}
              className="btn-3d-blue inline-flex items-center gap-1.5 bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
            >
              <Plug className="h-4 w-4" />
              Connect Claude (MCP)
            </button>
            <button
              onClick={handleCreateBlank}
              className="btn-3d-orange inline-flex items-center gap-1.5 bg-[#EA580C] px-4 py-2 text-sm font-semibold text-white hover:bg-[#C2410C]"
            >
              <Plus className="h-4 w-4" />
              New Playbook
            </button>
            <button
              onClick={() => {
                setToken(null);
                onLogout();
                navigate('/');
              }}
              title="Sign Out"
              className="btn-3d border-2 border-[#86EFAC] bg-white p-2.5 text-stone-700 hover:bg-[#FEE2E2] hover:text-[#B91C1C]"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-8">
        <div className="grid gap-5 sm:grid-cols-4">
          <div className="card-3d-blue border-2 border-[#93C5FD] bg-[#DBEAFE] p-5">
            <div className="flex items-center justify-between text-xs font-bold text-[#1E40AF]">
              <span>Total Playbooks</span>
              <Layers className="h-4 w-4 text-[#2563EB]" />
            </div>
            <p className="mt-2.5 text-2xl font-extrabold text-stone-900">{playbooks.length}</p>
          </div>
          <div className="card-3d-green border-2 border-[#86EFAC] bg-[#DCFCE7] p-5">
            <div className="flex items-center justify-between text-xs font-bold text-[#166534]">
              <span>Created via Claude MCP</span>
              <Plug className="h-4 w-4 text-[#16A34A]" />
            </div>
            <p className="mt-2.5 text-2xl font-extrabold text-stone-900">{mcpCreatedCount}</p>
          </div>
          <div className="card-3d-orange border-2 border-[#FDBA74] bg-[#FFEDD5] p-5">
            <div className="flex items-center justify-between text-xs font-bold text-[#9A3412]">
              <span>Learner Attempts</span>
              <Users className="h-4 w-4 text-[#EA580C]" />
            </div>
            <p className="mt-2.5 text-2xl font-extrabold text-stone-900">{totalCompletions}</p>
          </div>
          <div className="card-3d-purple border-2 border-[#C4B5FD] bg-[#EDE9FE] p-5">
            <div className="flex items-center justify-between text-xs font-bold text-[#5B21B6]">
              <span>Certification Pass Rate</span>
              <Award className="h-4 w-4 text-[#7C3AED]" />
            </div>
            <p className="mt-2.5 text-2xl font-extrabold text-stone-900">{avgPassRate}%</p>
          </div>
        </div>

        <div className="mt-8 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-extrabold text-stone-900">Team Training Playbooks</h1>
            <p className="text-sm text-stone-700">
              Create playbooks in Claude via MCP, edit them here, and share the live link with your team.
            </p>
          </div>
          <button
            onClick={loadPlaybooks}
            className="btn-3d inline-flex items-center gap-1.5 border-2 border-stone-900 bg-white px-4 py-2 text-xs font-bold text-stone-800 hover:bg-[#BBF7D0]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {loading ? (
          <div className="mt-6 rounded-3xl border-2 border-stone-900 bg-white p-12 text-center text-sm font-medium text-stone-600">
            Loading playbooks...
          </div>
        ) : playbooks.length === 0 ? (
          <div className="mt-6 rounded-3xl border-2 border-dashed border-stone-900 bg-white p-12 text-center">
            <Plug className="mx-auto h-10 w-10 text-[#2563EB]" />
            <h3 className="mt-3 text-base font-bold text-stone-900">No playbooks yet</h3>
            <p className="mt-1 text-sm text-stone-600">
              Connect Claude using MCP to generate your first SOP + quiz, or create one manually.
            </p>
            <div className="mt-5 flex justify-center gap-3">
              <button
                onClick={() => setMcpOpen(true)}
                className="rounded-xl bg-[#2563EB] px-4 py-2 text-sm font-bold text-white hover:bg-[#1D4ED8]"
              >
                Connect Claude (MCP)
              </button>
              <button
                onClick={handleCreateBlank}
                className="rounded-xl bg-[#EA580C] px-4 py-2 text-sm font-bold text-white hover:bg-[#C2410C]"
              >
                Create Manually
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-5 grid gap-4">
            {playbooks.map((pb) => (
              <div
                key={pb.id}
                className="card-3d flex flex-col justify-between gap-4 border-2 border-stone-900 bg-white p-6 sm:flex-row sm:items-center"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-bold text-stone-900">{pb.title}</h2>
                    <span
                      className={`rounded-full px-3 py-0.5 text-xs font-bold ${
                        pb.status === 'published'
                          ? 'bg-[#DCFCE7] text-[#15803D]'
                          : 'bg-[#FFEDD5] text-[#C2410C]'
                      }`}
                    >
                      {pb.status === 'published' ? 'Live' : 'Draft'}
                    </span>
                    {pb.createdVia === 'mcp' && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#DBEAFE] px-3 py-0.5 text-xs font-bold text-[#1D4ED8]">
                        <Plug className="h-3 w-3" />
                        via Claude MCP
                      </span>
                    )}
                    <span className="rounded-full bg-[#EDE9FE] px-3 py-0.5 text-xs font-bold text-[#6D28D9]">
                      {pb.category}
                    </span>
                  </div>
                  <p className="max-w-2xl text-sm text-stone-700">{pb.description}</p>
                  <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-stone-500">
                    <span>{pb.stepCount} SOP steps</span>
                    <span>•</span>
                    <span>{pb.questionCount} quiz questions</span>
                    <span>•</span>
                    <span>Pass score: {pb.passingScore}%</span>
                    <span>•</span>
                    <span className="font-bold text-stone-800">
                      {pb.completionCount} attempts ({pb.passRate}% pass)
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    onClick={() => copyShareLink(pb)}
                    className="btn-3d-blue inline-flex items-center gap-1.5 bg-[#DBEAFE] px-3.5 py-2 text-xs font-bold text-[#1E40AF] hover:bg-[#BFDBFE]"
                  >
                    {copiedId === pb.id ? (
                      <Check className="h-3.5 w-3.5 text-[#15803D]" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {copiedId === pb.id ? 'Copied Link' : 'Share Link'}
                  </button>
                  {pb.status === 'published' && (
                    <Link
                      to={`/p/${pb.slug}`}
                      target="_blank"
                      className="btn-3d-green inline-flex items-center gap-1.5 bg-[#DCFCE7] px-3.5 py-2 text-xs font-bold text-[#15803D] hover:bg-[#BBF7D0]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Open Live
                    </Link>
                  )}
                  <Link
                    to={`/playbooks/${pb.id}/edit`}
                    className="btn-3d-orange inline-flex items-center gap-1.5 bg-[#EA580C] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#C2410C]"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit &amp; Stats
                  </Link>
                  <button
                    onClick={() => handleDelete(pb.id, pb.title)}
                    title="Delete Playbook"
                    className="btn-3d bg-[#FEE2E2] p-2 text-[#B91C1C] hover:bg-[#FECACA]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      <McpConnectModal open={mcpOpen} onClose={() => setMcpOpen(false)} userEmail={user.email} />
    </div>
  );
}
