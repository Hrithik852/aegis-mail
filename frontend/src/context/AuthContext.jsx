import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiRequest } from '../services/api.client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('pa_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [token, setToken] = useState(() => localStorage.getItem('pa_token') || null);
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchAccounts = useCallback(async (authToken) => {
    try {
      const list = await apiRequest('/accounts', { token: authToken });
      setAccounts(list);
    } catch (err) {
      console.error('Failed to load connected accounts:', err.message);
    }
  }, []);

  useEffect(() => {
    if (token) {
      fetchAccounts(token);
    }
  }, [token, fetchAccounts]);

  const saveSession = (authData) => {
    localStorage.setItem('pa_token', authData.token);
    localStorage.setItem('pa_user', JSON.stringify(authData.user));
    setToken(authData.token);
    setUser(authData.user);
    if (authData.connectedAccounts) {
      setAccounts(authData.connectedAccounts);
    }
  };

  const register = async (formData) => {
    setLoading(true);
    try {
      const data = await apiRequest('/auth/register', { method: 'POST', body: formData });
      saveSession(data);
      return data;
    } finally {
      setLoading(false);
    }
  };

  const login = async (formData) => {
    setLoading(true);
    try {
      const data = await apiRequest('/auth/login', { method: 'POST', body: formData });
      saveSession(data);
      return data;
    } finally {
      setLoading(false);
    }
  };

  const switchRole = async (targetRole) => {
    const data = await apiRequest('/auth/switch-role', {
      method: 'POST',
      body: { targetRole },
    });
    const updatedUser = { ...user, role: data.activeRole };
    localStorage.setItem('pa_token', data.token);
    localStorage.setItem('pa_user', JSON.stringify(updatedUser));
    setToken(data.token);
    setUser(updatedUser);
    return updatedUser;
  };

  const logout = () => {
    localStorage.removeItem('pa_token');
    localStorage.removeItem('pa_user');
    setToken(null);
    setUser(null);
    setAccounts([]);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        accounts,
        setAccounts,
        loading,
        register,
        login,
        switchRole,
        logout,
        refreshAccounts: () => fetchAccounts(token),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};
