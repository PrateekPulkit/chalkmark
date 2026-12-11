export interface User {
  id: string;
  email: string;
  name: string;
  workspaceName: string;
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

export interface PlaybookStep {
  id?: string;
  stepOrder?: number;
  title: string;
  content: string;
  estimatedMinutes: number;
}

export interface QuizQuestion {
  id?: string;
  questionOrder?: number;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface CompletionRecord {
  id: string;
  learnerName: string;
  learnerEmail: string;
  score: number;
  correctCount: number;
  totalQuestions: number;
  passed: boolean;
  certificateId: string | null;
  completedAt: string;
}

export interface PlaybookDetail extends PlaybookSummary {
  steps: PlaybookStep[];
  quizQuestions: QuizQuestion[];
  completions: CompletionRecord[];
}

export interface PublicPlaybook {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  passingScore: number;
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
  }>;
}

export interface QuizSubmissionResult {
  completionId: string;
  playbookId: string;
  playbookTitle: string;
  learnerName: string;
  learnerEmail: string;
  score: number;
  passingScore: number;
  correctCount: number;
  totalQuestions: number;
  passed: boolean;
  certificateId: string | null;
  completedAt: string;
  breakdown: Array<{
    questionId: string;
    question: string;
    selectedIndex: number;
    correctIndex: number;
    isCorrect: boolean;
    explanation: string;
  }>;
}

export interface CertificateData {
  certificateId: string;
  learnerName: string;
  learnerEmail: string;
  score: number;
  correctCount: number;
  totalQuestions: number;
  completedAt: string;
  playbookTitle: string;
  playbookSlug: string;
  playbookCategory: string;
  workspaceName: string;
}

const TOKEN_KEY = 'chalkmark_token';

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null): void {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(url, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  login: (email: string, password: string) =>
    request<{ token: string; user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  register: (email: string, password: string, name: string, workspaceName?: string) =>
    request<{ token: string; user: User }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, name, workspaceName }),
    }),
  me: () => request<{ user: User }>('/api/auth/me'),
  listPlaybooks: () => request<{ playbooks: PlaybookSummary[] }>('/api/playbooks'),
  getPlaybook: (id: string) => request<{ playbook: PlaybookDetail }>(`/api/playbooks/${id}`),
  createPlaybook: (payload: {
    title: string;
    description: string;
    category: string;
    passingScore: number;
    status: 'published' | 'draft';
    steps: PlaybookStep[];
    quizQuestions: QuizQuestion[];
  }) =>
    request<{ playbook: PlaybookDetail }>('/api/playbooks', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updatePlaybook: (
    id: string,
    payload: Partial<{
      title: string;
      description: string;
      category: string;
      passingScore: number;
      status: 'published' | 'draft';
      steps: PlaybookStep[];
      quizQuestions: QuizQuestion[];
    }>
  ) =>
    request<{ playbook: PlaybookDetail }>(`/api/playbooks/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deletePlaybook: (id: string) =>
    request<{ deleted: boolean }>(`/api/playbooks/${id}`, { method: 'DELETE' }),
  getPublicPlaybook: (slug: string) =>
    request<{ playbook: PublicPlaybook }>(`/api/public/playbooks/${slug}`),
  submitPublicQuiz: (slug: string, learnerName: string, learnerEmail: string, answers: number[]) =>
    request<{ result: QuizSubmissionResult }>(`/api/public/playbooks/${slug}/submit`, {
      method: 'POST',
      body: JSON.stringify({ learnerName, learnerEmail, answers }),
    }),
  getCertificate: (certId: string) =>
    request<{ certificate: CertificateData }>(`/api/public/certificates/${certId}`),
};
