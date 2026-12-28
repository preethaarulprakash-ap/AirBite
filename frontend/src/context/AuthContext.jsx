import { createContext, useContext, useEffect, useState } from 'react';
import { apiRequest, getToken, setToken } from '../services/api';
import { changeAppLanguage } from '../i18n';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setLoading(false);
      return;
    }
    apiRequest('/api/auth/me')
      .then((res) => {
        setUser(res.user);
        if (res.user?.preferred_language) {
          changeAppLanguage(res.user.preferred_language);
        }
      })
      .catch(() => {
        setToken('');
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (email, password, role) => {
    const res = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: { email, password, role },
    });
    setToken(res.access_token);
    setUser(res.user);
    if (res.user?.preferred_language) {
      changeAppLanguage(res.user.preferred_language);
    }
    return res.user;
  };

  const registerPassenger = async (payload) => {
    const res = await apiRequest('/api/auth/register/passenger', {
      method: 'POST',
      body: payload,
    });
    setToken(res.access_token);
    setUser(res.user);
    if (res.user?.preferred_language) {
      changeAppLanguage(res.user.preferred_language);
    }
    return res.user;
  };

  const registerOwner = async (payload) => {
    const res = await apiRequest('/api/auth/register/owner', {
      method: 'POST',
      body: payload,
    });
    setToken(res.access_token);
    setUser(res.user);
    if (res.user?.preferred_language) {
      changeAppLanguage(res.user.preferred_language);
    }
    return res;
  };

  const updateProfile = async (payload) => {
    const res = await apiRequest('/api/auth/profile', {
      method: 'PUT',
      body: payload,
    });
    setUser(res.user);
    if (res.user?.preferred_language) {
      changeAppLanguage(res.user.preferred_language);
    }
    return res.user;
  };

  const setLanguage = async (lang) => {
    changeAppLanguage(lang);
    if (user) {
      try {
        const res = await apiRequest('/api/auth/profile', {
          method: 'PUT',
          body: { preferred_language: lang },
        });
        setUser(res.user);
      } catch {
        // Keep local language change even if network hiccups
      }
    }
  };

  const logout = () => {
    setToken('');
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        isPassenger: user?.role === 'passenger',
        isOwner: user?.role === 'owner',
        login,
        registerPassenger,
        registerOwner,
        updateProfile,
        setLanguage,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
