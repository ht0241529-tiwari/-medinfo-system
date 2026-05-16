import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { authAPI, bookingsAPI, savedAPI } from '../services/api';
import { User, Mail, ShieldAlert, LogOut, Heart, ArrowRight, Settings, Trash2, AlertTriangle, X, Loader2, CheckCircle2, Clock, Pill, MapPin } from 'lucide-react';

const Account = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteInput, setDeleteInput] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [stats, setStats] = useState({ saved: 0, searches: 0, joined: '...' });
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
     if (isAuthenticated) {
        fetchData();
     }
  }, [isAuthenticated]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [bookingsRes, savedRes] = await Promise.all([
        bookingsAPI.getMyBookings(),
        savedAPI.getAll()
      ]);

      const bookingData = bookingsRes.data.bookings || [];
      const savedData = savedRes.data.savedMedicines || [];
      setBookings(bookingData);
      
      // Update stats based on real data
      setStats({ 
        saved: savedData.length, 
        searches: bookingData.length, 
        joined: user?.createdAt ? new Date(user.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : 'May 2026' 
      });
    } catch (err) {
      console.error('Error fetching account data:', err);
    } finally {
      setLoading(false);
    }
  };

  if (!isAuthenticated) {
    navigate('/login');
    return null;
  }

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleDeleteAccount = async () => {
    if (deleteInput !== 'DELETE') {
      toast.error('Please type DELETE to confirm.');
      return;
    }
    setDeleting(true);
    try {
      await authAPI.deleteAccount();
      logout();
      toast.success('Your account has been permanently deleted.');
      navigate('/login');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete account.');
      setDeleting(false);
    }
  };

  const getStatusStyle = (status) => {
    switch (status) {
      case 'Accepted': return 'bg-emerald-50 text-emerald-700 border-emerald-100';
      case 'Rejected': return 'bg-rose-50 text-rose-700 border-rose-100';
      case 'Completed': return 'bg-blue-50 text-blue-700 border-blue-100';
      default: return 'bg-amber-50 text-amber-700 border-amber-100'; // Pending
    }
  };

  return (
    <div className="bg-[#f8faf9] min-h-screen pb-20">
      
      {/* Premium Profile Header */}
      <div className="h-40 bg-gradient-to-r from-[#0F6E56] to-[#1D9E75] relative overflow-hidden">
         <div className="absolute inset-0 opacity-10 pointer-events-none" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)', backgroundSize: '24px 24px' }}></div>
         <div className="absolute bottom-0 left-0 w-full h-24 bg-gradient-to-t from-black/20 to-transparent"></div>
      </div>

      <div className="max-w-4xl mx-auto px-6 relative -top-20">
        {/* Main Cover Card */}
        <div className="bg-white rounded-2xl shadow-xl shadow-slate-200/50 border border-slate-200 overflow-hidden mb-8 animate-fade-in">
          
          <div className="p-8 md:p-12 flex flex-col md:flex-row items-center gap-10 border-b border-slate-50">
            {/* Avatar with Ring */}
            <div className="relative">
              <div className="w-36 h-36 bg-white rounded-full flex items-center justify-center p-1.5 shadow-2xl relative z-10">
                 <div className="w-full h-full bg-gradient-to-br from-patient-light to-white rounded-full flex items-center justify-center text-5xl font-black text-patient-dark border border-patient-light">
                    {user?.name?.charAt(0).toUpperCase() || 'U'}
                 </div>
              </div>
              <div className="absolute -inset-2 bg-white/30 rounded-full blur-xl"></div>
            </div>
            
            <div className="text-center md:text-left flex-1">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 mb-4 bg-emerald-50 text-emerald-700 border border-emerald-100 rounded-full text-[10px] font-black uppercase tracking-wider">
                <CheckCircle2 size={14} /> {user?.role === 'medical_store' ? 'Verified Store Partner' : 'Verified Member'}
              </div>
              <h2 className="text-3xl md:text-4xl font-bold text-slate-800 tracking-tight mb-2">{user?.name}</h2>
              <p className="text-slate-500 font-bold flex items-center justify-center md:justify-start gap-2 text-sm opacity-80">
                <Mail size={16} className="text-patient-mid" /> {user?.email}
              </p>
            </div>

            <button 
              onClick={handleLogout}
              className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg transition-all flex items-center gap-2 text-sm shadow-lg hover:shadow-xl hover:-translate-y-0.5 active:translate-y-0"
            >
              <LogOut size={16} /> Logout
            </button>
          </div>

          {/* Quick Stats Strip - Modernized */}
          <div className="grid grid-cols-3 bg-slate-50/50 border-b border-slate-100">
             <div className="py-6 px-4 text-center border-r border-slate-100">
                <p className="text-2xl font-black text-slate-800 leading-none mb-2">{stats.saved}</p>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Saved</p>
             </div>
             <div className="py-6 px-4 text-center border-r border-slate-100">
                <p className="text-2xl font-black text-slate-800 leading-none mb-2">{stats.searches}</p>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Reservations</p>
             </div>
             <div className="py-6 px-4 text-center">
                <p className="text-2xl font-black text-slate-800 leading-none mb-2">{stats.joined}</p>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Joined</p>
             </div>
          </div>

          <div className="p-8 md:p-12 bg-white">
            <h3 className="text-xl font-bold text-slate-800 mb-8 flex items-center gap-2">
               <Settings size={22} className="text-patient-mid" /> Account Settings
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
               {/* Saved Medicines Quick Link */}
               {user?.role === 'customer' && (
                 <div 
                   onClick={() => navigate('/my-medicines')} 
                   className="bg-white p-8 rounded-xl border border-slate-200 transition-all cursor-pointer group hover:border-patient-mid hover:shadow-xl hover:shadow-patient-light/20 relative overflow-hidden"
                 >
                    <div className="absolute top-0 right-0 w-24 h-24 bg-patient-light/30 rounded-full -mr-12 -mt-12 transition-transform group-hover:scale-150 duration-500"></div>
                    <div className="w-14 h-14 bg-patient-light text-patient-dark rounded-xl flex items-center justify-center mb-6 relative z-10 transition-transform group-hover:scale-110">
                       <Heart size={28} />
                    </div>
                    <h4 className="text-xl font-bold text-slate-800 mb-2 relative z-10">My Saved Medicines</h4>
                    <p className="text-slate-500 text-sm mb-6 relative z-10 leading-relaxed">Access your personal drug library and bookmarked essentials.</p>
                    <div className="flex items-center gap-2 text-patient-dark font-black text-xs uppercase tracking-wider bg-patient-light px-5 py-2.5 rounded-lg w-max group-hover:bg-patient-mid group-hover:text-white transition-all relative z-10">
                       Open Library <ArrowRight size={16} />
                    </div>
                 </div>
               )}

               {/* Profile Details */}
               <div className="bg-white p-8 rounded-xl border border-slate-200 transition-all relative overflow-hidden">
                  <div className="w-14 h-14 bg-slate-50 text-slate-400 rounded-xl flex items-center justify-center mb-6">
                     <User size={28} />
                  </div>
                  <h4 className="text-xl font-bold text-slate-800 mb-2">Profile Details</h4>
                  <p className="text-slate-500 text-sm mb-6 leading-relaxed">
                     Identity data is read-only. Contact support to request any account modifications.
                  </p>
                  <p className="text-xs font-black text-emerald-600 flex items-center gap-1.5 uppercase tracking-widest bg-emerald-50 w-fit px-3 py-1.5 rounded-full">
                    <CheckCircle2 size={14} /> Verified Profile
                  </p>
               </div>
            </div>

            {/* Recent Reservations History */}
            {user?.role === 'customer' && (
              <div className="mb-12">
                <h3 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
                   <Clock size={22} className="text-patient-mid" /> Recent Reservations
                </h3>
                
                {loading ? (
                   <div className="flex items-center justify-center py-10">
                      <Loader2 size={32} className="text-patient-mid animate-spin" />
                   </div>
                ) : bookings.length === 0 ? (
                  <div className="bg-slate-50 border border-slate-100 rounded-2xl p-10 text-center">
                    <p className="text-slate-500 font-medium">You haven't made any reservations yet.</p>
                    <button onClick={() => navigate('/pharmacy-locator')} className="mt-4 text-patient-dark font-bold text-sm hover:underline">Find a pharmacy &rarr;</button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {bookings.slice(0, 5).map((booking) => (
                      <div key={booking._id} className="bg-white border border-slate-100 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:shadow-md transition-shadow">
                        <div className="flex items-start gap-4">
                          <div className="w-10 h-10 bg-patient-light text-patient-dark rounded-lg flex items-center justify-center shrink-0">
                            <Pill size={20} />
                          </div>
                          <div>
                            <h4 className="font-bold text-slate-800 leading-tight">{booking.medicineId?.name || 'Medicine'}</h4>
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1">
                              <span className="text-xs font-bold text-slate-500 flex items-center gap-1">
                                <MapPin size={12} /> {booking.pharmacyId?.name}
                              </span>
                              <span className="text-xs font-bold text-slate-400">
                                Qty: {booking.quantity}
                              </span>
                              <span className="text-[10px] text-slate-400 font-medium">
                                {new Date(booking.createdAt).toLocaleDateString()}
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className={`px-3 py-1 rounded-full border text-[10px] font-black uppercase tracking-widest w-fit ${getStatusStyle(booking.status)}`}>
                          {booking.status}
                        </div>
                      </div>
                    ))}
                    {bookings.length > 5 && (
                      <p className="text-center text-xs font-bold text-slate-400 py-2">Showing latest 5 reservations</p>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Danger Zone */}
            <div className="border border-red-100 bg-red-50/30 rounded-2xl p-8 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-red-100/20 rounded-full -mr-16 -mt-16"></div>
              <h4 className="text-lg font-bold text-red-700 flex items-center gap-2 mb-3 relative z-10">
                <ShieldAlert size={20} /> Data Privacy & Deletion
              </h4>
              <p className="text-sm text-red-600/80 mb-6 relative z-10 max-w-xl leading-relaxed">
                Permanently delete your account and all associated healthcare history. This action is **permanent** and cannot be reversed.
              </p>
              <button
                onClick={() => setShowDeleteModal(true)}
                className="px-6 py-3 bg-white hover:bg-red-600 text-red-600 hover:text-white border border-red-200 font-bold rounded-lg flex items-center gap-2 transition-all shadow-sm hover:shadow-md relative z-10"
              >
                <Trash2 size={18} /> Request Account Deletion
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded w-full max-w-md border border-red-100 animate-fade-in">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-xl font-bold text-red-700 flex items-center gap-2">
                <AlertTriangle size={22} /> Confirm Deletion
              </h2>
              <button onClick={() => { setShowDeleteModal(false); setDeleteInput(''); }} className="text-slate-400 hover:text-slate-600">
                <X size={22} />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="bg-red-50 border border-red-100 rounded p-4 text-sm text-red-700">
                <p className="font-bold mb-1">This will permanently delete:</p>
                <ul className="list-disc pl-4 space-y-1">
                  <li>Your account and profile</li>
                  <li>All saved medicines and search history</li>
                  <li>All bookings made / received</li>
                  {user?.role === 'medical_store' && <li>Your pharmacy profile and all inventory</li>}
                </ul>
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">
                  Type <span className="text-red-600 font-black">DELETE</span> to confirm
                </label>
                <input
                  type="text"
                  value={deleteInput}
                  onChange={(e) => setDeleteInput(e.target.value)}
                  placeholder="Type DELETE here"
                  className="w-full px-4 py-3 border border-red-200 focus:border-red-400 rounded outline-none transition-colors font-mono tracking-widest"
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => { setShowDeleteModal(false); setDeleteInput(''); }}
                  className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteAccount}
                  disabled={deleting || deleteInput !== 'DELETE'}
                  className="flex-1 py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {deleting ? <Loader2 size={18} className="animate-spin" /> : <Trash2 size={18} />}
                  Delete Forever
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Account;
