import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { savedAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import MedicineCard from '../components/MedicineCard';
import LoadingSkeleton from '../components/LoadingSkeleton';
import { Heart, Search, ArrowRight } from 'lucide-react';

const MyMedicines = () => {
  const { isAuthenticated, isCustomer } = useAuth();
  const navigate = useNavigate();
  const [saved, setSaved] = useState([]);
  const [savedIds, setSavedIds] = useState(new Set());
  const [savedMap, setSavedMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [trending, setTrending] = useState([]);
  const [loadingTrending, setLoadingTrending] = useState(false);

  useEffect(() => {
    if (!isAuthenticated || !isCustomer) { navigate('/login'); return; }
    loadSaved();
    loadTrending();
  }, [isAuthenticated, isCustomer, navigate]);

  const loadTrending = async () => {
    setLoadingTrending(true);
    try {
      const res = await savedAPI.getAll(); // Using saved as a proxy for trending for now or just search
      // Let's actually search for common items
      const searchRes = await medicinesAPI.search('a'); // Get some random meds
      setTrending(searchRes.data.medicines?.slice(0, 3) || []);
    } catch {
      setTrending([]);
    } finally {
      setLoadingTrending(false);
    }
  };

  const loadSaved = async () => {
    setLoading(true);
    try {
      const res = await savedAPI.getAll();
      const items = res.data.saved || [];
      setSaved(items.map((s) => s.medicineId).filter(Boolean));
      const ids = new Set(items.map((s) => s.medicineId._id || s.medicineId));
      const map = {};
      items.forEach((s) => { const mid = s.medicineId._id || s.medicineId; map[mid] = s._id; });
      setSavedIds(ids);
      setSavedMap(map);
    } catch {
      toast.error('Failed to load saved medicines.');
    } finally {
      setLoading(false);
    }
  };

  const handleUnsave = async (medicineId) => {
    const sid = savedMap[medicineId];
    if (!sid) return;
    try {
      await savedAPI.unsave(sid);
      setSaved((prev) => prev.filter((m) => m._id !== medicineId));
      setSavedIds((prev) => { const s = new Set(prev); s.delete(medicineId); return s; });
      toast.success('Removed from saved medicines');
    } catch {
      toast.error('Failed to remove.');
    }
  };

  return (
    <div className="bg-white min-h-screen pb-20">
      <div className="bg-white border-b border-slate-200 py-6 px-6 sticky top-[64px] md:top-[80px] z-30">
        <div className="max-w-[1400px] mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
             <h1 className="text-xl font-bold text-slate-800">Saved Library</h1>
             <span className="text-xs font-bold px-2 py-0.5 bg-patient-light text-patient-dark rounded">
               {loading ? '...' : saved.length} {saved.length === 1 ? 'Medicine' : 'Medicines'}
             </span>
          </div>
          
          <button 
            onClick={() => navigate('/search-medicine')} 
            className="flex items-center justify-center gap-2 px-4 py-2 bg-slate-50 hover:bg-patient-light text-slate-600 hover:text-patient-dark border border-slate-200 rounded font-bold text-xs transition-colors"
          >
            <Search size={14} /> Search more medicines
          </button>
        </div>
      </div>

      <div className="max-w-[1400px] mx-auto px-6 py-12">
        {loading ? (
          <LoadingSkeleton type="card" count={6} />
        ) : saved.length === 0 ? (
          <div className="text-center py-20 px-6 bg-slate-50/50 rounded border border-dashed border-slate-200 max-w-2xl mx-auto">
            <div className="w-16 h-16 bg-slate-100 rounded flex items-center justify-center mx-auto mb-6 text-slate-300">
              <Heart size={32} />
            </div>
            <h3 className="text-xl font-bold text-slate-800 mb-2">No saved medicines yet</h3>
            <p className="text-slate-500 text-sm mb-8 max-w-sm mx-auto leading-relaxed">
              Search for medicines and tap the heart icon to add them to your collection for quick reference later.
            </p>
            <button 
              onClick={() => navigate('/search-medicine')} 
              className="inline-flex items-center gap-2 px-6 py-3 bg-patient-mid hover:bg-patient-dark text-white font-bold rounded transition-colors text-sm"
            >
              Search database <ArrowRight size={16} />
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8 mb-16">
            {saved.map((med) => (
              <MedicineCard
                key={med._id}
                medicine={med}
                onSave={handleUnsave}
                isSaved={true}
              />
            ))}
            
            {/* Add More Placeholder for short libraries */}
            {saved.length < 3 && (
              <div 
                onClick={() => navigate('/search-medicine')}
                className="bg-slate-50/50 border-2 border-dashed border-slate-200 rounded-lg p-6 flex flex-col items-center justify-center text-center cursor-pointer hover:border-patient-mid hover:bg-patient-light/20 transition-all min-h-[250px] group"
              >
                <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center mb-4 text-slate-300 group-hover:text-patient-mid group-hover:scale-110 transition-all">
                  <Search size={24} />
                </div>
                <h4 className="font-bold text-slate-600 mb-1">Save more medicines</h4>
                <p className="text-xs text-slate-400 max-w-[180px]">Keep your essential drug facts organized in one place.</p>
              </div>
            )}
          </div>
        )}

        {/* Fill the void if few items */}
        {!loading && !loadingTrending && trending.length > 0 && saved.length < 3 && (
          <div className="mt-12 pt-12 border-t border-slate-100">
            <div className="flex items-center justify-between mb-8">
              <h3 className="text-lg font-bold text-slate-800">Discover trending medicines</h3>
              <button onClick={() => navigate('/search-medicine')} className="text-patient-mid font-bold text-sm hover:underline">View all</button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {trending.map((med) => (
                <MedicineCard
                  key={med._id}
                  medicine={med}
                  onSave={undefined} // No save toggle in trending section for now to keep it clean
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default MyMedicines;
