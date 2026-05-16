import { MapPin, Star, Phone, Package, CheckCircle2, AlertTriangle, XCircle, ShoppingCart } from 'lucide-react';

const availabilityConfig = {
  'Available': { textClass: 'text-emerald-700', bgClass: 'bg-emerald-50', borderClass: 'border-emerald-200', icon: <CheckCircle2 size={14} /> },
  'Limited': { textClass: 'text-amber-700', bgClass: 'bg-amber-50', borderClass: 'border-amber-200', icon: <AlertTriangle size={14} /> },
  'Out of Stock': { textClass: 'text-rose-700', bgClass: 'bg-rose-50', borderClass: 'border-rose-200', icon: <XCircle size={14} /> },
};

const PharmacyCard = ({ pharmacy, isBestMatch, onReserve }) => {
  // Logic Fix: If quantity is 0, it MUST be Out of Stock
  let avail = pharmacy.stockInfo?.availability || 'Out of Stock';
  if (pharmacy.stockInfo?.quantity === 0) {
    avail = 'Out of Stock';
  }
  
  const cfg = availabilityConfig[avail] || availabilityConfig['Out of Stock'];
  const displayName = pharmacy.name && !['hello', 'lucky', 'test'].includes(pharmacy.name.toLowerCase()) 
    ? pharmacy.name 
    : 'Verified Pharmacy';

  return (
    <div className="bg-white rounded border border-slate-200 p-5 transition-colors relative overflow-hidden group">
      
      {isBestMatch && (
         <div className="absolute top-0 left-0 z-10 px-3 py-1 bg-emerald-500 text-white text-[10px] font-bold rounded-br flex items-center gap-1 border-b border-r border-emerald-600 shadow-sm">
           <CheckCircle2 size={12} /> Best Match
         </div>
      )}

      {/* Open/Closed Badge */}
      <div className={`absolute top-0 right-0 z-10 px-3 py-1 text-[10px] font-bold rounded-bl flex items-center gap-1 border-b border-l shadow-sm transition-all ${
        pharmacy.isOpen 
          ? 'bg-emerald-50 text-emerald-600 border-emerald-200' 
          : 'bg-slate-100 text-slate-500 border-slate-200'
      }`}>
        <div className={`w-1.5 h-1.5 rounded-full ${pharmacy.isOpen ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`}></div>
        {pharmacy.isOpen ? 'Open Now' : 'Closed'}
      </div>
      
      {/* Decorative side accent based on availability */}
      <div className={`absolute left-0 top-0 bottom-0 w-1 ${cfg.bgClass.replace('bg-', 'bg-').replace('50', '400')}`} />

      <div className="flex justify-between items-start gap-4 mb-3 pl-2">
        <div className="flex-1">
          <h4 className="font-bold text-slate-800 text-lg leading-tight mb-1 group-hover:text-patient-dark transition-colors">
            {displayName}
          </h4>
          <p className="text-slate-500 text-sm leading-snug line-clamp-2">
            {pharmacy.address}
          </p>
        </div>
      </div>

      <div className="pl-2 mt-4 space-y-3">
        {/* Stats Row */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
           {pharmacy.rating !== undefined && pharmacy.rating > 0 && (
             <div className="flex items-center gap-1 font-semibold text-slate-700">
               <Star size={16} className="text-amber-500 fill-amber-500" /> 
               {pharmacy.rating?.toFixed(1)}
             </div>
           )}
           
           {pharmacy.distance !== undefined && pharmacy.distance > 0 && (
             <div className="flex items-center gap-1 font-medium text-slate-600">
               <MapPin size={16} className="text-slate-400" /> 
               {pharmacy.distance} km
             </div>
           )}

           <div className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded border text-[10px] font-bold transition-all ${cfg.bgClass} ${cfg.textClass} ${cfg.borderClass}`}>
              {cfg.icon} {avail}
           </div>
        </div>

        {/* Action Row */}
        <div className="flex items-center justify-between pt-4 border-t border-slate-50">
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
            {pharmacy.stockInfo?.quantity !== undefined && pharmacy.stockInfo.quantity > 0 && (
               <div className="flex items-center gap-1.5 px-2 py-1 bg-slate-50 rounded">
                 <Package size={14} className="text-slate-400" /> <span className="font-bold text-slate-700">{pharmacy.stockInfo.quantity}</span> in stock
               </div>
            )}
          </div>
          
          <div className="flex items-center gap-2">
            <a
              href={`tel:${pharmacy.phone}`}
              className="flex items-center gap-1.5 p-2 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold rounded-lg transition-colors"
              title="Call Pharmacy"
            >
              <Phone size={16} />
            </a>

            {onReserve && avail !== 'Out of Stock' && (
              <button
                onClick={() => onReserve(pharmacy)}
                className="flex items-center gap-2 px-4 py-2.5 bg-patient-mid hover:bg-patient-dark text-white font-bold rounded-lg text-xs shadow-lg shadow-patient-light/30 transition-all hover:-translate-y-0.5 active:translate-y-0"
              >
                <ShoppingCart size={14} /> Reserve
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PharmacyCard;
