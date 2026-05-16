import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useState } from 'react';
import { Menu, X, Home, Heart, Store, LogOut, Pill, Search, MapPin, User as UserIcon } from 'lucide-react';

const Navbar = () => {
  const { user, isAuthenticated, logout, isCustomer, isMedicalStore } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    navigate('/login');
  };

  const isActive = (path) => location.pathname === path;

  const isAuthPage = location.pathname === '/login' || location.pathname === '/signup';
  const showNavLinks = !isAuthPage;

  const themeBgClass = isMedicalStore ? 'bg-pharmacy-mid hover:bg-pharmacy-dark' : 'bg-patient-mid hover:bg-patient-dark';
  const themeTextClass = isMedicalStore ? 'text-pharmacy-mid' : 'text-patient-mid';
  const themeLightBgClass = isMedicalStore ? 'bg-pharmacy-light text-pharmacy-dark' : 'bg-patient-light text-patient-dark';

  const navLinks = [
    { to: '/', label: 'Home', icon: Home, show: showNavLinks && (!isAuthenticated || isCustomer) },
    { to: '/search-medicine', label: 'Search Medicine', icon: Search, show: showNavLinks && (!isAuthenticated || isCustomer) },
    { to: '/find-medicine', label: 'Find Medicine', icon: MapPin, show: showNavLinks && (!isAuthenticated || isCustomer) },
    { to: '/my-medicines', label: 'My Medicines', icon: Heart, show: showNavLinks && isAuthenticated && isCustomer },
    { to: '/account', label: 'Account', icon: UserIcon, show: showNavLinks && isAuthenticated && isCustomer },
    { to: '/pharmacy-dashboard', label: 'My Pharmacy', icon: Store, show: showNavLinks && isAuthenticated && isMedicalStore },
  ];

  if (isAuthPage) return null;

  return (
    <nav className="bg-white border-b border-slate-200 sticky top-0 z-50">
      <div className="max-w-[1400px] mx-auto px-6 h-16 md:h-20 flex items-center justify-between">
        
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2 group">
          <div className={`${themeBgClass} text-white rounded p-1.5 transition-colors`}>
            <Pill size={22} className="rotate-45" />
          </div>
          <span className="font-outfit text-xl md:text-2xl font-bold tracking-tight text-slate-800">
            Med<span className={themeTextClass}>info</span>
          </span>
        </Link>

        {/* Desktop Nav Links */}
        <div className="hidden md:flex items-center gap-2 ml-8">
          {navLinks.filter(l => l.show).map(link => (
            <NavLink key={link.to} to={link.to} label={link.label} Icon={link.icon} active={isActive(link.to)} themeLightBgClass={themeLightBgClass} themeTextClass={themeTextClass} />
          ))}
        </div>

        {/* Spacer for desktop */}
        <div className="hidden md:flex flex-1"></div>

        {/* Auth Buttons + Hamburger */}
        <div className="flex items-center gap-4">
          {isAuthenticated ? (
            <>
              <div className="hidden md:flex items-center gap-2 bg-white border border-slate-200 rounded py-1 pr-4 pl-1">
                <div className={`w-8 h-8 rounded ${themeLightBgClass} flex items-center justify-center font-bold text-sm`}>
                  {user?.name?.charAt(0).toUpperCase()}
                </div>
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-slate-700 leading-tight">{user?.name?.split(' ')[0]?.replace('=', '')}</span>
                  <span className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold leading-tight">
                    {user?.role === 'medical_store' ? 'Store Owner' : 'Customer'}
                  </span>
                </div>
              </div>
              <button 
                onClick={handleLogout} 
                className="hidden md:flex items-center gap-1.5 px-3 py-2 text-sm font-semibold text-rose-600 hover:bg-rose-50 rounded transition-colors"
              >
                <LogOut size={16} /> Logout
              </button>
            </>
          ) : !isAuthPage ? (
            <div className="hidden md:flex items-center gap-3">
              <Link to="/login" className="px-4 py-2 text-sm font-semibold text-slate-600 hover:text-slate-900 transition-colors">
                Login
              </Link>
              <Link to="/signup" className={`px-5 py-2 text-sm text-white font-semibold rounded ${themeBgClass} transition-colors`}>
                Sign Up
              </Link>
            </div>
          ) : null}

          {/* Hamburger (Mobile only) */}
          <button
            className="md:hidden p-2 text-slate-600 hover:bg-slate-100 rounded transition-colors"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Toggle menu"
          >
            {menuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {menuOpen && (
        <div className="md:hidden absolute top-[calc(100%+1px)] left-0 w-full bg-white border-b border-slate-200 px-4 py-4 flex flex-col gap-2 z-40">
          {navLinks.filter(l => l.show).map(link => (
             <Link
               key={link.to}
               to={link.to}
               onClick={() => setMenuOpen(false)}
               className={`flex items-center gap-3 px-4 py-3 rounded font-semibold transition-colors ${
                 isActive(link.to) ? themeLightBgClass : 'text-slate-600 hover:bg-slate-50'
               }`}
             >
               <link.icon size={20} /> {link.label}
             </Link>
          ))}

          <div className="h-px bg-slate-100 my-2"></div>

          {isAuthenticated ? (
            <div className="flex flex-col gap-4 px-2">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded flex items-center justify-center font-bold ${themeLightBgClass}`}>
                  {user?.name?.charAt(0).toUpperCase()}
                </div>
                <div>
                  <div className="font-bold text-slate-800">{user?.name}</div>
                  <div className="text-xs text-slate-500 uppercase font-semibold">{user?.role === 'medical_store' ? 'Store Owner' : 'Customer'}</div>
                </div>
              </div>
              <button 
                onClick={handleLogout} 
                className="flex items-center justify-center gap-2 w-full py-3 bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold rounded transition-colors text-sm"
              >
                <LogOut size={18} /> Logout
              </button>
            </div>
          ) : !isAuthPage ? (
            <div className="flex flex-col gap-2">
              <Link to="/login" onClick={() => setMenuOpen(false)} className="w-full text-center py-3 text-slate-700 bg-slate-50 hover:bg-slate-100 font-bold rounded transition-colors">
                Login
              </Link>
              <Link to="/signup" onClick={() => setMenuOpen(false)} className={`w-full text-center py-3 text-white font-bold rounded transition-colors ${themeBgClass}`}>
                Create Account
              </Link>
            </div>
          ) : null}
        </div>
      )}
    </nav>
  );
};

const NavLink = ({ to, label, Icon, active, themeLightBgClass, themeTextClass }) => (
  <Link
    to={to}
    className={`flex items-center gap-2 px-4 py-2 rounded text-sm font-semibold transition-all duration-200 ${
      active 
        ? themeLightBgClass 
        : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'
    }`}
  >
    <Icon size={16} />
    {label}
  </Link>
);

export default Navbar;
