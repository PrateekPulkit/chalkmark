import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Save,
  Plus,
  Trash2,
  ExternalLink,
  CheckCircle2,
  XCircle,
  Award,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';
import { api, type PlaybookDetail, type PlaybookStep, type QuizQuestion } from '../lib/api';

export function PlaybookEditorPage() {
  const { id } = useParams<{ id: string }>();
  const [playbook, setPlaybook] = useState<PlaybookDetail | null>(null);
  const [tab, setTab] = useState<'edit' | 'analytics'>('edit');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Operations');
  const [passingScore, setPassingScore] = useState(80);
  const [status, setStatus] = useState<'published' | 'draft'>('published');
  const [steps, setSteps] = useState<PlaybookStep[]>([]);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    api
      .getPlaybook(id)
      .then((res) => {
        const pb = res.playbook;
        setPlaybook(pb);
        setTitle(pb.title);
        setDescription(pb.description);
        setCategory(pb.category);
        setPassingScore(pb.passingScore);
        setStatus(pb.status);
        setSteps(pb.steps);
        setQuestions(pb.quizQuestions);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load playbook'));
  }, [id]);

  async function handleSave() {
    if (!id) return;
    setError('');
    setSavedMsg('');
    setSaving(true);
    try {
      const res = await api.updatePlaybook(id, {
        title,
        description,
        category,
        passingScore: Number(passingScore),
        status,
        steps: steps.map((s) => ({
          title: s.title,
          content: s.content,
          estimatedMinutes: Number(s.estimatedMinutes) || 3,
        })),
        quizQuestions: questions.map((q) => ({
          question: q.question,
          options: q.options.filter((o) => o.trim().length > 0),
          correctIndex: q.correctIndex,
          explanation: q.explanation,
        })),
      });
      setPlaybook(res.playbook);
      setSavedMsg('Saved changes! Live portal is updated.');
      setTimeout(() => setSavedMsg(''), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  function moveStep(idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= steps.length) return;
    const copy = [...steps];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    setSteps(copy);
  }

  if (!playbook && !error) {
    return <div className="min-h-screen bg-[#FEF08A] p-12 text-center text-sm font-semibold text-stone-700">Loading editor...</div>;
  }

  if (error && !playbook) {
    return (
      <div className="min-h-screen bg-[#FEF08A] p-12 text-center">
        <p className="text-sm font-semibold text-[#B91C1C]">{error}</p>
        <Link to="/dashboard" className="mt-4 inline-block text-sm font-bold text-[#EA580C]">
          ← Back to Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FEF08A] pb-16">
      <header className="sticky top-0 z-20 border-b-2 border-[#86EFAC] bg-[#BBF7D0]">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-3.5">
          <div className="flex items-center gap-3">
            <Link
              to="/dashboard"
              className="btn-3d bg-white p-2 text-stone-800 hover:bg-[#FEF08A]"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="text-sm font-extrabold text-stone-900 sm:text-base">{title || 'Edit Playbook'}</h1>
              <p className="text-xs font-medium text-stone-700">
                Slug: <code>/p/{playbook?.slug}</code>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {status === 'published' && playbook && (
              <Link
                to={`/p/${playbook.slug}`}
                target="_blank"
                className="btn-3d-blue inline-flex items-center gap-1.5 bg-white px-3.5 py-2 text-xs font-bold text-stone-800 hover:bg-[#DBEAFE]"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                View Live Portal
              </Link>
            )}
            <button
              onClick={handleSave}
              disabled={saving}
              className="btn-3d-orange inline-flex items-center gap-1.5 bg-[#EA580C] px-4 py-2 text-xs font-bold text-white hover:bg-[#C2410C] disabled:bg-[#FDBA74]"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-6 pt-6">
        {savedMsg && (
          <div className="mb-4 rounded-2xl border-2 border-[#86EFAC] bg-[#DCFCE7] px-4 py-3 text-sm font-bold text-[#15803D]">
            {savedMsg}
          </div>
        )}
        {error && (
          <div className="mb-4 rounded-2xl border-2 border-[#FCA5A5] bg-[#FEE2E2] px-4 py-3 text-sm font-bold text-[#B91C1C]">
            {error}
          </div>
        )}

        <div className="mb-6 flex gap-3">
          <button
            onClick={() => setTab('edit')}
            className={`btn-3d-blue px-4 py-2.5 text-sm font-bold ${
              tab === 'edit'
                ? 'bg-[#2563EB] text-white'
                : 'bg-white text-stone-700 hover:bg-[#DBEAFE]'
            }`}
          >
            SOP &amp; Quiz Editor
          </button>
          <button
            onClick={() => setTab('analytics')}
            className={`btn-3d-blue px-4 py-2.5 text-sm font-bold ${
              tab === 'analytics'
                ? 'bg-[#2563EB] text-white'
                : 'bg-white text-stone-700 hover:bg-[#DBEAFE]'
            }`}
          >
            Completions &amp; Certificates ({playbook?.completions.length ?? 0})
          </button>
        </div>

        {tab === 'edit' ? (
          <div className="space-y-8">
            <section className="card-3d border-2 border-stone-900 bg-white p-6">
              <h2 className="text-base font-bold text-stone-900">Playbook Settings</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-stone-700">Title</label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border-2 border-stone-200 bg-[#FEF9C3] px-3.5 py-2.5 text-sm text-stone-900 focus:border-[#EA580C] focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-stone-700">Description</label>
                  <textarea
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border-2 border-stone-200 bg-[#FEF9C3] px-3.5 py-2.5 text-sm text-stone-900 focus:border-[#EA580C] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-700">Category</label>
                  <input
                    type="text"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border-2 border-stone-200 bg-[#FEF9C3] px-3.5 py-2.5 text-sm text-stone-900 focus:border-[#EA580C] focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-stone-700">Passing Score (%)</label>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={passingScore}
                      onChange={(e) => setPassingScore(Number(e.target.value))}
                      className="mt-1.5 w-full rounded-xl border-2 border-stone-200 bg-[#FEF9C3] px-3.5 py-2.5 text-sm text-stone-900 focus:border-[#EA580C] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-stone-700">Status</label>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value as 'published' | 'draft')}
                      className="mt-1.5 w-full rounded-xl border-2 border-stone-200 bg-[#FEF9C3] px-3.5 py-2.5 text-sm text-stone-900 focus:border-[#EA580C] focus:bg-white focus:outline-none"
                    >
                      <option value="published">Published (Live)</option>
                      <option value="draft">Draft (Hidden)</option>
                    </select>
                  </div>
                </div>
              </div>
            </section>

            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-extrabold text-stone-900">SOP Training Steps ({steps.length})</h2>
                  <p className="text-xs font-medium text-stone-700">
                    Employees read and check off each step before taking the quiz.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setSteps((prev) => [
                      ...prev,
                      { title: `${prev.length + 1}. New Step`, content: '', estimatedMinutes: 3 },
                    ])
                  }
                  className="btn-3d-green inline-flex items-center gap-1.5 bg-[#16A34A] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#15803D]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Step
                </button>
              </div>

              {steps.map((step, idx) => (
                <div key={idx} className="card-3d border-2 border-stone-900 bg-white p-6">
                  <div className="flex items-center justify-between gap-3">
                    <span className="rounded-full bg-[#DBEAFE] px-3 py-1 text-xs font-bold text-[#1D4ED8]">
                      Step {idx + 1}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => moveStep(idx, -1)}
                        disabled={idx === 0}
                        className="rounded-lg bg-[#FEF9C3] p-1.5 text-stone-700 hover:bg-[#BBF7D0] disabled:bg-stone-100 disabled:text-stone-300"
                      >
                        <ArrowUp className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveStep(idx, 1)}
                        disabled={idx === steps.length - 1}
                        className="rounded-lg bg-[#FEF9C3] p-1.5 text-stone-700 hover:bg-[#BBF7D0] disabled:bg-stone-100 disabled:text-stone-300"
                      >
                        <ArrowDown className="h-4 w-4" />
                      </button>
                      {steps.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setSteps((prev) => prev.filter((_, i) => i !== idx))}
                          className="rounded-lg bg-[#FEE2E2] p-1.5 text-[#B91C1C] hover:bg-[#FECACA]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="mt-4 grid gap-3 sm:grid-cols-4">
                    <div className="sm:col-span-3">
                      <label className="block text-xs font-bold text-stone-600">Step Title</label>
                      <input
                        type="text"
                        value={step.title}
                        onChange={(e) => {
                          const copy = [...steps];
                          copy[idx] = { ...copy[idx], title: e.target.value };
                          setSteps(copy);
                        }}
                        className="mt-1.5 w-full rounded-xl border-2 border-stone-200 bg-[#FEF9C3] px-3.5 py-2 text-sm text-stone-900 focus:border-[#EA580C] focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-stone-600">Est. Minutes</label>
                      <input
                        type="number"
                        min={1}
                        value={step.estimatedMinutes}
                        onChange={(e) => {
                          const copy = [...steps];
                          copy[idx] = { ...copy[idx], estimatedMinutes: Number(e.target.value) };
                          setSteps(copy);
                        }}
                        className="mt-1.5 w-full rounded-xl border-2 border-stone-200 bg-[#FEF9C3] px-3.5 py-2 text-sm text-stone-900 focus:border-[#EA580C] focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div className="sm:col-span-4">
                      <label className="block text-xs font-bold text-stone-600">Instructions</label>
                      <textarea
                        rows={4}
                        value={step.content}
                        onChange={(e) => {
                          const copy = [...steps];
                          copy[idx] = { ...copy[idx], content: e.target.value };
                          setSteps(copy);
                        }}
                        className="mt-1.5 w-full rounded-xl border-2 border-stone-200 bg-[#FEF9C3] px-3.5 py-2 text-sm text-stone-900 focus:border-[#EA580C] focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </section>

            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-extrabold text-stone-900">
                    Certification Quiz ({questions.length} Questions)
                  </h2>
                  <p className="text-xs font-medium text-stone-700">
                    Select the radio button next to the correct answer.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setQuestions((prev) => [
                      ...prev,
                      {
                        question: '',
                        options: ['Option A', 'Option B', 'Option C'],
                        correctIndex: 0,
                        explanation: '',
                      },
                    ])
                  }
                  className="btn-3d-purple inline-flex items-center gap-1.5 bg-[#7C3AED] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#6D28D9]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Question
                </button>
              </div>

              {questions.map((q, qIdx) => (
                <div key={qIdx} className="card-3d border-2 border-stone-900 bg-white p-6">
                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-[#EDE9FE] px-3 py-1 text-xs font-bold text-[#6D28D9]">
                      Question {qIdx + 1}
                    </span>
                    {questions.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setQuestions((prev) => prev.filter((_, i) => i !== qIdx))}
                        className="rounded-lg bg-[#FEE2E2] p-1.5 text-[#B91C1C] hover:bg-[#FECACA]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  <div className="mt-4 space-y-3">
                    <div>
                      <label className="block text-xs font-bold text-stone-600">Question Text</label>
                      <input
                        type="text"
                        value={q.question}
                        onChange={(e) => {
                          const copy = [...questions];
                          copy[qIdx] = { ...copy[qIdx], question: e.target.value };
                          setQuestions(copy);
                        }}
                        className="mt-1.5 w-full rounded-xl border-2 border-stone-200 bg-[#FEF9C3] px-3.5 py-2 text-sm text-stone-900 focus:border-[#EA580C] focus:bg-white focus:outline-none"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="block text-xs font-bold text-stone-600">Answer Choices (mark correct)</label>
                      {q.options.map((opt, optIdx) => (
                        <div key={optIdx} className="flex items-center gap-2.5">
                          <input
                            type="radio"
                            name={`correct-${qIdx}`}
                            checked={q.correctIndex === optIdx}
                            onChange={() => {
                              const copy = [...questions];
                              copy[qIdx] = { ...copy[qIdx], correctIndex: optIdx };
                              setQuestions(copy);
                            }}
                            className="h-4 w-4 accent-[#16A34A]"
                          />
                          <input
                            type="text"
                            value={opt}
                            onChange={(e) => {
                              const copy = [...questions];
                              const nextOpts = [...copy[qIdx].options];
                              nextOpts[optIdx] = e.target.value;
                              copy[qIdx] = { ...copy[qIdx], options: nextOpts };
                              setQuestions(copy);
                            }}
                            className="flex-1 rounded-xl border-2 border-stone-200 bg-[#FEF9C3] px-3.5 py-2 text-sm text-stone-900 focus:border-[#EA580C] focus:bg-white focus:outline-none"
                          />
                          {q.options.length > 2 && (
                            <button
                              type="button"
                              onClick={() => {
                                const copy = [...questions];
                                const nextOpts = copy[qIdx].options.filter((_, i) => i !== optIdx);
                                copy[qIdx] = {
                                  ...copy[qIdx],
                                  options: nextOpts,
                                  correctIndex: Math.min(copy[qIdx].correctIndex, nextOpts.length - 1),
                                };
                                setQuestions(copy);
                              }}
                              className="text-xs font-bold text-[#B91C1C] hover:underline"
                            >
                              Remove
                            </button>
                          )}
                        </div>
                      ))}
                      {q.options.length < 5 && (
                        <button
                          type="button"
                          onClick={() => {
                            const copy = [...questions];
                            copy[qIdx] = { ...copy[qIdx], options: [...copy[qIdx].options, 'New option'] };
                            setQuestions(copy);
                          }}
                          className="text-xs font-bold text-[#2563EB] hover:underline"
                        >
                          + Add option
                        </button>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-stone-600">
                        Explanation (shown after learner submits)
                      </label>
                      <input
                        type="text"
                        value={q.explanation}
                        onChange={(e) => {
                          const copy = [...questions];
                          copy[qIdx] = { ...copy[qIdx], explanation: e.target.value };
                          setQuestions(copy);
                        }}
                        className="mt-1.5 w-full rounded-xl border-2 border-stone-200 bg-[#FEF9C3] px-3.5 py-2 text-sm text-stone-900 focus:border-[#EA580C] focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </section>
          </div>
        ) : (
          <div className="card-3d border-2 border-stone-900 bg-white p-6">
            <h2 className="text-base font-bold text-stone-900">Learner Completions &amp; Certificates</h2>
            {playbook && playbook.completions.length === 0 ? (
              <p className="mt-4 text-sm text-stone-600">
                No one has completed this training yet. Share the live link <code>/p/{playbook.slug}</code> with your team!
              </p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b-2 border-stone-200 text-xs font-bold uppercase text-stone-500">
                      <th className="py-3 pr-4">Learner</th>
                      <th className="py-3 pr-4">Score</th>
                      <th className="py-3 pr-4">Status</th>
                      <th className="py-3 pr-4">Certificate</th>
                      <th className="py-3">Completed</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {playbook?.completions.map((c) => (
                      <tr key={c.id}>
                        <td className="py-3.5 pr-4">
                          <div className="font-bold text-stone-900">{c.learnerName}</div>
                          <div className="text-xs text-stone-500">{c.learnerEmail}</div>
                        </td>
                        <td className="py-3.5 pr-4 font-bold text-stone-800">
                          {c.score}% ({c.correctCount}/{c.totalQuestions})
                        </td>
                        <td className="py-3.5 pr-4">
                          {c.passed ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-3 py-0.5 text-xs font-bold text-[#15803D]">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Passed
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#FEE2E2] px-3 py-0.5 text-xs font-bold text-[#B91C1C]">
                              <XCircle className="h-3.5 w-3.5" />
                              Needs Retake
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 pr-4">
                          {c.certificateId ? (
                            <Link
                              to={`/cert/${c.certificateId}`}
                              target="_blank"
                              className="inline-flex items-center gap-1 text-xs font-bold text-[#2563EB] hover:underline"
                            >
                              <Award className="h-3.5 w-3.5" />
                              {c.certificateId}
                            </Link>
                          ) : (
                            <span className="text-xs text-stone-400">—</span>
                          )}
                        </td>
                        <td className="py-3.5 text-xs text-stone-500">
                          {new Date(c.completedAt).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
