import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../api/client';

const AdminAuthContext = createContext(null);

export function AdminAuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchAdminSession = useCallback(async () => {
    try {
      const { data } = await api.get('/admin/auth/me');
      setAdmin(data.admin);
    } catch {
      sessionStorage.removeItem('gp_admin_token');
      setAdmin(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (
      window.location.pathname.startsWith('/admin') ||
      sessionStorage.getItem('gp_admin_token')
    ) {
      fetchAdminSession();
    } else {
      setLoading(false);
    }
  }, [fetchAdminSession]);

  const login = async (identifier, password) => {
    const { data } = await api.post('/admin/auth/login', { identifier, password });
    if (data.token) {
      sessionStorage.setItem('gp_admin_token', data.token);
    }
    setAdmin(data.admin);
    return data.admin;
  };

  const logout = async () => {
    try {
      await api.post('/admin/auth/logout');
    } finally {
      sessionStorage.removeItem('gp_admin_token');
      setAdmin(null);
    }
  };

  return (
    <AdminAuthContext.Provider value={{ admin, loading, login, logout, refreshAdmin: fetchAdminSession }}>
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error('useAdminAuth must be used inside AdminAuthProvider');
  return ctx;
}
