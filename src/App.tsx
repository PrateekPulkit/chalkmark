import { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { api, getToken, setToken, type User } from './lib/api';
import { LandingPage } from './pages/LandingPage';
import { DashboardPage } from './pages/DashboardPage';
import { PlaybookEditorPage } from './pages/PlaybookEditorPage';
import { PublicLearnerPage } from './pages/PublicLearnerPage';
import { CertificatePage } from './pages/CertificatePage';

export function App() {
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setChecking(false);
      return;
    }
    api
      .me()
      .then((res) => setUser(res.user))
      .catch(() => {
        setToken(null);
        setUser(null);
      })
      .finally(() => setChecking(false));
  }, []);

  if (checking) {
    return <div className="flex min-h-screen items-center justify-center text-sm text-slate-500">Loading...</div>;
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={user ? <Navigate to="/dashboard" replace /> : <LandingPage onAuth={setUser} />}
        />
        <Route
          path="/dashboard"
          element={
            user ? <DashboardPage user={user} onLogout={() => setUser(null)} /> : <Navigate to="/" replace />
          }
        />
        <Route
          path="/playbooks/:id/edit"
          element={user ? <PlaybookEditorPage /> : <Navigate to="/" replace />}
        />
        <Route path="/p/:slug" element={<PublicLearnerPage />} />
        <Route path="/cert/:certId" element={<CertificatePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
