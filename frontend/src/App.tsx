import { useState, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { Layout } from './components/Layout';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { HomePage } from './pages/HomePage';
import { ExplorePage } from './pages/ExplorePage';
import { SearchPage } from './pages/SearchPage';
import { ProfilePage } from './pages/ProfilePage';
import { AdminPage } from './pages/AdminPage';

function FullScreenSpinner() {
  return (
    <div className="min-h-screen bg-[#FAFAFA] flex flex-col items-center justify-center gap-3">
      <span className="font-brand text-4xl text-[#262626]">instaBK</span>
      <Loader2 className="w-6 h-6 animate-spin text-[#8E8E8E]" />
    </div>
  );
}

function RequireAuth({ children }: { children: ReactNode }) {
  const { isAuthenticated, isLoading, authUnavailable } = useAuth();
  if (isLoading) return <FullScreenSpinner />;
  if (!isAuthenticated) {
    if (authUnavailable) return <AuthUnavailable />;
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}

function GuestOnly({ children }: { children: ReactNode }) {
  const { isAuthenticated, isLoading, authUnavailable } = useAuth();
  if (isLoading) return <FullScreenSpinner />;
  if (isAuthenticated) return <Navigate to="/" replace />;
  if (authUnavailable) return <AuthUnavailable />;
  return <>{children}</>;
}

function AuthUnavailable() {
  const { refreshMe } = useAuth();
  const [retrying, setRetrying] = useState(false);

  const handleRetry = async () => {
    setRetrying(true);
    try {
      await refreshMe();
    } finally {
      setRetrying(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] flex flex-col items-center justify-center gap-4 px-6 text-center">
      <span className="font-brand text-4xl text-[#262626]">instaBK</span>
      <p className="max-w-md text-sm text-[#525252]">
        Máy chủ chưa thể xác thực phiên. Token đăng nhập vẫn được giữ lại. Hãy thử lại
        sau ít phút.
      </p>
      <button
        type="button"
        onClick={handleRetry}
        disabled={retrying}
        className="rounded-lg bg-[#0095F6] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1877F2] disabled:opacity-60"
      >
        {retrying ? 'Đang thử lại...' : 'Thử kết nối lại'}
      </button>
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            <Route
              path="/login"
              element={
                <GuestOnly>
                  <LoginPage />
                </GuestOnly>
              }
            />
            <Route
              path="/register"
              element={
                <GuestOnly>
                  <RegisterPage />
                </GuestOnly>
              }
            />

            <Route
              element={
                <RequireAuth>
                  <Layout />
                </RequireAuth>
              }
            >
              <Route path="/" element={<HomePage />} />
              <Route path="/explore" element={<ExplorePage />} />
              <Route path="/search" element={<SearchPage />} />
              <Route path="/profile/:id" element={<ProfilePage />} />
              <Route path="/admin" element={<AdminPage />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}

export default App;
