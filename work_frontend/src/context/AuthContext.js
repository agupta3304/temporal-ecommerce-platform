import { createContext, useCallback, useEffect, useState } from 'react';

const readUser = () => {
  try { return JSON.parse(localStorage.getItem('user') || 'null'); }
  catch { return null; }
};

export const AuthContext = createContext();
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(readUser);
  const isUserLogin = Boolean(user);
  const isAdminLogin = Boolean(user && String(user.role || '').toUpperCase().replace('ROLE_', '') === 'ADMIN');

  useEffect(() => {
    const expire = () => setUser(null);
    window.addEventListener('auth:expired', expire);
    return () => window.removeEventListener('auth:expired', expire);
  }, []);

  const login = useCallback((userData, token) => {
    setUser(userData);
    localStorage.setItem('user', JSON.stringify(userData));
    if (token) localStorage.setItem('token', token);
  }, []);
  const adminLogin = login;
  const logout = useCallback(() => {
    setUser(null);
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    localStorage.removeItem('usertype');
    localStorage.removeItem('cartItems');
    window.dispatchEvent(new Event('auth:logout'));
  }, []);

  return <AuthContext.Provider value={{ user, isUserLogin, isAdminLogin, login, adminLogin, logout }}>{children}</AuthContext.Provider>;
};
