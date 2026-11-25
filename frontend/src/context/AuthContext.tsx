import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { authService } from '../services/endpoints';
import {
  ACCESS_TOKEN_KEY,
  REFRESH_TOKEN_KEY,
  SESSION_EXPIRED_EVENT,
  isUnauthorizedError,
} from '../lib/api';
import type { AuthMeResponse } from '../types/api';

interface AuthContextValue {
  user: AuthMeResponse | null;
  isLoading: boolean;
  authUnavailable: boolean;
  isAuthenticated: boolean;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (payload: {
    email: string;
    username: string;
    password: string;
    full_name?: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
  refreshMe: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthMeResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [authUnavailable, setAuthUnavailable] = useState(false);

  const refreshMe = useCallback(async () => {
    const token = localStorage.getItem(ACCESS_TOKEN_KEY);
    if (!token) {
      setUser(null);
      setAuthUnavailable(false);
      return;
    }
    try {
      const me = await authService.getMe();
      setUser(me);
      setAuthUnavailable(false);
    } catch (error) {
      if (isUnauthorizedError(error)) {
        localStorage.removeItem(ACCESS_TOKEN_KEY);
        localStorage.removeItem(REFRESH_TOKEN_KEY);
        setUser(null);
        setAuthUnavailable(false);
      } else {
        setAuthUnavailable(true);
      }
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        if (localStorage.getItem(ACCESS_TOKEN_KEY)) {
          const me = await authService.getMe();
          if (active) {
            setUser(me);
            setAuthUnavailable(false);
          }
        }
      } catch (error) {
        if (isUnauthorizedError(error)) {
          localStorage.removeItem(ACCESS_TOKEN_KEY);
          localStorage.removeItem(REFRESH_TOKEN_KEY);
          if (active) {
            setUser(null);
            setAuthUnavailable(false);
          }
        } else if (active) {
          setAuthUnavailable(true);
        }
      } finally {
        if (active) setIsLoading(false);
      }
    })();

    const handleSessionExpired = () => {
      setUser(null);
      setAuthUnavailable(false);
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, handleSessionExpired);

    return () => {
      active = false;
      window.removeEventListener(SESSION_EXPIRED_EVENT, handleSessionExpired);
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const result = await authService.login({ email, password });
    localStorage.setItem(ACCESS_TOKEN_KEY, result.accessToken);
    localStorage.setItem(REFRESH_TOKEN_KEY, result.refreshToken);
    const me = await authService.getMe();
    setUser(me);
    setAuthUnavailable(false);
  }, []);

  const register = useCallback(
    async (payload: {
      email: string;
      username: string;
      password: string;
      full_name?: string;
    }) => {
      const result = await authService.register(payload);
      localStorage.setItem(ACCESS_TOKEN_KEY, result.accessToken);
      localStorage.setItem(REFRESH_TOKEN_KEY, result.refreshToken);
      const me = await authService.getMe();
      setUser(me);
      setAuthUnavailable(false);
    },
    [],
  );

  const logout = useCallback(async () => {
    const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY) ?? undefined;
    try {
      if (localStorage.getItem(ACCESS_TOKEN_KEY)) {
        await authService.logout(refreshToken);
      }
    } catch {
      // Clear local session regardless of server logout response
    } finally {
      localStorage.removeItem(ACCESS_TOKEN_KEY);
      localStorage.removeItem(REFRESH_TOKEN_KEY);
      setUser(null);
      setAuthUnavailable(false);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        authUnavailable,
        isAuthenticated: Boolean(user),
        isAdmin: user?.account.role === 'admin',
        login,
        register,
        logout,
        refreshMe,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
