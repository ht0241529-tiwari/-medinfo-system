import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, MapPin, Heart, ShieldCheck, ArrowRight, Zap, ChevronRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const Home = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [quickSearch, setQuickSearch] = useState('');

  const capitalizedName = user?.name 
    ? user.name.split(' ').map(n => n.charAt(0).toUpperCase() + n.slice(1).toLowerCase()).join(' ')
    : '';
  const firstName = capitalizedName.split(' ')[0];

  const handleQuickSearch = (e) => {
    e.preventDefault();
    if (quickSearch.trim()) {
      navigate(`/search-medicine?query=${encodeURIComponent(quickSearch.trim())}`);
    }
  };

  return (
    <div className="bg-slate-50 min-h-screen">
      {/* Hero Section - Dark Teal */}
      <div style={{ backgroundColor: '#0F6E56' }} className="border-b border-[#085041]">
        <div className="max-w-[1000px] mx-auto px-10 pt-16 pb-12 text-center relative overflow-hidden">
          <div className="inline-flex items-center gap-1.5 px-4 py-1.5 mb-6 rounded bg-white/10 text-white text-[10px] font-bold uppercase tracking-wider border border-white/10">
            <Zap size={14} className="text-emerald-300" /> Instant healthcare access
          </div>

          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4 tracking-tight leading-tight">
            {user ? `Good morning, ${firstName}` : 'Welcome to Medinfo'}
          </h1>
          
          <p className="text-emerald-50 text-lg md:text-xl max-w-2xl mx-auto mb-10 leading-relaxed font-medium">
            Find verified medicine information and check availability at nearby pharmacies in seconds.
          </p>

          {/* New Hero Search Bar */}
          <form onSubmit={handleQuickSearch} className="max-w-2xl mx-auto mb-6">
            <div className="relative group">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-patient-mid transition-colors" size={22} />
              <input 
                type="text"
                value={quickSearch}
                onChange={(e) => setQuickSearch(e.target.value)}
                placeholder="Search for 'Paracetamol' or 'Fever'..."
                className="w-full pl-12 pr-4 py-5 bg-white text-slate-800 border-0 rounded-lg shadow-2xl focus:ring-4 focus:ring-emerald-500/20 outline-none text-lg font-medium transition-all"
              />
              <button 
                type="submit"
                className="absolute right-3 top-1/2 -translate-y-1/2 px-6 py-2.5 bg-patient-mid hover:bg-patient-dark text-white font-bold rounded-md shadow-lg transition-all"
              >
                Search
              </button>
            </div>
          </form>

          <div className="flex flex-wrap justify-center gap-2 mb-12">
            {['Fever', 'Antibiotics', 'Pain Relief', 'Diabetes'].map(tag => (
              <button 
                key={tag}
                onClick={() => navigate(`/search-medicine?query=${tag}`)}
                className="px-4 py-1.5 bg-white/10 hover:bg-white/20 text-white border border-white/10 rounded-full text-xs font-bold transition-all"
              >
                {tag}
              </button>
            ))}
          </div>

          {/* New 3-Tile Quick Action Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10">
            <button 
              onClick={() => navigate('/find-medicine')}
              className="p-5 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/30 rounded-xl flex items-center justify-between gap-2 transition-all group"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-emerald-500/20 rounded-lg flex items-center justify-center">
                  <MapPin size={20} className="text-emerald-400" />
                </div>
                <div className="text-left">
                  <span className="block text-sm font-bold text-white leading-none mb-1">Find pharmacy</span>
                  <span className="text-[10px] text-emerald-100/50 font-medium">Check real-time stock</span>
                </div>
              </div>
              <ChevronRight size={18} className="text-white/30 group-hover:text-white group-hover:translate-x-1 transition-all" />
            </button>
            <button 
              onClick={() => navigate('/my-medicines')}
              className="p-5 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/30 rounded-xl flex items-center justify-between gap-2 transition-all group"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-rose-500/20 rounded-lg flex items-center justify-center">
                  <Heart size={20} className="text-rose-400" />
                </div>
                <div className="text-left">
                  <span className="block text-sm font-bold text-white leading-none mb-1">Saved library</span>
                  <span className="text-[10px] text-rose-100/50 font-medium">Manage your collection</span>
                </div>
              </div>
              <ChevronRight size={18} className="text-white/30 group-hover:text-white group-hover:translate-x-1 transition-all" />
            </button>
            <button 
              onClick={() => navigate('/search-medicine')}
              className="p-5 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/30 rounded-xl flex items-center justify-between gap-2 transition-all group"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-500/20 rounded-lg flex items-center justify-center">
                  <Search size={20} className="text-blue-400" />
                </div>
                <div className="text-left">
                  <span className="block text-sm font-bold text-white leading-none mb-1">Recent history</span>
                  <span className="text-[10px] text-blue-100/50 font-medium">View your past activity</span>
                </div>
              </div>
              <ChevronRight size={18} className="text-white/30 group-hover:text-white group-hover:translate-x-1 transition-all" />
            </button>
          </div>

          {/* Bottom Stat Bar */}
          <div style={{ backgroundColor: '#085041' }} className="absolute bottom-0 left-0 w-full flex items-center justify-center gap-12 py-3 border-t border-white/5">
            <div className="flex items-center gap-1.5 text-[10px] font-bold text-emerald-100/60 uppercase tracking-widest">
              <ShieldCheck size={14} className="text-emerald-400" /> 10,000+ medicines verified
            </div>
            <div className="flex items-center gap-1.5 text-[10px] font-bold text-emerald-100/60 uppercase tracking-widest">
              <Zap size={14} className="text-amber-400" /> FDA data source
            </div>
            <div className="flex items-center gap-1.5 text-[10px] font-bold text-emerald-100/60 uppercase tracking-widest">
              <MapPin size={14} className="text-blue-400" /> Live pharmacy stock
            </div>
          </div>
        </div>
      </div>

      {/* Feature Cards Section */}
      <div style={{ backgroundColor: '#f7fdf9' }} className="max-w-full border-b border-slate-100">
        <div className="max-w-6xl mx-auto px-6 py-20">
          <h3 className="text-2xl font-bold text-center text-slate-800 mb-12">Your health toolkit</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          
          <div style={{ borderTop: '3px solid #1D9E75' }} className="bg-white p-10 rounded border border-slate-200 flex flex-col items-center text-center shadow-sm">
            <div className="w-16 h-16 bg-patient-mid text-white rounded flex items-center justify-center mb-8">
              <ShieldCheck size={32} />
            </div>
            <h4 className="text-xl font-bold text-slate-800 mb-4">Verified Data</h4>
            <p className="text-slate-500 text-sm leading-relaxed mb-8">
              Access comprehensive, FDA-verified information for thousands of medicines.
            </p>
            <button onClick={() => navigate('/search-medicine')} className="mt-auto flex items-center gap-2 text-patient-mid font-bold hover:gap-3 transition-all">
              Start searching <ArrowRight size={18} />
            </button>
          </div>

          <div style={{ borderTop: '3px solid #1D9E75' }} className="bg-white p-10 rounded border border-slate-200 flex flex-col items-center text-center shadow-sm">
            <div className="w-16 h-16 bg-patient-mid text-white rounded flex items-center justify-center mb-8">
              <MapPin size={32} />
            </div>
            <h4 className="text-xl font-bold text-slate-800 mb-4">Pharmacy Finder</h4>
            <p className="text-slate-500 text-sm leading-relaxed mb-8">
              Locate pharmacies near you and check real-time stock availability instantly.
            </p>
            <button onClick={() => navigate('/find-medicine')} className="mt-auto flex items-center gap-2 text-patient-mid font-bold hover:gap-3 transition-all">
              Locate pharmacy <ArrowRight size={18} />
            </button>
          </div>

          <div style={{ borderTop: '3px solid #1D9E75' }} className="bg-white p-10 rounded border border-slate-200 flex flex-col items-center text-center shadow-sm">
            <div className="w-16 h-16 bg-patient-mid text-white rounded flex items-center justify-center mb-8">
              <Heart size={32} />
            </div>
            <h4 className="text-xl font-bold text-slate-800 mb-4">Saved Library</h4>
            <p className="text-slate-500 text-sm leading-relaxed mb-8">
              Keep a personal list of your frequently used medicines for quick access.
            </p>
            <button onClick={() => navigate('/my-medicines')} className="mt-auto flex items-center gap-2 text-patient-mid font-bold hover:gap-3 transition-all">
              View library <ArrowRight size={18} />
            </button>
          </div>

        </div>
      </div>
      </div>
    </div>
  );
};

export default Home;
