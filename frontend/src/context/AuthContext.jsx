import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { authService } from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [stats, setStats] = useState({ totalAnalyses: 0, completedVideosCount: 0 });
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const data = await authService.getMe();
      setUser(data.user);
      if (data.stats) setStats(data.stats);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (credentials) => {
    const data = await authService.login(credentials);
    setUser(data.user);
    await refreshUser();
    return data;
  };

  const register = async (payload) => {
    const data = await authService.register(payload);
    if (data.user) {
      setUser(data.user);
      await refreshUser();
    }
    return data;
  };

  const verifyEmail = async (payload) => {
    const data = await authService.verifyEmail(payload);
    if (data.user) {
      setUser(data.user);
      await refreshUser();
    }
    return data;
  };

  const logout = async () => {
    try {
      await authService.logout();
    } finally {
      setUser(null);
      setStats({ totalAnalyses: 0, completedVideosCount: 0 });
    }
  };

  const updateUserLocal = (nextUser) => {
    setUser(nextUser);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        stats,
        loading,
        isAuthenticated: Boolean(user),
        login,
        register,
        verifyEmail,
        logout,
        refreshUser,
        updateUserLocal,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
