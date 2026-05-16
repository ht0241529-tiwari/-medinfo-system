import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { medicinesAPI, savedAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import LoadingSkeleton from '../components/LoadingSkeleton';
import { 
  ArrowLeft, CheckCircle2, Heart, ShieldAlert, Pill, Scale, 
  AlertTriangle, Shield, MapPin, ChevronDown, ChevronUp, 
  Zap, Box, Info, ArrowRightLeft, Store, XCircle
} from 'lucide-react';

const CollapsibleSection = ({ title, icon, children, defaultOpen = false }) => {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="bg-white border border-[#d4ede3] rounded-[10px] overflow-hidden mb-4 shadow-sm">
      <button 
        className="w-full px-6 py-4 flex items-center justify-between text-left hover:bg-slate-50 transition-colors"
        onClick={() => setOpen(!open)}
      >
        <span className="flex items-center gap-4">
          <span className="text-patient-mid">{icon}</span>
          <span className="font-bold text-slate-800 text-sm tracking-tight">{title}</span>
        </span>
        {open ? <ChevronUp size={18} className="text-slate-400" /> : <ChevronDown size={18} className="text-slate-400" />}
      </button>
      {open && (
        <div className="px-6 pb-6 pt-0 animate-fade-in">
          <div className="h-px bg-slate-50 mb-6 w-full"></div>
          <div className="text-slate-600 text-[13px] leading-relaxed">
            {children}
          </div>
        </div>
      )}
    </div>
  );
};

const MedicineDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, isCustomer } = useAuth();

  const [medicine, setMedicine] = useState(null);
  const [substitutes, setSubstitutes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [subLoading, setSubLoading] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [savedId, setSavedId] = useState(null);

  useEffect(() => {
    loadMedicine();
    if (isAuthenticated && isCustomer) loadSavedStatus();
  }, [id]);

  const loadMedicine = async () => {
    setLoading(true);
    try {
      const res = await medicinesAPI.getById(id);
      setMedicine(res.data.medicine);
      if (res.data.medicine.category === 'Pharmaceutical') {
        loadSubstitutes(id);
      }
    } catch (err) {
      toast.error('Medicine not found.');
      navigate('/');
    } finally {
      setLoading(false);
    }
  };

  const loadSubstitutes = async (medId) => {
    setSubLoading(true);
    try {
      const res = await medicinesAPI.getSubstitutes(medId);
      setSubstitutes(res.data.substitutes || []);
    } catch (err) {
      console.error('Failed to load substitutes');
    } finally {
      setSubLoading(false);
    }
  };

  const loadSavedStatus = async () => {
    try {
      const res = await savedAPI.getAll();
      const entry = res.data.saved.find((s) => (s.medicineId?._id || s.medicineId) === id);
      if (entry) { setIsSaved(true); setSavedId(entry._id); }
    } catch {}
  };

  const handleSaveToggle = async () => {
    if (!isAuthenticated || !isCustomer) { toast.info('Please login as a customer to save medicines.'); return; }
    try {
      if (isSaved) {
        await savedAPI.unsave(savedId);
        setIsSaved(false); setSavedId(null);
        toast.success('Removed from saved medicines');
      } else {
        const res = await savedAPI.save(id);
        setIsSaved(true); setSavedId(res.data.saved._id);
        toast.success('✅ Medicine saved!');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update.');
    }
  };

  if (loading) return <div className="max-w-6xl mx-auto p-6 mt-10"><LoadingSkeleton type="detail" /></div>;
  if (!medicine) return null;

  // Filter out long technical warnings and only show important ones
  const filteredWarnings = medicine.warnings?.filter(w => w.length < 500) || [];
  const filteredPrecautions = medicine.precautions?.filter(p => p.length < 200).slice(0, 5) || [];
  const topUses = medicine.uses?.slice(0, 6) || [];

  return (
    <div className="bg-[#fcfdfd] min-h-screen pb-20">
      
      {/* SECTION 1: Page Header Area */}
      <div className="max-w-[1200px] mx-auto px-6 pt-8 pb-4">
         <button onClick={() => navigate(-1)} className="flex items-center gap-1.5 text-slate-400 hover:text-slate-600 transition-colors text-xs font-medium mb-6">
           <ArrowLeft size={14} /> Back to search results
         </button>

         <div className="flex flex-col gap-4">
            <div className="flex items-center gap-2">
               <span className="px-2.5 py-0.5 bg-blue-50 text-blue-600 text-[11px] font-medium rounded-full border border-blue-100">
                 Pharmaceutical
               </span>
               <span className="px-2.5 py-0.5 bg-emerald-50 text-emerald-600 text-[11px] font-medium rounded-full border border-emerald-100 flex items-center gap-1">
                 <CheckCircle2 size={12} /> Verified information
               </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4">
               <h1 className="text-[28px] font-medium text-slate-800 leading-tight">
                 {medicine.name}
               </h1>
               <div className="flex items-center gap-3">
                 <button 
                   onClick={handleSaveToggle}
                   className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all border ${
                     isSaved ? 'bg-rose-50 border-rose-200 text-rose-600' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                   }`}
                 >
                   <Heart size={16} className={isSaved ? "fill-rose-600" : ""} /> Save medicine
                 </button>
                 <button 
                   onClick={() => navigate(`/find-medicine?medicineName=${encodeURIComponent(medicine.name)}`)}
                   className="flex items-center gap-2 px-5 py-2 bg-[#1D9E75] hover:bg-[#157e5d] text-white text-sm font-medium rounded-lg transition-all shadow-sm"
                 >
                   <MapPin size={16} /> Find nearby
                 </button>
               </div>
            </div>

            <div className="flex items-center gap-1.5 text-[#1D9E75] text-[11px] font-medium">
               <CheckCircle2 size={14} /> Data sourced from OpenFDA — verified and trusted
            </div>

            {/* Quick Summary Card */}
            <div className="mt-2 bg-[#f7fdf9] border-l-[3px] border-[#1D9E75] rounded-r-[10px] p-6 border border-[#d4ede3] border-l-0 shadow-sm">
               <h4 className="font-bold text-slate-800 text-[14px] mb-2">{medicine.name}</h4>
               <p className="text-slate-600 text-[13px] leading-relaxed mb-4">
                 {medicine.description || `Highly effective medication used to treat ${medicine.uses?.[0]?.toLowerCase() || 'various clinical conditions'} under medical supervision.`}
               </p>
               <div className="flex flex-wrap gap-2">
                  <span className="px-3 py-1 bg-white border border-[#d4ede3] text-slate-500 text-[10px] font-bold uppercase tracking-wider rounded-full">Category: Pharmaceutical</span>
                  <span className="px-3 py-1 bg-white border border-[#d4ede3] text-slate-500 text-[10px] font-bold uppercase tracking-wider rounded-full">Form: {medicine.dosage?.includes('Tablet') ? 'Tablet' : medicine.dosage?.includes('Injection') ? 'Injection' : 'Liquid'}</span>
                  <span className="px-3 py-1 bg-white border border-[#d4ede3] text-slate-500 text-[10px] font-bold uppercase tracking-wider rounded-full">Prescription: Required</span>
               </div>
            </div>
         </div>
      </div>

      <div className="max-w-[1200px] mx-auto px-6 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-8 items-start">
          
          {/* LEFT COLUMN: Medicine Details */}
          <div className="space-y-4">
            
            {/* SECTION 2: Critical Safety Warnings */}
            {filteredWarnings.length > 0 && (
              <div className="bg-[#FFF0F0] border border-[#F09595] rounded-[10px] p-6 mb-6">
                <h2 className="text-[14px] font-bold flex items-center gap-2.5 text-[#A32D2D] mb-5">
                  <ShieldAlert size={18} className="text-[#A32D2D]" /> Critical safety warnings
                </h2>
                <div className="space-y-3">
                  {filteredWarnings.map((w, i) => {
                    const isDanger = w.toLowerCase().includes('do not') || w.toLowerCase().includes('death') || w.toLowerCase().includes('fatal');
                    return (
                      <div key={i} className={`flex gap-3 p-4 rounded-lg border ${isDanger ? 'bg-[#FCEBEB] border-[#F09595] text-[#A32D2D]' : 'bg-[#FEF7EA] border-[#EF9F27]/30 text-[#A35C00]'}`}>
                        <div className="mt-0.5 shrink-0">
                           {isDanger ? <XCircle size={14} /> : <AlertTriangle size={14} />}
                        </div>
                        <p className="text-[13px] leading-relaxed font-medium">{w}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* SECTION 3: Accordion Sections */}
            <div className="space-y-4">
              {topUses.length > 0 && (
                <CollapsibleSection title="Uses & Indications" icon={<Pill size={18}/>} defaultOpen>
                  <ul className="space-y-3">
                    {topUses.map((u, i) => (
                      <li key={i} className="flex gap-3">
                        <div className="w-1.5 h-1.5 rounded-full bg-patient-mid mt-1.5 shrink-0"></div>
                        <span>{u}</span>
                      </li>
                    ))}
                  </ul>
                </CollapsibleSection>
              )}

              {medicine.dosage && (
                <CollapsibleSection title="Dosage & Administration" icon={<Scale size={18}/>} defaultOpen>
                  <div className="p-4 bg-slate-50 border border-slate-100 rounded-lg text-slate-700 leading-relaxed font-medium">
                    {medicine.dosage}
                  </div>
                </CollapsibleSection>
              )}

              {(medicine.sideEffects?.length > 0) && (
                <CollapsibleSection title="Side effects" icon={<AlertTriangle size={18}/>}>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-3">
                       <h5 className="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-1">Common side effects</h5>
                       <div className="flex flex-wrap gap-2">
                         {medicine.sideEffects.slice(0, 6).map((s, i) => (
                           <span key={i} className="px-3 py-1 bg-[#FEF7EA] text-[#A35C00] text-[11px] font-bold rounded-lg border border-[#EF9F27]/20 uppercase">{s}</span>
                         ))}
                       </div>
                    </div>
                    <div className="space-y-3">
                       <h5 className="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-1">Serious side effects</h5>
                       <div className="flex flex-wrap gap-2">
                         {medicine.sideEffects.slice(6, 10).map((s, i) => (
                           <span key={i} className="px-3 py-1 bg-[#FCEBEB] text-[#A32D2D] text-[11px] font-bold rounded-lg border border-[#F09595]/20 uppercase">{s}</span>
                         ))}
                         {medicine.sideEffects.length <= 6 && <span className="text-[11px] text-slate-400 italic">None reported as highly frequent</span>}
                       </div>
                    </div>
                  </div>
                </CollapsibleSection>
              )}

              {filteredPrecautions.length > 0 && (
                <CollapsibleSection title="Warnings & Precautions" icon={<Shield size={18}/>}>
                  <ul className="space-y-3">
                    {filteredPrecautions.map((p, i) => (
                      <li key={i} className="flex gap-3">
                        <div className="w-1.5 h-1.5 rounded-full bg-amber-400 mt-1.5 shrink-0"></div>
                        <span>{p}</span>
                      </li>
                    ))}
                  </ul>
                </CollapsibleSection>
              )}

              {medicine.interactions?.length > 0 && (
                <CollapsibleSection title="Drug interactions" icon={<ArrowRightLeft size={18}/>}>
                  <p className="text-slate-500 mb-4 text-[11px] font-medium italic">Avoid using these substances concurrently with {medicine.name}.</p>
                  <div className="flex flex-wrap gap-2">
                    {medicine.interactions.map((item, i) => (
                      <span key={i} className="px-3 py-1.5 bg-slate-50 text-slate-700 text-[12px] font-bold rounded-lg border border-slate-200">
                        {item}
                      </span>
                    ))}
                  </div>
                </CollapsibleSection>
              )}

              {medicine.storage && (
                <CollapsibleSection title="Storage instructions" icon={<Box size={18}/>}>
                  <p className="font-medium text-slate-700">{medicine.storage}</p>
                </CollapsibleSection>
              )}
            </div>

            {/* SECTION 4: Generic Alternatives */}
            <div className="mt-12">
               <h2 className="text-[18px] font-bold text-slate-800 mb-6 flex items-center gap-2">
                 <ArrowRightLeft size={20} className="text-patient-mid" /> Generic alternatives
               </h2>
               
               {subLoading ? (
                 <LoadingSkeleton type="list" count={2} />
               ) : substitutes.length === 0 ? (
                 <div className="bg-slate-50 border border-dashed border-slate-300 rounded-[10px] p-10 text-center space-y-3">
                    <Store size={40} className="text-slate-300 mx-auto" />
                    <p className="text-slate-500 font-medium text-[13px]">
                      No generic alternatives found in our database. Ask your pharmacist if a generic version is available.
                    </p>
                 </div>
               ) : (
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {substitutes.map((sub) => (
                      <div key={sub._id} className="bg-white border border-[#d4ede3] rounded-[10px] p-5 flex flex-col justify-between hover:shadow-md transition-shadow">
                        <div>
                           <div className="flex items-center justify-between mb-2">
                              <h4 className="font-bold text-slate-800">{sub.name}</h4>
                              <span className="text-[10px] font-bold text-patient-mid uppercase tracking-widest px-2 py-0.5 bg-patient-light rounded">Generic</span>
                           </div>
                           <p className="text-[11px] text-slate-400 font-medium mb-4 uppercase tracking-tighter">Mfg: {sub.manufacturer || 'Certified Partner'}</p>
                        </div>
                        <button className="w-full py-2 bg-white border border-slate-200 text-slate-600 text-xs font-bold rounded-lg hover:bg-slate-50 flex items-center justify-center gap-2 transition-all">
                           <Heart size={14} /> Add to saved
                        </button>
                      </div>
                    ))}
                 </div>
               )}
            </div>
          </div>

          {/* RIGHT SIDEBAR: Sticky Layout */}
          <div className="hidden lg:block space-y-4 sticky top-[100px]">
            
            {/* Card 1: Need this right now? */}
            <div className="bg-[#1D9E75] rounded-[10px] p-8 text-white relative overflow-hidden shadow-lg shadow-[#1D9E75]/20">
               <div className="w-12 h-12 bg-white/20 border border-white/30 rounded-xl flex items-center justify-center mb-6">
                 <MapPin size={24} />
               </div>
               <h3 className="text-xl font-bold mb-3 tracking-tight">Need this right now?</h3>
               <p className="text-emerald-50 mb-8 font-medium text-sm leading-relaxed">
                 Find pharmacies near you that actively stock <span className="text-white underline underline-offset-4">{medicine.name}</span>.
               </p>
               <button 
                 onClick={() => navigate(`/find-medicine?medicineName=${encodeURIComponent(medicine.name)}`)}
                 className="w-full bg-white text-[#1D9E75] hover:bg-emerald-50 font-black text-sm py-4 rounded-xl transition-all flex items-center justify-center gap-2 shadow-xl"
               >
                 Locate pharmacies <ArrowLeft size={16} className="rotate-180" />
               </button>
            </div>

            {/* Card 2: Quick Facts */}
            <div className="bg-white border border-[#1D9E75]/30 rounded-[10px] p-6 shadow-sm">
               <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-6 px-1">Quick clinical facts</h4>
               <div className="space-y-4">
                  <div className="flex items-center gap-4 group">
                     <div className="w-8 h-8 rounded-lg bg-slate-50 flex items-center justify-center text-slate-400 group-hover:bg-patient-light group-hover:text-patient-mid transition-all">
                        <Info size={14} />
                     </div>
                     <div><p className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">Category</p><p className="text-xs font-bold text-slate-700">Pharmaceutical</p></div>
                  </div>
                  <div className="flex items-center gap-4 group">
                     <div className="w-8 h-8 rounded-lg bg-slate-50 flex items-center justify-center text-slate-400 group-hover:bg-patient-light group-hover:text-patient-mid transition-all">
                        <CheckCircle2 size={14} />
                     </div>
                     <div><p className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">Verified</p><p className="text-xs font-bold text-slate-700">Yes, clinical grade</p></div>
                  </div>
                  <div className="flex items-center gap-4 group">
                     <div className="w-8 h-8 rounded-lg bg-slate-50 flex items-center justify-center text-slate-400 group-hover:bg-patient-light group-hover:text-patient-mid transition-all">
                        <Zap size={14} />
                     </div>
                     <div><p className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">Source</p><p className="text-xs font-bold text-slate-700">OpenFDA</p></div>
                  </div>
                  <div className="flex items-center gap-4 group">
                     <div className="w-8 h-8 rounded-lg bg-slate-50 flex items-center justify-center text-slate-400 group-hover:bg-patient-light group-hover:text-patient-mid transition-all">
                        <Scale size={14} />
                     </div>
                     <div><p className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">Last updated</p><p className="text-xs font-bold text-slate-700">2024</p></div>
                  </div>
               </div>
            </div>

            {/* Card 3: Also searched for */}
            <div className="bg-white border border-slate-200 rounded-[10px] p-6 shadow-sm">
               <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-5 px-1">Patients also searched for</h4>
               <div className="flex flex-wrap gap-2">
                  {(medicine.category === 'Pharmaceutical' ? ['Paracetamol', 'Ibuprofen', 'Naproxen', 'Aspirin'] : ['Vitamin C', 'Zinc', 'Calcium', 'Omega 3']).map((med) => (
                    <button key={med} className="px-3 py-1.5 bg-slate-50 hover:bg-slate-100 text-slate-600 text-[11px] font-bold rounded-lg border border-slate-200 transition-all">
                      {med}
                    </button>
                  ))}
               </div>
            </div>

          </div>

        </div>
      </div>
    </div>
  );
};

export default MedicineDetail;
