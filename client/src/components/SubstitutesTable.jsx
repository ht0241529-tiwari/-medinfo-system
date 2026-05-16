import React from 'react';
import { Pill, Info, ArrowDown, TrendingDown } from 'lucide-react';

const SubstitutesTable = ({ substitutes, originalMedicine }) => {
  if (!substitutes || substitutes.length === 0) {
    return (
      <div className="bg-slate-50 rounded-xl p-8 text-center border border-dashed border-slate-300">
        <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-3">
          <Info className="text-slate-400" size={24} />
        </div>
        <h3 className="text-slate-600 font-bold">No exact generic substitutes found</h3>
        <p className="text-slate-400 text-sm mt-1">Check with your doctor for alternative medications.</p>
      </div>
    );
  }

  // Original medicine mock price for comparison
  const originalPrice = 250;

  return (
    <div className="mt-8">
      <div className="flex items-center gap-2 mb-4">
        <TrendingDown className="text-emerald-500" size={20} />
        <h3 className="text-lg font-bold text-slate-800">Available Generic Alternatives</h3>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 shadow-sm">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              <th className="px-6 py-4 text-xs font-black text-slate-500 uppercase tracking-widest">Brand Name</th>
              <th className="px-6 py-4 text-xs font-black text-slate-500 uppercase tracking-widest">Strength</th>
              <th className="px-6 py-4 text-xs font-black text-slate-500 uppercase tracking-widest">Manufacturer</th>
              <th className="px-6 py-4 text-xs font-black text-slate-500 uppercase tracking-widest text-right">Est. Price</th>
              <th className="px-6 py-4 text-xs font-black text-slate-500 uppercase tracking-widest text-right">Savings</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {substitutes.map((sub, idx) => {
              const savings = ((originalPrice - sub.price) / originalPrice * 100).toFixed(0);
              return (
                <tr key={idx} className="hover:bg-slate-50 transition-colors group">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-patient-light rounded-lg flex items-center justify-center text-patient-dark">
                        <Pill size={16} />
                      </div>
                      <span className="font-bold text-slate-700 group-hover:text-patient-dark transition-colors">{sub.name}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm font-medium text-slate-500">
                    {sub.strength || 'Standard'}
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-400">
                    {sub.manufacturer || 'Generic Pharma'}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <span className="font-bold text-slate-800">₹{sub.price}</span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="inline-flex items-center gap-1 px-2 py-1 bg-emerald-50 text-emerald-600 rounded-lg text-xs font-black">
                      <ArrowDown size={12} />
                      {savings}%
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-4 text-[10px] text-slate-400 font-medium italic">
        * Prices shown are estimated market averages for comparison purposes only. Actual retail prices may vary.
      </p>
    </div>
  );
};

export default SubstitutesTable;
