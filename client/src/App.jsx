import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';

import Home from './pages/Home';
import SearchMedicine from './pages/SearchMedicine';
import Auth from './pages/Auth';
import MedicineDetail from './pages/MedicineDetail';
import MyMedicines from './pages/MyMedicines';
import Account from './pages/Account';
import PharmacyDashboard from './pages/PharmacyDashboard';
import PharmacyLocator from './pages/PharmacyLocator';

// Public-only Route: redirects if already logged in
const PublicOnlyRoute = ({ children }) => {
  const { isAuthenticated, user, loading } = useAuth();
  if (loading) return null;
  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }
  return children;
};

// Always redirect /dashboard to the pharmacy root
const DashboardRedirect = () => {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return null;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <Navigate to="/" replace />;
};

// Protect Home route: redirect store owners to dashboard
const HomeGuard = () => {
  const { isAuthenticated, user, loading } = useAuth();
  if (loading) return null;
  if (isAuthenticated && user?.role === 'medical_store') {
    return <Navigate to="/pharmacy-dashboard" replace />;
  }
  return <Home />;
};

const AppRoutes = () => {
  const location = useLocation();
  const hideFooterPaths = ['/login', '/signup'];
  const hideNavbarPaths = ['/pharmacy-dashboard'];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      {!hideNavbarPaths.includes(location.pathname) && <Navbar />}
      <main style={{ flex: 1 }}>
        <Routes>
          <Route path="/" element={<HomeGuard />} />
          <Route path="/search-medicine" element={<SearchMedicine />} />
          <Route path="/login" element={<PublicOnlyRoute><Auth /></PublicOnlyRoute>} />
          <Route path="/signup" element={<PublicOnlyRoute><Auth /></PublicOnlyRoute>} />
          <Route path="/medicine/:id" element={<MedicineDetail />} />
          <Route path="/find-medicine" element={<PharmacyLocator />} />
          <Route path="/pharmacies" element={<Navigate to="/find-medicine" replace />} />

          {/* Role-Based Routes */}
          <Route path="/pharmacy-dashboard" element={<ProtectedRoute requiredRole="medical_store"><PharmacyDashboard /></ProtectedRoute>} />
          <Route path="/dashboard" element={<DashboardRedirect />} />
          <Route path="/account" element={<ProtectedRoute requiredRole="customer"><Account /></ProtectedRoute>} />
          <Route path="/my-medicines" element={<ProtectedRoute requiredRole="customer"><MyMedicines /></ProtectedRoute>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      
      {!hideFooterPaths.includes(location.pathname) && <Footer />}

      <ToastContainer
        position="top-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        pauseOnHover
        theme="dark"
        toastStyle={{
          background: '#1F2937',
          border: '1px solid rgba(255,255,255,0.1)',
          borderRadius: '12px',
          color: '#F9FAFB',
        }}
      />
    </div>
  );
};

const App = () => (
  <BrowserRouter>
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  </BrowserRouter>
);

export default App;
