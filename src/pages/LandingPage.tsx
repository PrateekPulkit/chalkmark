import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Plug,
  ShieldCheck,
  ArrowRight,
  CheckCircle2,
  Award,
  Sparkles,
} from 'lucide-react';
import { api, setToken, type User } from '../lib/api';

interface LandingPageProps {
  onAuth: (user: User) => void;
}

export function LandingPage({ onAuth }: LandingPageProps) {
  const navigate = useNavigate();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('demo@chalkmark.app');
  const [password, setPassword] = useState('volopay2026');
  const [name, setName] = useState('');
  const [workspaceName, setWorkspaceName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res =
        mode === 'login'
          ? await api.login(email, password)
          : await api.register(email, password, name, workspaceName);
      setToken(res.token);
      onAuth(res.user);
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  }

  async function handleQuickDemo() {
    setError('');
    setLoading(true);
    try {
      const res = await api.login('demo@chalkmark.app', 'volopay2026');
      setToken(res.token);
      onAuth(res.user);
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo login failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#FEF08A]">
      <header className="border-b-2 border-[#86EFAC] bg-[#BBF7D0]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#16A34A] text-white shadow-xs">
              <BookOpen className="h-5 w-5" />
            </div>
            <span className="text-lg font-extrabold tracking-tight text-stone-900">Chalkmark</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-1.5 rounded-full border-2 border-[#86EFAC] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#15803D] sm:inline-flex">
              <ShieldCheck className="h-3.5 w-3.5" />
              0% AI Inside • Powered by Your Claude Plan
            </span>
            <Link
              to="/p/customer-refund-escalation-sop"
              className="btn-3d-green inline-flex items-center gap-1.5 bg-[#16A34A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#15803D]"
            >
              Try Live Learner Quiz
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-12 px-6 py-10 lg:grid-cols-12 lg:items-center lg:py-16">
        <div className="space-y-6 lg:col-span-7">
          <div className="inline-flex items-center gap-2 rounded-full border-2 border-[#93C5FD] bg-[#DBEAFE] px-4 py-1.5 text-xs font-bold text-[#1D4ED8]">
            <Plug className="h-3.5 w-3.5" />
            Built for Claude MCP (Model Context Protocol)
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight text-stone-900 sm:text-5xl sm:leading-[1.12]">
            Turn messy docs in Claude into{' '}
            <span className="rounded-xl bg-[#FFEDD5] px-2 py-0.5 text-[#C2410C]">
              live team training &amp; certification quizzes.
            </span>
          </h1>
          <p className="max-w-xl text-lg leading-relaxed text-stone-800">
            Paste any Slack thread, policy PDF, or call notes into Claude. Claude structures the SOP and quiz, then
            pushes it straight into Chalkmark via MCP. You edit it, share one link, and track who passed—with{' '}
            <strong className="font-bold text-stone-900">zero AI inside our app</strong>.
          </p>

          <div className="grid gap-4 pt-2 sm:grid-cols-3">
            <div className="card-3d-blue border-2 border-[#93C5FD] bg-[#DBEAFE] p-5">
              <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#2563EB] text-white">
                <Sparkles className="h-4 w-4" />
              </div>
              <h3 className="mt-3 text-sm font-bold text-stone-900">1. Claude Creates It</h3>
              <p className="mt-1 text-xs leading-relaxed text-stone-700">
                Your customer’s Claude plan reads the doc and builds steps + quiz via MCP.
              </p>
            </div>
            <div className="card-3d-green border-2 border-[#86EFAC] bg-[#DCFCE7] p-5">
              <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#16A34A] text-white">
                <CheckCircle2 className="h-4 w-4" />
              </div>
              <h3 className="mt-3 text-sm font-bold text-stone-900">2. You Edit &amp; Publish</h3>
              <p className="mt-1 text-xs leading-relaxed text-stone-700">
                Tweak wording, passing score, or answers anytime in the manager editor.
              </p>
            </div>
            <div className="card-3d-orange border-2 border-[#FDBA74] bg-[#FFEDD5] p-5">
              <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#EA580C] text-white">
                <Award className="h-4 w-4" />
              </div>
              <h3 className="mt-3 text-sm font-bold text-stone-900">3. Team Gets Certified</h3>
              <p className="mt-1 text-xs leading-relaxed text-stone-700">
                Live 24/7 learner portal with instant grading, analytics, and certificates.
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="card-3d border-2 border-stone-900 bg-white p-7">
            <div className="mb-5 flex rounded-2xl bg-[#F3E8FF] p-1">
              <button
                type="button"
                onClick={() => setMode('login')}
                className={`flex-1 rounded-xl py-2 text-sm font-bold transition ${
                  mode === 'login' ? 'bg-[#7C3AED] text-white shadow-xs' : 'text-stone-700 hover:text-stone-900'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => setMode('register')}
                className={`flex-1 rounded-xl py-2 text-sm font-bold transition ${
                  mode === 'register' ? 'bg-[#7C3AED] text-white shadow-xs' : 'text-stone-700 hover:text-stone-900'
                }`}
              >
                Create Workspace
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-stone-700">Your Name</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Alex Rivera"
                      className="mt-1.5 w-full rounded-xl border-2 border-stone-200 bg-[#FEF9C3] px-3.5 py-2.5 text-sm text-stone-900 focus:border-[#EA580C] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-stone-700">Team / Company Name</label>
                    <input
                      type="text"
                      value={workspaceName}
                      onChange={(e) => setWorkspaceName(e.target.value)}
                      placeholder="Acme Operations"
                      className="mt-1.5 w-full rounded-xl border-2 border-stone-200 bg-[#FEF9C3] px-3.5 py-2.5 text-sm text-stone-900 focus:border-[#EA580C] focus:bg-white focus:outline-none"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-semibold text-stone-700">Work Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border-2 border-stone-200 bg-[#FEF9C3] px-3.5 py-2.5 text-sm text-stone-900 focus:border-[#EA580C] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700">Password</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border-2 border-stone-200 bg-[#FEF9C3] px-3.5 py-2.5 text-sm text-stone-900 focus:border-[#EA580C] focus:bg-white focus:outline-none"
                />
              </div>

              {error && (
                <p className="rounded-xl border-2 border-[#FCA5A5] bg-[#FEE2E2] px-3.5 py-2.5 text-xs font-semibold text-[#B91C1C]">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="btn-3d-orange w-full bg-[#EA580C] py-3 text-sm font-bold text-white hover:bg-[#C2410C] disabled:bg-[#FDBA74]"
              >
                {loading ? 'Please wait...' : mode === 'login' ? 'Sign In to Dashboard' : 'Create Workspace'}
              </button>
            </form>

            <div className="mt-5 border-t-2 border-stone-100 pt-4">
              <button
                type="button"
                onClick={handleQuickDemo}
                disabled={loading}
                className="btn-3d-green flex w-full items-center justify-center gap-2 border-2 border-[#86EFAC] bg-[#DCFCE7] py-2.5 text-sm font-bold text-[#15803D] hover:bg-[#BBF7D0]"
              >
                1-Click Demo Login (demo@chalkmark.app)
                <ArrowRight className="h-4 w-4" />
              </button>
              <p className="mt-2.5 text-center text-xs text-stone-500">
                Test credentials: <code>demo@chalkmark.app</code> / <code>volopay2026</code>
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
