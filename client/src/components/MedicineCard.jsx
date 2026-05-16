import { useNavigate } from 'react-router-dom';
import { Heart, CheckCircle2, ArrowRight, MapPin } from 'lucide-react';

const categoryColors = {
  'Pharmaceutical': 'bg-blue-50 text-blue-700 border-blue-200',
  'Ayurvedic': 'bg-purple-50 text-purple-700 border-purple-200',
  'Home Remedies': 'bg-orange-50 text-orange-700 border-orange-200',
};

const MedicineCard = ({ medicine, onSave, isSaved }) => {
  const navigate = useNavigate();
  const catColor = categoryColors[medicine.category] || categoryColors['Pharmaceutical'];
  
  // Format Name: Title Case
  const formattedName = medicine.name 
    ? medicine.name.split(' ').map(n => n.charAt(0).toUpperCase() + n.slice(1).toLowerCase()).join(' ')
    : 'Unknown Medicine';

  // Format Usage Description: Clean raw data, sentence case, graceful truncation
  let rawUse = medicine.uses?.[0] || 'No usage information available.';
  // Basic cleanup for raw FDA artifacts (e.g., "USE To regrow hair")
  rawUse = rawUse.replace(/^USE\s+/i, '').replace(/^INDICATIONS\s+/i, '');
  // Capitalize first letter
  const cleanUse = rawUse.charAt(0).toUpperCase() + rawUse.slice(1);
  const shortUse = cleanUse.length > 120 ? cleanUse.slice(0, 117) + '...' : cleanUse;

  return (
    <div className="bg-white rounded border border-slate-200 p-6 flex flex-col transition-all duration-300">
      {/* Header */}
      <div className="flex justify-between items-start gap-4 mb-3">
        <div className="flex-1">
          <h3 className="text-lg font-bold text-slate-800 leading-snug mb-2 line-clamp-2">
            {formattedName}
          </h3>
          <div className="flex flex-wrap gap-2">
            <span className={`px-2.5 py-1 capitalize tracking-wider text-[10px] font-bold rounded border ${catColor}`}>
              {medicine.category}
            </span>
            {medicine.verified && (
              <span className="flex items-center gap-1 px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded text-[10px] font-bold">
                <CheckCircle2 size={12} /> Verified
              </span>
            )}
          </div>
        </div>
        
        {onSave !== undefined && (
          <button
            onClick={() => onSave(medicine._id)}
            title={isSaved ? 'Remove from saved' : 'Save medicine'}
            className={`p-2 rounded transition-colors ${
              isSaved 
                ? 'bg-rose-50 text-rose-500 hover:bg-rose-100' 
                : 'bg-slate-50 text-slate-400 hover:bg-slate-100 hover:text-slate-600'
            }`}
          >
            <Heart size={20} fill={isSaved ? "currentColor" : "none"} />
          </button>
        )}
      </div>

      {/* Source Tag */}
      <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-600 mb-4 bg-emerald-50/50 w-fit px-2 py-1 rounded inline-block">
        <CheckCircle2 size={14} /> Source: {medicine.source || 'OpenFDA'}
      </div>

      {/* Description */}
      <p className="text-slate-500 text-sm leading-relaxed mb-6 flex-1 line-clamp-3">
        {shortUse}
      </p>

      {/* Footer Actions */}
      <div className="mt-auto pt-6 border-t border-slate-50 flex flex-col gap-3">
        <button
          onClick={() => navigate(`/find-medicine?query=${medicine.name}`)}
          className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-patient-mid hover:bg-patient-dark text-white font-bold rounded transition-all shadow-sm hover:shadow-md"
        >
          <MapPin size={18} /> Find this medicine nearby
        </button>
        
        <button
          onClick={() => navigate(`/medicine/${medicine._id}`)}
          className="flex items-center justify-center gap-2 px-4 py-2 text-slate-500 hover:text-patient-mid font-bold text-xs transition-all hover:bg-slate-50 rounded"
        >
          View full drug facts <ArrowRight size={14} />
        </button>
      </div>
    </div>
  );
};

export default MedicineCard;
