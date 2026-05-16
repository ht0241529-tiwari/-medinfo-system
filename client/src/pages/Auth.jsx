import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { toast } from 'react-toastify';
import { authAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Mail, Lock, User, Store, ArrowRight, Activity, ShieldCheck, MapPin } from 'lucide-react';

const Auth = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  
  // Decide initial mode based on the route (/login vs /signup)
  const isSignupRoute = location.pathname.includes('signup');
  const [authMode, setAuthMode] = useState(isSignupRoute ? 'signup' : 'login');
  
  const [role, setRole] = useState('customer');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  // Reset errors and partial form when switching modes
  useEffect(() => {
    setErrors({});
  }, [authMode, role]);

  const validate = () => {
    const errs = {};
    if (authMode === 'signup' && !form.name.trim()) errs.name = 'Name is required';
    
    if (!form.email) errs.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errs.email = 'Invalid email format';
    
    if (!form.password) errs.password = 'Password is required';
    else if (form.password.length < 8) errs.password = 'Password must be at least 8 characters';
    
    return errs;
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) { 
      setErrors(errs); 
      return; 
    }
    
    setErrors({});
    setLoading(true);

    try {
      if (authMode === 'login') {
        const res = await authAPI.login({ email: form.email, password: form.password });
        const user = res.data.user;

        if (user.role !== role) {
          toast.error(`Access Denied: You selected ${role.replace('_', ' ')} but this account is registered as a ${user.role.replace('_', ' ')}.`);
          setLoading(false);
          return;
        }

        login(user, res.data.token);
        toast.success(`Welcome back, ${user.name}!`);
        
        if (user.role === 'medical_store') navigate('/pharmacy-dashboard');
        else navigate('/'); // Fallback back to home for customers
        
      } else {
        // Signup Flow
        await authAPI.signup({ name: form.name, email: form.email, password: form.password, role });
        toast.success(`Account created successfully! 🎉 Please Sign In to continue.`);
        setAuthMode('login'); // Switch gracefully to login tab
        setForm(p => ({ ...p, password: '' })); // Clear password
      }
    } catch (err) {
      toast.error(err.response?.data?.message || `${authMode === 'login' ? 'Login' : 'Signup'} failed. Please try again.`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-white">
      
      {/* LEFT PANEL: Branding & Premium Intro */}
      <div className="hidden md:flex md:w-1/2 lg:w-[45%] bg-patient-dark text-white flex-col justify-between p-12 relative overflow-hidden">
        
        {/* Background Decoration Elements */}
        <div className="absolute top-[-10%] right-[-10%] w-96 h-96 bg-patient-mid rounded-full mix-blend-multiply opacity-30 animate-pulse"></div>
        <div className="absolute bottom-[-10%] left-[-10%] w-96 h-96 bg-patient-mid rounded-full mix-blend-multiply opacity-30"></div>

        <div className="relative z-10 w-full max-w-lg mx-auto h-full flex flex-col justify-center">
          
          <div className="mb-12">
            <div className="w-16 h-16 bg-white/10 rounded flex items-center justify-center mb-6 border border-white/20">
               <Activity size={32} className="text-white" />
            </div>
            <h1 className="text-4xl lg:text-5xl font-extrabold mb-4 tracking-tight leading-tight">
              Welcome to <br/> Medinfo
            </h1>
            <p className="text-blue-100 text-lg lg:text-xl font-medium">
              Your Complete Medical Information Platform
            </p>
          </div>

          <div className="space-y-4">
             {/* Feature Card 1 */}
             <div className="bg-white/10 border border-white/20 p-5 rounded transition-all">
                <div className="flex items-center gap-4">
                   <div className="p-3 bg-white/20 rounded">
                      <Activity size={24} className="text-white" />
                   </div>
                   <div>
                      <h3 className="font-bold text-white mb-1">Medicine Information</h3>
                      <p className="text-sm text-blue-100">Comprehensive database of medicines and remedies.</p>
                   </div>
                </div>
             </div>

             {/* Feature Card 2 */}
             <div className="bg-white/10 border border-white/20 p-5 rounded transition-all">
                <div className="flex items-center gap-4">
                   <div className="p-3 bg-white/20 rounded">
                      <ShieldCheck size={24} className="text-white" />
                   </div>
                   <div>
                      <h3 className="font-bold text-white mb-1">Verified Source Data</h3>
                      <p className="text-sm text-blue-100">Trusted and verified medicine information from reliable sources.</p>
                   </div>
                </div>
             </div>

             {/* Feature Card 3 */}
             <div className="bg-white/10 border border-white/20 p-5 rounded transition-all">
                <div className="flex items-center gap-4">
                   <div className="p-3 bg-white/20 rounded">
                      <MapPin size={24} className="text-white" />
                   </div>
                   <div>
                      <h3 className="font-bold text-white mb-1">Emergency Locator</h3>
                      <p className="text-sm text-blue-100">Find nearby pharmacies with medicine availability instantly.</p>
                   </div>
                </div>
             </div>
          </div>
          
        </div>
      </div>

      {/* Mobile Branding (stacked vertically on small screens) */}
      <div className="md:hidden bg-patient-dark text-white p-8 text-center">
         <div className="w-14 h-14 mx-auto bg-white/10 rounded flex items-center justify-center mb-4 border border-white/20">
            <Activity size={28} className="text-white" />
         </div>
         <h1 className="text-3xl font-extrabold mb-2">Medinfo</h1>
         <p className="text-blue-100 text-sm">Your Complete Medical Information Platform</p>
      </div>

      {/* RIGHT PANEL: Auth Form */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12 relative">
        <div className="w-full max-w-lg lg:max-w-xl animate-fade-in my-auto">
          
          {/* Tab Switcher */}
          <div className="flex p-1 bg-slate-100 rounded mb-8 border border-slate-200">
             <button
               onClick={() => setAuthMode('login')}
               className={`flex-1 py-2.5 rounded text-sm font-bold transition-all ${
                 authMode === 'login' ? 'bg-white text-patient-dark' : 'text-slate-500 hover:text-slate-700'
               }`}
             >
               Sign In
             </button>
             <button
               onClick={() => setAuthMode('signup')}
               className={`flex-1 py-2.5 rounded text-sm font-bold transition-all ${
                 authMode === 'signup' ? 'bg-white text-patient-dark' : 'text-slate-500 hover:text-slate-700'
               }`}
             >
               Create Account
             </button>
          </div>

          <div className="mb-8">
            <h2 className="text-3xl font-extrabold text-slate-800 mb-2">
              {authMode === 'login' ? 'Welcome Back 👋' : 'Get Started 👋'}
            </h2>
            <p className="text-slate-500">
               {authMode === 'login' 
                 ? 'Please enter your credentials to access your account.' 
                 : 'Create a new account to unlock all features.'}
            </p>
          </div>

          {/* Role Toggle */}
          <div className="mb-6">
            <label className="block text-sm font-bold text-slate-700 mb-2">Select Your Role</label>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setRole('customer')}
                className={`flex-1 flex flex-col items-center justify-center gap-2 py-4 rounded border-2 transition-colors ${
                  role === 'customer' 
                    ? 'border-patient-mid bg-patient-light text-patient-dark' 
                    : 'border-slate-200 bg-white text-slate-500 hover:border-patient-light'
                }`}
              >
                <User size={24} className={role === 'customer' ? 'text-patient-dark' : 'text-slate-400'} /> 
                <span className="font-semibold text-sm">Customer</span>
              </button>
              
              <button
                type="button"
                onClick={() => setRole('medical_store')}
                className={`flex-1 flex flex-col items-center justify-center gap-2 py-4 rounded border-2 transition-colors ${
                  role === 'medical_store' 
                    ? 'border-patient-mid bg-patient-light text-patient-dark' 
                    : 'border-slate-200 bg-white text-slate-500 hover:border-patient-light'
                }`}
              >
                <Store size={24} className={role === 'medical_store' ? 'text-patient-dark' : 'text-slate-400'} /> 
                <span className="font-semibold text-sm">Store Owner</span>
              </button>
            </div>
            
            {/* Context Helper Text */}
            <p className="text-center text-xs text-slate-500 mt-3 font-medium">
               {role === 'customer' 
                 ? 'I want to search medicines and find nearby pharmacies.' 
                 : 'I want to manage my pharmacy and update inventory.'}
            </p>
          </div>

          {/* Core Form */}
          <form onSubmit={handleAuthSubmit} className="space-y-4">
            
            {authMode === 'signup' && (
              <div className="animate-fade-in">
                <label className="block text-sm font-bold text-slate-700 mb-1.5">Full Name</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <User size={18} className="text-slate-400" />
                  </div>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm(p => ({ ...p, name: e.target.value }))}
                    placeholder="John Doe"
                    className={`w-full pl-11 pr-4 py-3.5 rounded border bg-slate-50 focus:bg-white transition-colors outline-none font-medium ${
                      errors.name ? 'border-red-500 focus:ring-red-500' : 'border-slate-200 focus:border-patient-mid focus:ring-1 focus:ring-patient-light'
                    }`}
                  />
                </div>
                {errors.name && <p className="text-red-500 text-xs mt-1.5 font-semibold">{errors.name}</p>}
              </div>
            )}

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1.5">Email Address</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <Mail size={18} className="text-slate-400" />
                </div>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm(p => ({ ...p, email: e.target.value }))}
                  placeholder="name@example.com"
                  className={`w-full pl-11 pr-4 py-3.5 rounded border bg-slate-50 focus:bg-white transition-colors outline-none font-medium ${
                    errors.email ? 'border-red-500 focus:ring-red-500' : 'border-slate-200 focus:border-patient-mid focus:ring-1 focus:ring-patient-light'
                  }`}
                />
              </div>
              {errors.email && <p className="text-red-500 text-xs mt-1.5 font-semibold">{errors.email}</p>}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                 <label className="block text-sm font-bold text-slate-700">Password</label>
                 {authMode === 'login' && (
                   <span className="text-xs font-semibold text-patient-mid hover:text-patient-dark cursor-pointer transition-colors">Forgot Password?</span>
                 )}
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <Lock size={18} className="text-slate-400" />
                </div>
                <input
                  type="password"
                  value={form.password}
                  onChange={(e) => setForm(p => ({ ...p, password: e.target.value }))}
                  placeholder="Min. 8 characters"
                  className={`w-full pl-11 pr-4 py-3.5 rounded border bg-slate-50 focus:bg-white transition-colors outline-none font-medium ${
                    errors.password ? 'border-red-500 focus:ring-red-500' : 'border-slate-200 focus:border-patient-mid focus:ring-1 focus:ring-patient-light'
                  }`}
                />
              </div>
              {errors.password && <p className="text-red-500 text-xs mt-1.5 font-semibold">{errors.password}</p>}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 bg-patient-mid hover:bg-patient-dark text-white font-bold py-4 rounded transition-colors disabled:opacity-70 disabled:cursor-not-allowed mt-6"
            >
              {loading 
                 ? (authMode === 'login' ? 'Authenticating...' : 'Creating Account...') 
                 : (authMode === 'login' ? 'Sign In' : 'Create Account')}
                 
              {!loading && <ArrowRight size={18} />}
            </button>
          </form>

        </div>
      </div>
    </div>
  );
};

export default Auth;
