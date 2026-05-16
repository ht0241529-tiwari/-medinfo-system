import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { medicinesAPI, savedAPI, historyAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import MedicineCard from '../components/MedicineCard';
import LoadingSkeleton from '../components/LoadingSkeleton';
import { Search, Sparkles, X, Clock } from 'lucide-react';

const SearchMedicine = () => {
  const { isAuthenticated, isCustomer } = useAuth();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [medicines, setMedicines] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [savedIds, setSavedIds] = useState(new Set());
  const [savedMap, setSavedMap] = useState({});
  const [recentSearches, setRecentSearches] = useState([]);
  const searchRef = useRef(null);

  useEffect(() => {
    if (isAuthenticated) {
      loadSaved();
      loadHistory();
    }
  }, [isAuthenticated]);

  const loadSaved = async () => {
    try {
      const res = await savedAPI.getAll();
      const ids = new Set(res.data.saved.map((s) => s.medicineId._id || s.medicineId));
      const map = {};
      res.data.saved.forEach((s) => {
        const mid = s.medicineId._id || s.medicineId;
        map[mid] = s._id;
      });
      setSavedIds(ids);
      setSavedMap(map);
    } catch {}
  };

  const loadHistory = async () => {
    try {
      const res = await historyAPI.getAll();
      const history = res.data.history || [];
      // Deduplicate by medicineName
      const uniqueHistory = Array.from(new Set(history.map(h => h.medicineName)))
        .map(name => history.find(h => h.medicineName === name))
        .slice(0, 5);
      setRecentSearches(uniqueHistory);
    } catch {}
  };

  const handleSearch = async (e, directQuery = null) => {
    e?.preventDefault();
    const searchQuery = directQuery || query;
    if (!searchQuery.trim()) return;
    
    setQuery(searchQuery);
    setLoading(true);
    setSearched(true);
    try {
      const res = await medicinesAPI.search(searchQuery.trim());
      setMedicines(res.data.medicines || []);
      if (isAuthenticated) loadHistory();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Search failed. Please try again.');
      setMedicines([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveToggle = async (medicineId) => {
    if (!isAuthenticated || !isCustomer) {
      toast.info('Please login as a customer to save medicines.');
      return;
    }
    try {
      if (savedIds.has(medicineId)) {
        const savedId = savedMap[medicineId];
        await savedAPI.unsave(savedId);
        setSavedIds((prev) => { const s = new Set(prev); s.delete(medicineId); return s; });
        setSavedMap((prev) => { const m = { ...prev }; delete m[medicineId]; return m; });
        toast.success('Removed from saved medicines');
      } else {
        const res = await savedAPI.save(medicineId);
        const newSaved = res.data.saved;
        const newId = newSaved.medicineId._id || newSaved.medicineId;
        setSavedIds((prev) => new Set([...prev, newId]));
        setSavedMap((prev) => ({ ...prev, [newId]: newSaved._id }));
        toast.success('✅ Medicine saved!');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update saved medicines.');
    }
  };

  const clearSearch = () => {
    setSearched(false);
    setMedicines([]);
    setQuery('');
  };

  return (
    <div className="min-h-screen bg-slate-50/30">
      {/* Compact Search Header */}
      <div className="bg-white border-b border-slate-200 py-6 px-6 sticky top-[64px] md:top-[80px] z-30">
        <div className="max-w-[1400px] mx-auto flex flex-col md:flex-row items-center gap-6">
          <div className="hidden lg:block shrink-0">
             <h1 className="text-xl font-bold text-slate-800">Search Medicines</h1>
             <p className="text-xs text-slate-500 font-medium mt-0.5 uppercase tracking-wider">FDA Verified Database</p>
          </div>

          <form onSubmit={(e) => handleSearch(e)} className="relative flex-1 w-full group">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <Search className="text-slate-400 group-focus-within:text-patient-mid transition-colors" size={20} />
            </div>
            
            <input
              ref={searchRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by medicine name, category, or symptoms..."
              className="w-full pl-11 pr-24 py-3.5 rounded border border-slate-200 bg-white text-base font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:border-patient-mid focus:ring-4 focus:ring-patient-light transition-all"
            />
            
            <div className="absolute right-1.5 top-1.5 bottom-1.5">
              <button 
                type="submit" 
                disabled={loading || !query.trim()}
                className="h-full px-5 bg-patient-mid hover:bg-patient-dark text-white font-bold rounded text-sm flex items-center justify-center transition-colors disabled:opacity-50"
              >
                {loading ? '...' : 'Search'}
              </button>
            </div>
          </form>

          {/* Suggestions in header */}
          <div className="hidden md:flex flex-wrap items-center gap-2 overflow-hidden max-h-10">
            {recentSearches.slice(0, 3).map((h, i) => (
              <button
                key={i}
                onClick={() => handleSearch(null, h.medicineName)}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 rounded text-slate-600 text-xs font-bold transition-colors whitespace-nowrap"
              >
                {h.medicineName}
              </button>
            ))}
          </div>
        </div>
      </div>

          {/* Suggestions & History */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
            {!searched && recentSearches.length > 0 && (
              <div className="flex items-center gap-2 text-sm text-slate-500 mr-2">
                <Clock size={16} /> Recent:
                {recentSearches.map((h, i) => (
                  <button
                    key={i}
                    onClick={() => handleSearch(null, h.medicineName)}
                    className="px-3 py-1 bg-slate-100 hover:bg-slate-200 rounded-full text-slate-600 transition-colors"
                  >
                    {h.medicineName}
                  </button>
                ))}
              </div>
            )}
            
            {!searched && recentSearches.length === 0 && (
              <p className="text-sm text-slate-500 flex items-center gap-2 justify-center">
                <span className="font-semibold text-slate-400">Try:</span>
                {['Paracetamol', 'Ibuprofen', 'Amoxicillin'].map(suggestion => (
                  <button 
                    key={suggestion}
                    onClick={() => handleSearch(null, suggestion)}
                    className="hover:text-patient-dark underline decoration-patient-light underline-offset-4 transition-colors"
                  >
                    {suggestion}
                  </button>
                ))}
              </p>
            )}
          </div>

      {/* Main Content Area */}
      <div className="max-w-[1400px] mx-auto px-6 py-8">
        
        {loading ? (
          <div className="mt-8">
            <LoadingSkeleton type="card" count={6} />
          </div>
        ) : searched ? (
          <div className="animate-fade-in">
            <div className="flex items-center justify-between mb-8 pb-4 border-b border-slate-200">
              <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-3">
                Search Results 
                <span className="text-sm font-medium px-2 py-0.5 bg-patient-light text-patient-dark rounded">
                  {medicines.length} found
                </span>
              </h2>
              <button 
                onClick={clearSearch} 
                className="flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-slate-700 bg-slate-100 px-3 py-1.5 rounded transition-colors"
              >
                <X size={16} /> Clear Results
              </button>
            </div>

            {medicines.length === 0 ? (
              <div className="text-center py-20 px-6 bg-white rounded border border-slate-200">
                <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Search size={32} className="text-slate-400" />
                </div>
                <h3 className="text-xl font-bold text-slate-700 mb-2">No medicines found</h3>
                <p className="text-slate-500 max-w-sm mx-auto">
                  We couldn't find any exact matches for "{query}". Try checking your spelling or using a more general term.
                </p>
              </div>
            ) : (
              <div className={medicines.length <= 3 ? "max-w-3xl mx-auto space-y-6" : "grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8"}>
                {medicines.map((med) => (
                  <MedicineCard
                    key={med._id}
                    medicine={med}
                    onSave={isAuthenticated && isCustomer ? handleSaveToggle : undefined}
                    isSaved={savedIds.has(med._id)}
                  />
                ))}
              </div>
            )}
          </div>
        ) : (
          /* Blank state when not searched */
          <div className="text-center py-16 opacity-60">
            <Search size={48} className="mx-auto text-slate-300 mb-4" />
            <p className="text-slate-400 font-medium text-lg">Enter a medicine name above to get started</p>
          </div>
        )}

      </div>
    </div>
  );
};

export default SearchMedicine;
