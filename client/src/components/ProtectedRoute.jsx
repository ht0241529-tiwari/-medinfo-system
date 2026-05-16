import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ProtectedRoute = ({ children, requiredRole }) => {
  const { isAuthenticated, user, loading } = useAuth();

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}>
        <div style={{ fontSize: '2rem', animation: 'pulse 1.5s infinite' }}>💊</div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // If a specific role is required and user doesn't have it, redirect to their correct dashboard
  if (requiredRole && user?.role !== requiredRole) {
    return <Navigate to={user?.role === 'medical_store' ? '/pharmacy-dashboard' : '/customer-dashboard'} replace />;
  }

  return children;
};

export default ProtectedRoute;
