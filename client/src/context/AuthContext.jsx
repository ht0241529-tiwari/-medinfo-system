import { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Restore auth from localStorage on mount
    const storedToken = localStorage.getItem('medinfo_token');
    const storedUser = localStorage.getItem('medinfo_user');
    if (storedToken && storedUser) {
      try {
        setToken(storedToken);
        setUser(JSON.parse(storedUser));
      } catch {
        localStorage.removeItem('medinfo_token');
        localStorage.removeItem('medinfo_user');
      }
    }
    setLoading(false);
  }, []);

  const login = (userData, authToken) => {
    setUser(userData);
    setToken(authToken);
    localStorage.setItem('medinfo_token', authToken);
    localStorage.setItem('medinfo_user', JSON.stringify(userData));
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('medinfo_token');
    localStorage.removeItem('medinfo_user');
  };

  const isAuthenticated = !!user && !!token;
  const isCustomer = user?.role === 'customer';
  const isMedicalStore = user?.role === 'medical_store';

  return (
    <AuthContext.Provider value={{ user, token, loading, login, logout, isAuthenticated, isCustomer, isMedicalStore }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};

export default AuthContext;
