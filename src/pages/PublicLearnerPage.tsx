import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  BookOpen,
  Clock,
  CheckCircle2,
  ArrowRight,
  Award,
  XCircle,
  RotateCcw,
} from 'lucide-react';
import { api, type PublicPlaybook, type QuizSubmissionResult } from '../lib/api';

export function PublicLearnerPage() {
  const { slug } = useParams<{ slug: string }>();
  const [playbook, setPlaybook] = useState<PublicPlaybook | null>(null);
  const [error, setError] = useState('');
  const [phase, setPhase] = useState<'intro' | 'steps' | 'quiz' | 'result'>('intro');
  const [learnerName, setLearnerName] = useState('');
  const [learnerEmail, setLearnerEmail] = useState('');
  const [currentStepIdx, setCurrentStepIdx] = useState(0);
  const [completedSteps, setCompletedSteps] = useState<Set<number>>(new Set());
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<QuizSubmissionResult | null>(null);

  useEffect(() => {
    if (!slug) return;
    api
      .getPublicPlaybook(slug)
      .then((res) => setPlaybook(res.playbook))
      .catch((err) => setError(err instanceof Error ? err.message : 'Playbook not found'));
  }, [slug]);

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FEF08A] p-6">
        <div className="max-w-md rounded-3xl border-2 border-stone-900 bg-white p-8 text-center shadow-xs">
          <h1 className="text-lg font-bold text-stone-900">Training Not Available</h1>
          <p className="mt-2 text-sm text-stone-600">{error}</p>
          <Link to="/" className="mt-5 inline-block text-sm font-bold text-[#EA580C]">
            Go to Chalkmark Home →
          </Link>
        </div>
      </div>
    );
  }

  if (!playbook) {
    return (
      <div className="min-h-screen bg-[#FEF08A] p-12 text-center text-sm font-semibold text-stone-700">
        Loading training playbook...
      </div>
    );
  }

  const totalMinutes = playbook.steps.reduce((s, st) => s + st.estimatedMinutes, 0);
  const currentStep = playbook.steps[currentStepIdx];

  function handleStart(e: React.FormEvent) {
    e.preventDefault();
    if (!learnerName.trim() || !learnerEmail.trim()) return;
    setPhase('steps');
  }

  function handleStepComplete() {
    setCompletedSteps((prev) => new Set(prev).add(currentStepIdx));
    if (currentStepIdx < playbook!.steps.length - 1) {
      setCurrentStepIdx((i) => i + 1);
    } else {
      setPhase('quiz');
    }
  }

  async function handleSubmitQuiz(e: React.FormEvent) {
    e.preventDefault();
    if (!slug || !playbook) return;
    const answerArray = playbook.quizQuestions.map((_, idx) =>
      typeof answers[idx] === 'number' ? answers[idx] : -1
    );
    setSubmitting(true);
    try {
      const res = await api.submitPublicQuiz(slug, learnerName, learnerEmail, answerArray);
      setResult(res.result);
      setPhase('result');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission failed');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#FEF08A] pb-16">
      <header className="border-b-2 border-[#86EFAC] bg-[#BBF7D0]">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#16A34A] text-white">
              <BookOpen className="h-4 w-4" />
            </div>
            <div>
              <span className="text-sm font-extrabold text-stone-900">Chalkmark Training</span>
              <span className="ml-2.5 rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-stone-800">
                {playbook.category}
              </span>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-bold text-stone-700">
            <Clock className="h-3.5 w-3.5 text-[#16A34A]" />~{totalMinutes} min • Pass: {playbook.passingScore}%
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-6 pt-8">
        {phase === 'intro' && (
          <div className="card-3d border-2 border-stone-900 bg-white p-8">
            <span className="rounded-full bg-[#DBEAFE] px-3.5 py-1 text-xs font-bold text-[#1D4ED8]">
              {playbook.steps.length} SOP Steps + {playbook.quizQuestions.length}-Question Certification
            </span>
            <h1 className="mt-4 text-2xl font-extrabold text-stone-900 sm:text-3xl">{playbook.title}</h1>
            <p className="mt-2 text-base leading-relaxed text-stone-700">{playbook.description}</p>

            <form onSubmit={handleStart} className="mt-8 space-y-4 border-t-2 border-stone-100 pt-6">
              <h2 className="text-sm font-bold text-stone-900">Enter your details to begin</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-stone-700">Full Name</label>
                  <input
                    type="text"
                    required
                    value={learnerName}
                    onChange={(e) => setLearnerName(e.target.value)}
                    placeholder="Jordan Lee"
                    className="mt-1.5 w-full rounded-xl border-2 border-stone-200 bg-[#FEF9C3] px-3.5 py-2.5 text-sm text-stone-900 focus:border-[#EA580C] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-700">Work Email</label>
                  <input
                    type="email"
                    required
                    value={learnerEmail}
                    onChange={(e) => setLearnerEmail(e.target.value)}
                    placeholder="jordan@company.com"
                    className="mt-1.5 w-full rounded-xl border-2 border-stone-200 bg-[#FEF9C3] px-3.5 py-2.5 text-sm text-stone-900 focus:border-[#EA580C] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="btn-3d-orange inline-flex items-center gap-2 bg-[#EA580C] px-6 py-3 text-sm font-bold text-white hover:bg-[#C2410C]"
              >
                Start Training
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>
        )}

        {phase === 'steps' && currentStep && (
          <div className="space-y-5">
            <div className="card-3d border-2 border-stone-900 bg-white p-5">
              <div className="flex items-center justify-between text-xs font-bold text-stone-700">
                <span>
                  Step {currentStepIdx + 1} of {playbook.steps.length}
                </span>
                <span>{Math.round(((currentStepIdx + 1) / playbook.steps.length) * 100)}%</span>
              </div>
              <div className="mt-2.5 h-3 overflow-hidden rounded-full bg-[#FEF08A]">
                <div
                  className="h-full rounded-full bg-[#16A34A] transition-all"
                  style={{ width: `${((currentStepIdx + 1) / playbook.steps.length) * 100}%` }}
                />
              </div>
              <div className="mt-3.5 flex flex-wrap gap-2">
                {playbook.steps.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setCurrentStepIdx(idx)}
                    className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                      idx === currentStepIdx
                        ? 'bg-[#EA580C] text-white'
                        : completedSteps.has(idx)
                          ? 'bg-[#DCFCE7] text-[#15803D]'
                          : 'bg-[#DBEAFE] text-[#1E40AF] hover:bg-[#BFDBFE]'
                    }`}
                  >
                    {completedSteps.has(idx) && <CheckCircle2 className="h-3 w-3" />}
                    Step {idx + 1}
                  </button>
                ))}
              </div>
            </div>

            <div className="card-3d border-2 border-stone-900 bg-white p-8">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-[#FFEDD5] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#C2410C]">
                  Standard Operating Procedure
                </span>
                <span className="text-xs font-semibold text-stone-500">{currentStep.estimatedMinutes} min read</span>
              </div>
              <h2 className="mt-3 text-2xl font-extrabold text-stone-900">{currentStep.title}</h2>
              <div className="mt-5 whitespace-pre-wrap text-sm leading-relaxed text-stone-700">
                {currentStep.content}
              </div>

              <div className="mt-8 flex items-center justify-between border-t-2 border-stone-100 pt-5">
                <button
                  type="button"
                  disabled={currentStepIdx === 0}
                  onClick={() => setCurrentStepIdx((i) => Math.max(0, i - 1))}
                  className="btn-3d border-2 border-stone-300 bg-white px-4 py-2 text-sm font-bold text-stone-700 hover:bg-[#DBEAFE] disabled:bg-stone-100 disabled:text-stone-400"
                >
                  Previous
                </button>
                <button
                  type="button"
                  onClick={handleStepComplete}
                  className="btn-3d-green inline-flex items-center gap-2 bg-[#16A34A] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#15803D]"
                >
                  {currentStepIdx < playbook.steps.length - 1 ? 'Mark Complete & Next' : 'Proceed to Certification Quiz'}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {phase === 'quiz' && (
          <form onSubmit={handleSubmitQuiz} className="space-y-6">
            <div className="card-3d-blue border-2 border-stone-900 bg-[#DBEAFE] p-6">
              <h2 className="text-xl font-extrabold text-stone-900">Certification Quiz</h2>
              <p className="mt-1 text-sm text-stone-800">
                Score at least <strong>{playbook.passingScore}%</strong> to earn your completion certificate.
              </p>
            </div>

            {playbook.quizQuestions.map((q, qIdx) => (
              <div key={q.id} className="card-3d border-2 border-stone-900 bg-white p-6">
                <p className="text-sm font-bold text-stone-900">
                  {qIdx + 1}. {q.question}
                </p>
                <div className="mt-4 space-y-2.5">
                  {q.options.map((opt, optIdx) => (
                    <label
                      key={optIdx}
                      className={`flex cursor-pointer items-center gap-3 rounded-2xl border-2 p-3.5 text-sm transition ${
                        answers[qIdx] === optIdx
                          ? 'border-[#16A34A] bg-[#DCFCE7] font-bold text-stone-900'
                          : 'border-stone-200 bg-[#FEF9C3] hover:bg-[#FFEDD5]'
                      }`}
                    >
                      <input
                        type="radio"
                        name={`q-${qIdx}`}
                        required
                        checked={answers[qIdx] === optIdx}
                        onChange={() => setAnswers((prev) => ({ ...prev, [qIdx]: optIdx }))}
                        className="h-4 w-4 accent-[#16A34A]"
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
              </div>
            ))}

            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setPhase('steps')}
                className="btn-3d border-2 border-stone-900 bg-white px-5 py-2.5 text-sm font-bold text-stone-800 hover:bg-[#DBEAFE]"
              >
                ← Review SOP Steps
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="btn-3d-orange bg-[#EA580C] px-6 py-3 text-sm font-bold text-white hover:bg-[#C2410C] disabled:bg-[#FDBA74]"
              >
                {submitting ? 'Grading...' : 'Submit Quiz & Get Results'}
              </button>
            </div>
          </form>
        )}

        {phase === 'result' && result && (
          <div className="space-y-6">
            <div
              className={`rounded-3xl border-2 border-stone-900 p-8 text-center shadow-sm ${
                result.passed ? 'bg-[#DCFCE7]' : 'bg-[#FEE2E2]'
              }`}
            >
              {result.passed ? (
                <Award className="mx-auto h-12 w-12 text-[#16A34A]" />
              ) : (
                <XCircle className="mx-auto h-12 w-12 text-[#B91C1C]" />
              )}
              <h2 className="mt-3 text-2xl font-extrabold text-stone-900">
                {result.passed ? 'Congratulations — You Passed!' : 'Not Quite There Yet'}
              </h2>
              <p className="mt-1 text-sm text-stone-800">
                You scored <strong>{result.score}%</strong> ({result.correctCount} of {result.totalQuestions} correct).
                Passing score is {result.passingScore}%.
              </p>

              <div className="mt-6 flex flex-wrap justify-center gap-3">
                {result.certificateId && (
                  <Link
                    to={`/cert/${result.certificateId}`}
                    className="btn-3d-green inline-flex items-center gap-2 bg-[#16A34A] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#15803D]"
                  >
                    <Award className="h-4 w-4" />
                    View Certificate ({result.certificateId})
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setAnswers({});
                    setResult(null);
                    setPhase('quiz');
                  }}
                  className="btn-3d inline-flex items-center gap-2 border-2 border-stone-900 bg-white px-5 py-2.5 text-sm font-bold text-stone-800 hover:bg-[#DBEAFE]"
                >
                  <RotateCcw className="h-4 w-4" />
                  Retake Quiz
                </button>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-extrabold text-stone-900">Answer Breakdown</h3>
              {result.breakdown.map((item, idx) => (
                <div key={item.questionId} className="rounded-2xl border-2 border-stone-900 bg-white p-5 shadow-xs">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-bold text-stone-900">
                      {idx + 1}. {item.question}
                    </p>
                    {item.isCorrect ? (
                      <span className="rounded-full bg-[#DCFCE7] px-3 py-0.5 text-xs font-bold text-[#15803D]">
                        Correct
                      </span>
                    ) : (
                      <span className="rounded-full bg-[#FEE2E2] px-3 py-0.5 text-xs font-bold text-[#B91C1C]">
                        Incorrect
                      </span>
                    )}
                  </div>
                  {item.explanation && (
                    <p className="mt-2 text-xs leading-relaxed text-stone-700">
                      <strong>Explanation:</strong> {item.explanation}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
