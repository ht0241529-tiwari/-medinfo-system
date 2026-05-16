import { Link } from 'react-router-dom';
import { Pill, ShieldCheck, AlertTriangle } from 'lucide-react';

const Footer = () => (
  <footer className="bg-slate-900 border-t border-slate-800 py-16 px-6 mt-auto">
    <div className="max-w-[1400px] mx-auto">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 mb-12">
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <div className="bg-patient-mid text-white rounded p-1">
              <Pill size={20} className="rotate-45" />
            </div>
            <span className="font-outfit text-xl font-bold tracking-tight">
              <span className="text-patient-mid">Med</span>
              <span className="text-white">info</span>
            </span>
          </div>
          <p className="text-slate-400 text-sm leading-relaxed">
            Your trusted healthcare companion for verified medicine information and nearby pharmacy locations.
          </p>
        </div>

        <div>
          <h4 className="text-white font-bold mb-6 text-sm">Quick links</h4>
          <div className="flex flex-col gap-3">
            {[
              { to: '/', label: 'Home' },
              { to: '/search-medicine', label: 'Search Medicine' },
              { to: '/find-medicine', label: 'Find Pharmacy' },
              { to: '/login', label: 'Access Portal' }
            ].map((link) => (
              <Link 
                key={link.to} 
                to={link.to} 
                className="text-slate-400 hover:text-patient-mid transition-colors text-sm font-medium"
              >
                {link.label}
              </Link>
            ))}
          </div>
        </div>

        <div>
          <h4 className="text-white font-bold mb-6 text-sm">Reliable data</h4>
          <p className="text-slate-400 text-sm leading-relaxed mb-4">
            Medicine data sourced from <span className="text-patient-mid font-bold">OpenFDA</span> — verified and trusted global database.
          </p>
          <div className="flex items-center gap-2 px-3 py-1.5 bg-patient-mid/10 border border-patient-mid/20 rounded w-fit">
            <ShieldCheck size={16} className="text-patient-mid" />
            <span className="text-patient-light text-[11px] font-bold">FDA verified data</span>
          </div>
        </div>

        <div>
          <h4 className="text-white font-bold mb-6 text-sm">Disclaimer</h4>
          <div className="flex gap-3 text-slate-400 text-xs leading-relaxed">
            <AlertTriangle size={18} className="text-amber-500 shrink-0" />
            <p>
              This platform provides informational content only. Always consult a licensed healthcare professional before taking any medication.
            </p>
          </div>
        </div>
      </div>

      <div className="pt-8 border-t border-slate-800 flex flex-col sm:flex-row justify-between items-center gap-4">
        <p className="text-slate-500 text-xs font-medium">© 2026 Medinfo Healthcare System. All rights reserved.</p>
        <div className="flex items-center gap-1 text-slate-500 text-xs font-medium">
          Built with <span className="text-rose-500">♥</span> for a healthier tomorrow
        </div>
      </div>
    </div>
  </footer>
);

export default Footer;
