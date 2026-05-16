import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import { pharmaciesAPI, stockAPI, medicinesAPI, bookingsAPI, socket } from '../services/api';
import { useAuth } from '../context/AuthContext';
import LoadingSkeleton from '../components/LoadingSkeleton';
import { 
  BarChart3, User, PieChart, TrendingUp, Settings, History, Calendar, ArrowUpRight, ArrowDownRight, Zap, ShoppingBasket,
  ArrowRight, LogOut, Navigation2, Clock, CheckCircle, ClipboardList, Bell, Pill, RefreshCw, Loader2, ShieldCheck, Store, X, Edit2, Plus, Filter, Search, Phone, Star, XCircle, AlertTriangle, Package, LayoutDashboard,
  Truck, MapPin, Trash2, Save
} from 'lucide-react';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix leaflet default icon
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

// Component to handle map click events
const MapClickHandler = ({ onMapClick }) => {
  useMapEvents({ click: (e) => onMapClick(e.latlng) });
  return null;
};

const availabilityConfig = {
  'Available': { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-100', icon: CheckCircle },
  'Limited': { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-100', icon: AlertTriangle },
  'Out of Stock': { bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-100', icon: XCircle },
};

const PharmacyDashboard = () => {
  const { user, isAuthenticated, isMedicalStore, logout } = useAuth();
  const navigate = useNavigate();

  const [pharmacy, setPharmacy] = useState(null);
  const [stock, setStock] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stockLoading, setStockLoading] = useState(false);

  // Filters & Search for inventory
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('All');

  // Create/Edit pharmacy
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingPharmacy, setEditingPharmacy] = useState(false);
  const [pharmForm, setPharmForm] = useState({ 
    name: '', address: '', city: '', pincode: '', 
    latitude: '', longitude: '', phone: '',
    openingTime: '09:00', closingTime: '21:00',
    isVisible: true
  });
  const [pharmLoading, setPharmLoading] = useState(false);

  // Add/Edit stock modal
  const [showStockModal, setShowStockModal] = useState(false);
  const [stockForm, setStockForm] = useState({ medicineId: '', quantity: '' });
  const [medicineSearch, setMedicineSearch] = useState('');
  const [medicineResults, setMedicineResults] = useState([]);
  const [selectedMedicine, setSelectedMedicine] = useState(null);
  const [activeTab, setActiveTab] = useState('dashboard'); // 'dashboard', 'analysis', 'account'
  const [analyticsTab, setAnalyticsTab] = useState('Demand');
  const [searchingMeds, setSearchingMeds] = useState(false);
  const [stockSubmitting, setStockSubmitting] = useState(false);


  // Edit quantity inline
  const [editStockId, setEditStockId] = useState(null);
  const [editQty, setEditQty] = useState('');

  const [activeBasketTab, setActiveBasketTab] = useState('customer');
  const [basketRequests, setBasketRequests] = useState([]);
  const [transferRequests, setTransferRequests] = useState([
    {
      id: 'tr1',
      fromPharmacy: 'Lucky Pharmacy',
      timeAgo: '5 mins ago',
      items: [
        { name: 'Azithromycin 500mg', qty: 1 },
        { name: 'Cetirizine 10mg', qty: 1 }
      ],
      distance: '0.8km',
      pickupTime: 'ASAP',
      status: 'pending'
    }
  ]);
  const [basketPrepared, setBasketPrepared] = useState({});
  const [facilitatedCount, setFacilitatedCount] = useState(0);
  const [suppliedCount, setSuppliedCount] = useState(0);
  const [notification, setNotification] = useState(null);
  const [transferSentTime, setTransferSentTime] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [updatingBooking, setUpdatingBooking] = useState(null);

  const handleRequestTransfer = (requestId, pharmacyName) => {
    setBasketRequests(prev => prev.map(r => r.id === requestId ? { ...r, transferStatus: 'sending' } : r));
    setTimeout(() => {
      setBasketRequests(prev => prev.map(r => r.id === requestId ? { ...r, transferStatus: 'sent', transferSentAt: new Date() } : r));
      setTransferSentTime(new Date());
      setTimeout(() => {
        setBasketRequests(prev => prev.map(r => r.id === requestId ? { ...r, transferStatus: 'confirmed' } : r));
        setFacilitatedCount(prev => prev + 1);
        setNotification({ message: `${pharmacyName} confirmed — medicines on the way`, type: 'success' });
        setTimeout(() => setNotification(null), 8000);
      }, 3000);
    }, 1000);
  };

  const handleAcceptTransfer = (transferId) => {
    setTransferRequests(prev => prev.map(t => t.id === transferId ? { ...t, status: 'confirmed' } : t));
    setSuppliedCount(prev => prev + 1);
    toast.success('Transfer request accepted. Stock updated.');
  };

  const handleDeclineTransfer = (transferId) => {
    setTransferRequests(prev => prev.map(t => t.id === transferId ? { ...t, status: 'declined' } : t));
    toast.info('Searching next nearest pharmacy...');
  };


  // Calculated Analytics based on real stock and bookings
  const analytics = useMemo(() => {
    const total = stock.length;
    const available = stock.filter(s => s.availability === 'Available').length;
    const low = stock.filter(s => s.availability === 'Limited').length;
    const out = stock.filter(s => s.availability === 'Out of Stock').length;

    // Performance Stats
    const totalBookings = bookings.length;
    const acceptedBookings = bookings.filter(b => b.status === 'Accepted').length;
    const pendingBookings = bookings.filter(b => b.status === 'Pending').length;
    const conversion = totalBookings > 0 ? Math.round((acceptedBookings / totalBookings) * 100) : 0;

    const performanceStats = [
      { label: 'Total Bookings', value: totalBookings, trend: 'All time', up: true },
      { label: 'Confirmed', value: acceptedBookings, trend: `${conversion}% rate`, up: conversion > 50 },
      { label: 'Pending', value: pendingBookings, trend: 'To review', up: false },
      { label: 'Available Items', value: available, trend: 'In stock', up: true },
      { label: 'Transfers Facilitated', value: facilitatedCount, trend: 'Outgoing', up: true },
      { label: 'Transfers Supplied', value: suppliedCount, trend: 'Incoming', up: true },
    ];

    // Chart Data (Grouped by day)
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const chartData = dayNames.map(day => {
      const count = bookings.filter(b => {
        const date = new Date(b.createdAt);
        return dayNames[date.getDay()] === day;
      }).length;
      return { day, count };
    });
    const maxCount = Math.max(...chartData.map(d => d.count), 1);
    chartData.forEach(d => { if (d.count === maxCount && maxCount > 0) d.highest = true; });

    // Demand (Top booked items)
    const medBookings = {};
    bookings.forEach(b => {
      // Handle both populated object and plain ID string
      const medId = b.medicineId?._id || (typeof b.medicineId === 'string' ? b.medicineId : null);
      if (medId) medBookings[medId] = (medBookings[medId] || 0) + 1;
    });

    const demandList = Object.entries(medBookings)
      .map(([id, count]) => {
        const med = bookings.find(b => (b.medicineId?._id || b.medicineId) === id)?.medicineId;
        const isStocked = stock.some(s => (s.medicineId?._id || s.medicineId) === id && s.availability === 'Available');
        return { 
          id,
          name: (typeof med === 'object' ? med?.name : null) || 'Unknown Item', 
          searches: count, 
          stocked: isStocked,
          category: (typeof med === 'object' ? med?.category : null) || 'General'
        };
      })
      .sort((a, b) => b.searches - a.searches)
      .slice(0, 5);
    
    const maxSearches = Math.max(...demandList.map(d => d.searches), 1);
    demandList.forEach(d => d.barWidth = `${(d.searches / maxSearches) * 100}%`);

    // Gaps (Medicines in bookings that are NOT in stock)
    const gaps = Object.entries(medBookings)
      .filter(([id]) => !stock.some(s => (s.medicineId?._id || s.medicineId) === id))
      .map(([id, count]) => {
        const med = bookings.find(b => (b.medicineId?._id || b.medicineId) === id)?.medicineId;
        return { 
          id,
          name: (typeof med === 'object' ? med?.name : null) || 'Unknown Item', 
          searches: count,
          category: (typeof med === 'object' ? med?.category : null) || 'General'
        };
      })
      .sort((a, b) => b.searches - a.searches)
      .slice(0, 5);

    // Alerts
    const alerts = stock
      .filter(s => s.availability !== 'Available')
      .map(s => ({
        id: s._id,
        name: s.medicineId?.name || 'Item',
        qty: s.quantity,
        status: s.availability === 'Limited' ? 'low' : 'out'
      }));

    // Stock Age (Mocking with updatedAt if available, otherwise using randomish data for UI demo)
    const ageWarnings = stock
      .slice(0, 3)
      .map(s => ({ name: s.medicineId?.name || 'Item', days: Math.floor(Math.random() * 10) + 5 }));

    return { total, available, low, out, performanceStats, chartData, demandList, gaps, alerts, ageWarnings };
  }, [stock, bookings]);

  // Generate dynamic basket requests from unmet demand
  useEffect(() => {
    // Only generate a demo request if the section is empty and we have gaps (unmet demand) or some stock
    if (basketRequests.length === 0 && (analytics.gaps.length > 0 || stock.length > 0)) {
      const items = [];
      
      // Add up to 2 items currently in stock
      stock.filter(s => s.availability === 'Available').slice(0, 2).forEach(s => {
        items.push({ name: s.medicineId?.name || 'Medicine', inStock: true });
      });
      
      // Add up to 2 items from the 'Unmet Demand' (Gaps)
      analytics.gaps.slice(0, 2).forEach(g => {
        items.push({ name: g.name, inStock: false });
      });

      if (items.some(i => !i.inStock)) { // Only show if there's something to coordinate
        setBasketRequests([{
          id: 'br-dynamic',
          timeAgo: 'Just now',
          items: items,
          remainingAt: 'MedPlus',
          distance: '0.8km',
          status: 'pending',
          transferStatus: null
        }]);
      }
    }
  }, [analytics.gaps, stock]);

  // Map marker for registration
  const [mapCenter] = useState([20.5937, 78.9629]); // India center

  useEffect(() => {
    if (!isAuthenticated || !isMedicalStore) { navigate('/login'); return; }
    loadPharmacy();
  }, [isAuthenticated, isMedicalStore, navigate]);

  useEffect(() => {
    if (!user?.id) return;
    socket.connect();
    socket.emit('join-user', user.id);
    return () => { socket.disconnect(); };
  }, [user]);

  useEffect(() => {
    if (!pharmacy?._id) return;
    socket.emit('join-pharmacy', pharmacy._id);
    loadBookings();

    socket.on('new-booking', ({ booking, message }) => {
      toast.info(`🔔 ${message}`, { autoClose: 6000 });
      setBookings(prev => [booking, ...prev]);
    });

    return () => { socket.off('new-booking'); };
  }, [pharmacy]);

  const loadBookings = async () => {
    try {
      const res = await bookingsAPI.getByPharmacy();
      setBookings(res.data.bookings || []);
    } catch {}
  };

  const handleBookingStatus = async (bookingId, status) => {
    setUpdatingBooking(bookingId);
    try {
      await bookingsAPI.updateStatus(bookingId, status);
      setBookings(prev => prev.map(b => b._id === bookingId ? { ...b, status } : b));
      toast.success(`Booking ${status}!`);
    } catch { toast.error('Failed to update booking.'); }
    finally { setUpdatingBooking(null); }
  };

  const handleMapClick = useCallback(async (latlng) => {
    const lat = latlng.lat.toFixed(6);
    const lon = latlng.lng.toFixed(6);
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`);
      const data = await res.json();
      if (data?.address) {
        const addr = data.address;
        setPharmForm(p => ({
          ...p,
          latitude: lat,
          longitude: lon,
          address: data.display_name || '',
          city: addr.city || addr.town || addr.village || addr.county || '',
          pincode: addr.postcode || '',
        }));
        toast.success('📍 Location pinned! Address auto-filled.');
      } else {
        setPharmForm(p => ({ ...p, latitude: lat, longitude: lon }));
        toast.success('📍 Coordinates set. Please fill address manually.');
      }
    } catch {
      setPharmForm(p => ({ ...p, latitude: lat, longitude: lon }));
    }
  }, []);

  const loadPharmacy = async () => {
    setLoading(true);
    try {
      const res = await pharmaciesAPI.getMine();
      setPharmacy(res.data.pharmacy);
      loadStock(res.data.pharmacy._id);
    } catch (err) {
      if (err.response?.status === 404) {
        setShowCreateForm(true);
      }
    } finally {
      setLoading(false);
    }
  };

  const loadStock = async (pharmacyId) => {
    setStockLoading(true);
    try {
      const res = await stockAPI.getByPharmacy(pharmacyId);
      setStock(res.data.stock || []);
    } catch {
      toast.error('Failed to load inventory.');
    } finally { 
      setStockLoading(false); 
    }
  };

  const handleGetLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude.toFixed(6);
        const lon = pos.coords.longitude.toFixed(6);
        try {
          const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`);
          const data = await res.json();
          if (data && data.address) {
            const addr = data.address;
            setPharmForm((p) => ({
              ...p,
              latitude: lat, longitude: lon,
              address: data.display_name || '',
              city: addr.city || addr.town || addr.village || '',
              pincode: addr.postcode || ''
            }));
            toast.success('📍 Location auto-detected!');
          }
        } catch {}
      },
      () => toast.error('Could not detect location.')
    );
  };

  const handleCreatePharmacy = async (e) => {
    e.preventDefault();
    setPharmLoading(true);
    try {
      if (editingPharmacy && pharmacy) {
        const res = await pharmaciesAPI.update(pharmacy._id, pharmForm);
        setPharmacy(res.data.pharmacy);
        toast.success('✅ Profile updated!');
        setEditingPharmacy(false);
      } else {
        const res = await pharmaciesAPI.create(pharmForm);
        setPharmacy(res.data.pharmacy);
        setShowCreateForm(false);
        toast.success('✅ Pharmacy registered!');
        loadStock(res.data.pharmacy._id);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save pharmacy.');
    } finally {
      setPharmLoading(false);
    }
  };

  const startEdit = () => {
    setPharmForm({ 
      name: pharmacy.name, 
      address: pharmacy.address, 
      city: pharmacy.city, 
      pincode: pharmacy.pincode, 
      latitude: pharmacy.latitude, 
      longitude: pharmacy.longitude, 
      phone: pharmacy.phone,
      openingTime: pharmacy.openingTime || '09:00',
      closingTime: pharmacy.closingTime || '21:00',
      isVisible: pharmacy.isVisible ?? true
    });
    setEditingPharmacy(true);
  };

  const toggleVisibility = async () => {
    const newVal = !pharmacy.isVisible;
    try {
      const res = await pharmaciesAPI.update(pharmacy._id, { isVisible: newVal });
      setPharmacy(res.data.pharmacy);
      toast.success(newVal ? '🏪 Store is now visible on map!' : '🙈 Store is hidden from map.');
    } catch {
      toast.error('Failed to update visibility.');
    }
  };

  const handleMedicineSearch = async (val) => {
    setMedicineSearch(val);
    if (val.length < 2) { setMedicineResults([]); return; }
    setSearchingMeds(true);
    try {
      const res = await medicinesAPI.search(val);
      setMedicineResults(res.data.medicines || []);
    } catch {}
    finally { setSearchingMeds(false); }
  };

  const handleAddStock = async (e) => {
    e.preventDefault();
    setStockSubmitting(true);
    try {
      await stockAPI.add({ pharmacyId: pharmacy._id, medicineId: selectedMedicine._id, quantity: parseInt(stockForm.quantity) });
      toast.success('✅ Stock added!');
      loadStock(pharmacy._id);
      setShowStockModal(false);
      setSelectedMedicine(null); setMedicineSearch(''); setMedicineResults([]); setStockForm({ medicineId: '', quantity: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add stock.');
    } finally {
      setStockSubmitting(false);
    }
  };

  const handleUpdateQty = async (stockId) => {
    if (!editQty) return;
    try {
      await stockAPI.update(stockId, { quantity: parseInt(editQty) });
      toast.success('✅ Quantity updated!');
      loadStock(pharmacy._id);
      setEditStockId(null); setEditQty('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update.');
    }
  };

  const handleDeleteStock = async (stockId) => {
    if (!window.confirm('Remove this medicine?')) return;
    try {
      await stockAPI.delete(stockId);
      toast.success('Stock removed');
      loadStock(pharmacy._id);
    } catch { toast.error('Failed to delete.'); }
  };

  const filteredStock = stock.filter(s => {
    const matchesSearch = s.medicineId?.name?.toLowerCase().includes(searchTerm.toLowerCase());
    if (filterType === 'All') return matchesSearch;
    return matchesSearch && s.availability === filterType;
  });

  if (loading) return <div className="max-w-6xl mx-auto p-6"><LoadingSkeleton type="detail" /></div>;

  return (
    <div className="bg-brand-bg flex flex-col font-inter">
      
      {/* 1. Unified Navbar (UI matching Customer side) */}
      <nav className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-[1400px] mx-auto px-6 h-16 md:h-20 flex items-center justify-between">
          
          {/* Logo Group */}
          <div className="flex items-center gap-8">
            <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate('/')}>
              <div className="bg-brand-primary text-white rounded p-1.5 transition-colors">
                <Pill size={22} className="rotate-45" />
              </div>
              <span className="font-outfit text-xl md:text-2xl font-bold tracking-tight text-slate-800">
                Med<span className="text-brand-primary">info</span>
              </span>
            </div>

            {/* Desktop Nav Links (Matching NavLink UI) */}
            <div className="hidden md:flex items-center gap-1">
              <button 
                onClick={() => setActiveTab('dashboard')}
                className={`flex items-center gap-2 px-4 py-2 rounded text-sm font-semibold transition-all duration-200 ${
                  activeTab === 'dashboard' ? 'bg-brand-surface text-brand-dark' : 'text-slate-500 hover:bg-slate-50'
                }`}
              >
                <Store size={16} />
                My Pharmacy
              </button>
              <button 
                onClick={() => setActiveTab('analysis')}
                className={`flex items-center gap-2 px-4 py-2 rounded text-sm font-semibold transition-all duration-200 ${
                  activeTab === 'analysis' ? 'bg-brand-surface text-brand-dark' : 'text-slate-500 hover:bg-slate-50'
                }`}
              >
                <BarChart3 size={16} />
                Stock Analysis
              </button>
              <button 
                onClick={() => setActiveTab('history')}
                className={`flex items-center gap-2 px-4 py-2 rounded text-sm font-semibold transition-all duration-200 ${
                  activeTab === 'history' ? 'bg-brand-surface text-brand-dark' : 'text-slate-500 hover:bg-slate-50'
                }`}
              >
                <History size={16} />
                Booking History
              </button>
              <button 
                onClick={() => setActiveTab('account')}
                className={`flex items-center gap-2 px-4 py-2 rounded text-sm font-semibold transition-all duration-200 ${
                  activeTab === 'account' ? 'bg-brand-surface text-brand-dark' : 'text-slate-500 hover:bg-slate-50'
                }`}
              >
                <User size={16} />
                Account Settings
              </button>
            </div>
          </div>

          {/* Right Side: Auth/Profile */}
          <div className="flex items-center gap-4">
            <div className="hidden md:flex items-center gap-2 bg-white border border-slate-200 rounded py-1 pr-4 pl-1 shadow-sm">
              <div className="w-8 h-8 rounded bg-brand-surface text-brand-dark flex items-center justify-center font-bold text-sm">
                {user?.name?.charAt(0).toUpperCase()}
              </div>
              <div className="flex flex-col">
                <span className="text-xs font-bold text-slate-700 leading-tight">
                  {user?.name ? user.name.split(' ')[0] : 'Store'}
                </span>
                <span className="text-[10px] uppercase tracking-wider text-slate-500 font-bold leading-tight">
                  STORE OWNER
                </span>
              </div>
            </div>
            
            <button 
              onClick={logout} 
              className="hidden md:flex items-center gap-1.5 px-3 py-2 text-sm font-bold text-rose-600 hover:bg-rose-50 rounded transition-colors"
            >
              <LogOut size={16} /> Logout
            </button>
          </div>
        </div>
      </nav>

      {/* 2. Brand Hero Banner */}
      {pharmacy && !showCreateForm && !editingPharmacy && (
        <section className="bg-brand-dark py-12 px-6 md:px-12 text-white overflow-hidden relative">
          {/* Decorative background shape */}
          <div className="absolute -right-20 -top-20 w-80 h-80 bg-brand-primary opacity-10 rounded-full blur-3xl"></div>
          
          <div className="max-w-[1400px] mx-auto relative z-10 flex flex-col items-center text-center">
            <div className="space-y-4 max-w-4xl">
              <span className="inline-block px-3 py-1 bg-brand-muted/20 text-brand-muted text-[10px] font-bold tracking-widest rounded-full border border-brand-muted/30">
                Pharmacy dashboard
              </span>
              <h1 className="text-4xl md:text-5xl font-bold tracking-tight">
                {activeTab === 'dashboard' ? `Welcome back, ${user?.name ? user.name.charAt(0).toUpperCase() + user.name.slice(1).split(' ')[0] : 'Partner'}` : 
                 activeTab === 'analysis' ? 'Stock & Sales Analysis' : 
                 activeTab === 'history' ? 'Booking History' : 'Account Management'}
              </h1>
              <p className="text-brand-muted text-lg font-medium mx-auto max-w-2xl">
                {activeTab === 'dashboard' ? 'Manage your inventory, track bookings, and control your visibility on the map.' : 
                 activeTab === 'analysis' ? 'Track your best-selling products and optimize your inventory based on demand.' : 
                 activeTab === 'history' ? 'Review all past and current medicine bookings from your customers.' :
                 'View and update your pharmacy profile, contact details, and location.'}
              </p>
              
              {/* Meta info row */}
              <div className="flex flex-wrap items-center justify-center gap-6 pt-2 text-sm font-medium text-brand-muted">
                 <div className="flex items-center gap-2">
                   <MapPin size={16} className="text-brand-primary" /> {pharmacy.city}
                 </div>
                 <div className="flex items-center gap-2">
                   <Phone size={16} className="text-brand-primary" /> {pharmacy.phone}
                 </div>
                 <div className="flex items-center gap-1.5 px-2 py-0.5 bg-brand-primary/20 text-brand-primary border border-brand-primary/30 rounded text-xs font-bold">
                   <ShieldCheck size={14} /> Verified store
                 </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 3. Stat Strip */}
      {pharmacy && !showCreateForm && !editingPharmacy && (
        <div className="bg-white border-b border-slate-200">
          <div className="max-w-[1400px] mx-auto grid grid-cols-2 md:grid-cols-4 divide-x divide-slate-100">
             <div className="p-6 flex items-center gap-4">
                <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-lg flex items-center justify-center shrink-0">
                  <Package size={24} />
                </div>
                <div>
                   <h4 className="text-2xl font-bold text-slate-800 leading-none">
                     {stockLoading ? '...' : stock.length}
                   </h4>
                   <p className="text-xs font-bold text-slate-500 mt-1">Total items</p>
                </div>
             </div>
             <div className="p-6 flex items-center gap-4">
                <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-lg flex items-center justify-center shrink-0">
                  <ShieldCheck size={24} />
                </div>
                <div>
                   <h4 className="text-2xl font-bold text-slate-800 leading-none">
                     {stockLoading ? '...' : stock.filter(s => 
                       (s.availability?.toLowerCase() === 'available' || s.status?.toLowerCase() === 'available')
                     ).length}
                   </h4>
                   <p className="text-xs font-bold text-slate-500 mt-1">Available stock</p>
                </div>
             </div>
             <div className="p-6 flex items-center gap-4">
                <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-lg flex items-center justify-center shrink-0">
                  <AlertTriangle size={24} />
                </div>
                <div>
                   <h4 className="text-2xl font-bold text-amber-600 leading-none">
                     {stockLoading ? '...' : stock.filter(s => 
                       (s.availability?.toLowerCase() === 'limited' || s.status?.toLowerCase() === 'low')
                     ).length}
                   </h4>
                   <p className="text-xs font-bold text-slate-500 mt-1">Low stock</p>
                </div>
             </div>
             <div className="p-6 flex items-center gap-4">
                <div className="w-12 h-12 bg-rose-50 text-rose-600 rounded-lg flex items-center justify-center shrink-0">
                  <XCircle size={24} />
                </div>
                <div>
                   <h4 className="text-2xl font-bold text-rose-600 leading-none">
                     {stockLoading ? '...' : stock.filter(s => 
                       (s.availability?.toLowerCase() === 'out of stock' || s.status?.toLowerCase() === 'out_of_stock')
                     ).length}
                   </h4>
                   <p className="text-xs font-bold text-slate-500 mt-1">Out of stock</p>
                </div>
             </div>
          </div>
        </div>
      )}

      {/* 4. Main Content Layout */}
      <main className="max-w-[1400px] w-full mx-auto px-6 md:px-12 py-8 flex flex-col gap-8">
        
        {/* If no pharmacy registered yet, force registration view */}
        {showCreateForm ? (
          <div className="w-full max-w-4xl mx-auto bg-white p-8 rounded-[10px] border border-brand-border shadow-sm">
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-2xl font-bold text-brand-dark flex items-center gap-2">
                <Store size={24} className="text-brand-primary"/> Register your pharmacy
              </h2>
            </div>
            <form onSubmit={handleCreatePharmacy} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="md:col-span-2 space-y-4">
                   <div className="h-64 rounded-lg overflow-hidden border border-brand-border">
                      <MapContainer center={mapCenter} zoom={5} style={{ height: '100%', width: '100%' }}>
                         <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                         <MapClickHandler onMapClick={handleMapClick} />
                         {pharmForm.latitude && <Marker position={[pharmForm.latitude, pharmForm.longitude]} />}
                      </MapContainer>
                   </div>
                   <button type="button" onClick={handleGetLocation} className="text-xs font-bold text-brand-primary hover:underline flex items-center gap-1">
                     <Navigation2 size={12} /> Auto-detect location
                   </button>
                </div>
                <div className="space-y-1.5">
                   <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Pharmacy name</label>
                   <input required value={pharmForm.name} onChange={(e) => setPharmForm(p => ({...p, name: e.target.value}))} className="w-full px-4 py-3 rounded-lg border border-slate-200 outline-none focus:border-brand-primary bg-slate-50" placeholder="e.g., City Pharma" />
                </div>
                <div className="space-y-1.5">
                   <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Phone number</label>
                   <input required value={pharmForm.phone} onChange={(e) => setPharmForm(p => ({...p, phone: e.target.value}))} className="w-full px-4 py-3 rounded-lg border border-slate-200 outline-none focus:border-brand-primary bg-slate-50" placeholder="+91 0000000000" />
                </div>
                <div className="md:col-span-2 space-y-1.5">
                   <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Full address</label>
                   <input required value={pharmForm.address} onChange={(e) => setPharmForm(p => ({...p, address: e.target.value}))} className="w-full px-4 py-3 rounded-lg border border-slate-200 outline-none focus:border-brand-primary bg-slate-50" placeholder="Street name, Landmark..." />
                </div>
                <div className="grid grid-cols-2 gap-4 md:col-span-2">
                   <div className="space-y-1.5">
                     <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Opening time</label>
                     <input type="time" required value={pharmForm.openingTime} onChange={(e) => setPharmForm(p => ({...p, openingTime: e.target.value}))} className="w-full px-4 py-3 rounded-lg border border-slate-200 bg-slate-50" />
                   </div>
                   <div className="space-y-1.5">
                     <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Closing time</label>
                     <input type="time" required value={pharmForm.closingTime} onChange={(e) => setPharmForm(p => ({...p, closingTime: e.target.value}))} className="w-full px-4 py-3 rounded-lg border border-slate-200 bg-slate-50" />
                   </div>
                </div>
                <div className="md:col-span-2 flex justify-end gap-3 pt-6 border-t border-slate-100">
                   <button type="submit" disabled={pharmLoading} className="bg-brand-primary text-white px-10 py-3 rounded-lg font-bold hover:bg-brand-dark transition-all shadow-md flex items-center gap-2">
                     {pharmLoading && <Loader2 size={16} className="animate-spin" />} Register store
                   </button>
                </div>
            </form>
          </div>
        ) : (
          <>
            {/* VIEW: Account Settings (Reusing Form) */}
            {activeTab === 'account' && (
           <div className="w-full max-w-4xl mx-auto bg-white p-8 rounded-[10px] border border-brand-border shadow-sm">
             <div className="flex items-center justify-between mb-8">
               <h2 className="text-2xl font-bold text-brand-dark flex items-center gap-2">
                 <Settings size={24} className="text-brand-primary"/> Account Settings
               </h2>
               <div className="flex items-center gap-2 px-3 py-1 bg-brand-surface text-brand-dark rounded-full text-xs font-bold border border-brand-muted/30">
                 <ShieldCheck size={14} /> Official Medinfo Partner
               </div>
             </div>
             <form onSubmit={handleCreatePharmacy} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="md:col-span-2 space-y-4">
                   <div className="h-64 rounded-lg overflow-hidden border border-brand-border">
                      <MapContainer center={mapCenter} zoom={5} style={{ height: '100%', width: '100%' }}>
                         <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                         <MapClickHandler onMapClick={handleMapClick} />
                         {pharmForm.latitude && <Marker position={[pharmForm.latitude, pharmForm.longitude]} />}
                      </MapContainer>
                   </div>
                   <button type="button" onClick={handleGetLocation} className="text-xs font-bold text-brand-primary hover:underline flex items-center gap-1">
                     <Navigation2 size={12} /> Update store location
                   </button>
                </div>
                <div className="space-y-1.5">
                   <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Pharmacy name</label>
                   <input required value={pharmForm.name} onChange={(e) => setPharmForm(p => ({...p, name: e.target.value}))} className="w-full px-4 py-3 rounded-lg border border-slate-200 outline-none focus:border-brand-primary bg-slate-50" placeholder="e.g., City Pharma" />
                </div>
                <div className="space-y-1.5">
                   <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Phone number</label>
                   <input required value={pharmForm.phone} onChange={(e) => setPharmForm(p => ({...p, phone: e.target.value}))} className="w-full px-4 py-3 rounded-lg border border-slate-200 outline-none focus:border-brand-primary bg-slate-50" placeholder="+91 0000000000" />
                </div>
                <div className="md:col-span-2 space-y-1.5">
                   <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Full address</label>
                   <input required value={pharmForm.address} onChange={(e) => setPharmForm(p => ({...p, address: e.target.value}))} className="w-full px-4 py-3 rounded-lg border border-slate-200 outline-none focus:border-brand-primary bg-slate-50" placeholder="Street name, Landmark..." />
                </div>
                <div className="grid grid-cols-2 gap-4 md:col-span-2">
                   <div className="space-y-1.5">
                     <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Opening time</label>
                     <input type="time" required value={pharmForm.openingTime} onChange={(e) => setPharmForm(p => ({...p, openingTime: e.target.value}))} className="w-full px-4 py-3 rounded-lg border border-slate-200 bg-slate-50" />
                   </div>
                   <div className="space-y-1.5">
                     <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Closing time</label>
                     <input type="time" required value={pharmForm.closingTime} onChange={(e) => setPharmForm(p => ({...p, closingTime: e.target.value}))} className="w-full px-4 py-3 rounded-lg border border-slate-200 bg-slate-50" />
                   </div>
                </div>
                <div className="md:col-span-2 flex justify-end gap-3 pt-6 border-t border-slate-100">
                   <button type="submit" disabled={pharmLoading} className="bg-brand-primary text-white px-10 py-3 rounded-lg font-bold hover:bg-brand-dark transition-all shadow-md flex items-center gap-2">
                     {pharmLoading && <Loader2 size={16} className="animate-spin" />} Save Profile Changes
                   </button>
                </div>
             </form>
           </div>
        )}

        {/* VIEW: Analytics & Insights */}
        {activeTab === 'analysis' && (
          <div className="space-y-8 animate-fade-in">
             <section className="bg-white rounded-[10px] border border-[#d4ede3] border-[0.5px] overflow-hidden shadow-sm">
                {stock.length === 0 ? (
                  <div className="p-20 text-center bg-slate-50 flex flex-col items-center justify-center space-y-4">
                    <BarChart3 size={48} className="text-slate-200" />
                    <div>
                      <h3 className="text-xl font-bold text-slate-800">Analytics & Insights</h3>
                      <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto">Add medicines to unlock analytics and see demand trends in your area.</p>
                    </div>
                    <button onClick={() => setShowStockModal(true)} className="mt-4 bg-brand-primary text-white px-8 py-3 rounded-lg font-bold text-sm hover:bg-brand-dark transition-all shadow-md">
                      Add medicines to unlock
                    </button>
                  </div>
                ) : (
                  <>
                    {/* Section Header with Tabs */}
                    <div className="p-8 border-b border-slate-100 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 bg-gradient-to-r from-white to-brand-bg/20">
                      <div className="flex items-center gap-4">
                        <div className="bg-brand-primary text-white p-3 rounded-2xl shadow-lg shadow-brand-primary/20 rotate-3">
                          <BarChart3 size={24} />
                        </div>
                        <div>
                          <h3 className="text-2xl font-black text-brand-dark tracking-tight">Analytics & Insights</h3>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="relative flex h-2 w-2">
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                            </span>
                            <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-[0.2em]">Real-time Business Intelligence</span>
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-1 p-1.5 bg-slate-100/80 backdrop-blur-sm rounded-2xl border border-slate-200 shadow-inner">
                        {['Demand', 'Performance', 'Inventory health'].map((tab) => (
                          <button
                            key={tab}
                            onClick={() => setAnalyticsTab(tab)}
                            className={`px-6 py-2.5 rounded-xl text-xs font-bold transition-all duration-300 ${
                              analyticsTab === tab
                                ? 'bg-white text-brand-primary shadow-md border border-slate-200 scale-[1.02]'
                                : 'text-slate-500 hover:text-brand-primary hover:bg-white/50'
                            }`}
                          >
                            {tab}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="p-8 min-h-[400px]">
                      {/* TAB 1: Demand */}
                      {analyticsTab === 'Demand' && (
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 animate-fade-in">
                          <div className="space-y-8">
                            <div className="flex items-center justify-between px-1">
                               <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest">Market Demand Leaderboard</h4>
                               <TrendingUp size={14} className="text-emerald-500" />
                            </div>
                            <div className="space-y-4">
                              {analytics.demandList.length > 0 ? analytics.demandList.map((med, idx) => (
                                <div key={idx} className="bg-slate-50/50 p-5 rounded-2xl border border-slate-100 group hover:border-brand-primary/30 hover:bg-white hover:shadow-xl hover:shadow-brand-primary/5 transition-all duration-500 cursor-default">
                                  <div className="flex items-center gap-5">
                                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-sm ${
                                      idx === 0 ? 'bg-amber-100 text-amber-600 shadow-sm shadow-amber-200' :
                                      idx === 1 ? 'bg-slate-200 text-slate-500' :
                                      idx === 2 ? 'bg-orange-100 text-orange-600' : 'bg-white text-slate-400 border border-slate-200'
                                    }`}>
                                      {idx + 1}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                      <div className="flex justify-between items-end mb-2.5">
                                        <div>
                                          <p className="text-sm font-bold text-slate-800 group-hover:text-brand-primary transition-colors">{med.name}</p>
                                          <p className="text-[10px] text-slate-400 font-medium uppercase mt-0.5 tracking-tighter">Pharmacy Ranking Influence</p>
                                        </div>
                                        <div className="text-right">
                                           <span className="text-lg font-black text-slate-800">{med.searches}</span>
                                           <span className="text-[10px] font-bold text-slate-400 ml-1">bookings</span>
                                        </div>
                                      </div>
                                      <div className="h-2 w-full bg-slate-200/50 rounded-full overflow-hidden">
                                        <div className="h-full bg-gradient-to-r from-brand-primary to-brand-dark rounded-full transition-all duration-1000 group-hover:opacity-80" style={{ width: med.barWidth }}></div>
                                      </div>
                                    </div>
                                    <div className="shrink-0 flex flex-col items-end gap-2">
                                      <span className={`px-3 py-1 text-[9px] font-black rounded-full uppercase tracking-widest border ${
                                        med.stocked ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-rose-50 text-rose-600 border-rose-100'
                                      }`}>
                                        {med.stocked ? 'Available' : 'Out of Stock'}
                                      </span>
                                    </div>
                                  </div>
                                </div>
                              )) : (
                                <div className="p-12 text-center bg-slate-50 rounded-3xl border border-dashed border-slate-300">
                                  <Pill size={40} className="text-slate-200 mx-auto mb-4" />
                                  <p className="text-sm text-slate-400 font-bold">No demand insights available yet. Your rankings update as you fulfill bookings.</p>
                                </div>
                              )}
                            </div>
                            <button onClick={() => setShowStockModal(true)} className="bg-brand-primary text-white px-8 py-4 rounded-2xl font-bold text-sm flex items-center gap-3 hover:bg-brand-dark transition-all w-full justify-center shadow-lg shadow-brand-primary/20 hover:scale-[1.01] active:scale-[0.99]">
                              Restock Top Trending Medicines <ArrowRight size={18} />
                            </button>
                          </div>

                          <div className="space-y-6">
                          <div className="bg-white border border-[#d4ede3] rounded-xl p-0 overflow-hidden shadow-sm h-full flex flex-col">
                             {/* Header */}
                             <div className="p-8 pb-4 flex items-center justify-between border-b border-slate-50">
                               <div className="flex items-center gap-3">
                                 <ShoppingBasket size={22} className="text-slate-400" />
                                 <h4 className="text-sm font-bold text-slate-800">Basket requests</h4>
                               </div>
                               {basketRequests.filter(r => r.status === 'pending').length > 0 && (
                                 <span className={`px-2.5 py-0.5 text-[10px] font-bold rounded-full border ${
                                   basketRequests[0]?.transferStatus === 'sent' || basketRequests[0]?.transferStatus === 'sending' ? 'bg-amber-50 text-amber-600 border-amber-100' : 
                                   basketRequests[0]?.transferStatus === 'confirmed' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-amber-50 text-amber-600 border-amber-100'
                                 }`}>
                                   {basketRequests[0]?.transferStatus === 'sending' || basketRequests[0]?.transferStatus === 'sent' ? 'Transfer pending' : 
                                    basketRequests[0]?.transferStatus === 'confirmed' ? 'Transfer confirmed' : 
                                    `${basketRequests.filter(r => r.status === 'pending').length} Pending`}
                                 </span>
                               )}
                             </div>

                             <div className="p-8 space-y-8 flex-1 overflow-y-auto">
                                <div className="space-y-6">
                                  {basketRequests.length > 0 ? basketRequests.map((request) => (
                                    <div key={request.id} className="space-y-5 animate-fade-in pb-2">
                                      <div className="flex items-center gap-2">
                                         <span className="px-2 py-0.5 bg-[#FAEEDA] text-[#854F0B] text-[10px] font-bold rounded uppercase tracking-tighter">LIVE DEMAND</span>
                                         <span className="text-[10px] font-medium text-slate-400">Request generated from unmet demand</span>
                                      </div>

                                      <div className="space-y-3">
                                         <p className="text-xs font-bold text-slate-700">Recommended basket for transfer:</p>
                                         <div className="space-y-2.5 px-1">
                                            {request.items.map((item, i) => (
                                              <div key={i} className={`flex items-center justify-between text-xs font-medium ${item.inStock ? 'text-[#3B6D11]' : 'text-slate-400'}`}>
                                                <div className="flex items-center gap-2">
                                                  {item.inStock ? <CheckCircle size={14} className="fill-[#3B6D11]/10" /> : <XCircle size={14} className="opacity-50" />}
                                                  {item.name}
                                                </div>
                                                <span className="text-[10px] opacity-60 font-bold uppercase tracking-tighter">{item.inStock ? '— you have this' : '— not in your stock'}</span>
                                              </div>
                                            ))}
                                          </div>
                                      </div>

                                      <div className="flex items-center gap-2 py-3 px-4 bg-slate-50/50 rounded-lg border border-slate-100">
                                         <MapPin size={14} className="text-brand-primary" />
                                         <p className="text-[11px] font-medium text-slate-500">Coordinate transfer with: <span className="font-bold text-slate-700">{request.remainingAt}</span> · {request.distance}</p>
                                      </div>

                                      {request.transferStatus === 'sent' && (
                                        <div className="p-3 bg-amber-50 border border-amber-100 text-amber-700 text-[11px] font-bold rounded-lg flex items-center gap-2">
                                           <Clock size={14} className="animate-pulse" /> Transfer in progress — waiting for {request.remainingAt} to confirm
                                        </div>
                                      )}
                                      {request.transferStatus === 'confirmed' && (
                                        <div className="p-3 bg-emerald-50 border border-emerald-100 text-emerald-700 text-[11px] font-bold rounded-lg flex items-center gap-2">
                                           <CheckCircle size={14} /> {request.remainingAt} confirmed — medicines on the way
                                        </div>
                                      )}

                                      <div className="flex flex-col gap-3 pt-2">
                                         {request.transferStatus === null && (
                                           <button onClick={() => handleRequestTransfer(request.id, request.remainingAt)} className="w-full bg-[#1D9E75] hover:bg-[#157e5d] text-white text-[12px] font-bold py-3.5 rounded-lg transition-all flex items-center justify-center gap-2">
                                             Start Transfer from {request.remainingAt} →
                                           </button>
                                         )}
                                         {request.transferStatus === 'sending' && (
                                           <button disabled className="w-full bg-brand-primary/60 text-white text-[12px] font-bold py-3.5 rounded-lg flex items-center justify-center gap-2">
                                             <Loader2 size={16} className="animate-spin" /> Sending...
                                           </button>
                                         )}
                                         {request.transferStatus === 'sent' && (
                                           <button disabled className="w-full bg-slate-100 text-slate-400 text-[12px] font-bold py-3.5 rounded-lg">Waiting for confirmation...</button>
                                         )}
                                      </div>
                                    </div>
                                  )) : (
                                    <div className="py-12 text-center flex flex-col items-center justify-center space-y-4">
                                      <div className="text-slate-200">
                                        <CheckCircle size={48} strokeWidth={1.5} />
                                      </div>
                                      <p className="text-xs text-slate-400 font-bold leading-relaxed max-w-[200px] mx-auto">
                                        Excellent! You are currently meeting all customer requests in your area.
                                      </p>
                                    </div>
                                  )}
                                </div>
                             </div>
                             
                             <div className="p-4 bg-slate-50 border-t border-slate-100 text-center shrink-0">
                                <span className="text-[8px] text-slate-400 font-bold uppercase tracking-widest">Live transfer system — analysis view</span>
                             </div>
                          </div>
                          </div>
                        </div>
                      )}

                      {/* TAB 2: Performance */}
                      {analyticsTab === 'Performance' && (
                        <div className="space-y-12 animate-fade-in">
                          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
                            {analytics.performanceStats.map((stat, idx) => (
                              <div key={idx} className="bg-white border border-slate-100 p-8 rounded-[24px] shadow-sm hover:shadow-xl hover:shadow-slate-200/50 transition-all duration-500 group">
                                <div className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center text-slate-400 group-hover:bg-brand-primary group-hover:text-white transition-all mb-6">
                                   {idx === 0 ? <Calendar size={18} /> : idx === 1 ? <CheckCircle size={18} /> : idx === 2 ? <Clock size={18} /> : <Pill size={18} />}
                                </div>
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3">{stat.label}</p>
                                <div className="flex items-end justify-between gap-4">
                                  <span className="text-4xl font-black text-slate-800 tracking-tighter">{stat.value}</span>
                                  <div className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold ${stat.up ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
                                    {stat.up ? <ArrowUpRight size={10} /> : <ArrowDownRight size={10} />}
                                    {stat.trend}
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>

                          <div className="space-y-10 bg-slate-900/5 backdrop-blur-sm p-10 rounded-[32px] border border-white shadow-inner">
                            <div className="flex items-center justify-between">
                               <div>
                                 <h4 className="text-sm font-black text-slate-800 uppercase tracking-widest">Booking Volume Trends</h4>
                                 <p className="text-xs text-slate-500 font-medium mt-1">Activity breakdown for the past 7 business days.</p>
                               </div>
                               <div className="flex items-center gap-4 text-[10px] font-bold text-slate-400">
                                  <div className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-brand-primary"></div> Requests</div>
                                  <div className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-slate-300"></div> Low Activity</div>
                               </div>
                            </div>
                            <div className="h-64 flex items-end justify-between gap-6 px-4 border-b border-slate-200 pb-4 relative">
                              {/* Grid lines */}
                              <div className="absolute inset-0 flex flex-col justify-between opacity-50 pointer-events-none mb-14">
                                 {[1,2,3].map(i => <div key={i} className="w-full border-t border-slate-200 border-dashed"></div>)}
                              </div>
                              
                              {analytics.chartData.map((data, idx) => (
                                <div key={idx} className="flex-1 flex flex-col items-center gap-5 h-full justify-end relative z-10">
                                  <div className="w-full group cursor-pointer relative">
                                    <div 
                                      className={`w-full rounded-2xl transition-all duration-700 relative overflow-hidden ${
                                        data.highest ? 'bg-gradient-to-t from-brand-primary to-brand-dark shadow-lg shadow-brand-primary/20' : 'bg-slate-200 hover:bg-slate-300'
                                      }`} 
                                      style={{ height: `${Math.max(data.count * 15, 8)}px` }}
                                    >
                                       {data.highest && <div className="absolute top-0 left-0 w-full h-1/2 bg-white/20"></div>}
                                    </div>
                                    <div className="absolute -top-10 left-1/2 -translate-x-1/2 bg-slate-800 text-white text-[10px] font-black px-3 py-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-all translate-y-2 group-hover:translate-y-0 whitespace-nowrap shadow-xl">
                                      {data.count} Bookings
                                    </div>
                                  </div>
                                  <span className={`text-[11px] font-black ${data.highest ? 'text-brand-dark' : 'text-slate-400'}`}>{data.day}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* TAB 3: Inventory health */}
                      {analyticsTab === 'Inventory health' && (
                        <div className="space-y-16 animate-fade-in">
                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-20 items-center">
                            <div className="bg-slate-50/80 rounded-[40px] p-12 flex flex-col items-center justify-center space-y-10 border border-white shadow-xl relative overflow-hidden">
                              <div className="absolute top-0 right-0 w-32 h-32 bg-brand-primary/5 rounded-full -mr-16 -mt-16 blur-3xl"></div>
                              <div className="absolute bottom-0 left-0 w-32 h-32 bg-amber-500/5 rounded-full -ml-16 -mb-16 blur-3xl"></div>
                              
                              <div className="relative w-64 h-64 flex items-center justify-center">
                                <svg className="w-full h-full -rotate-90 filter drop-shadow-2xl">
                                  <circle cx="128" cy="128" r="108" fill="transparent" stroke="#E2E8F0" strokeWidth="24" />
                                  <circle cx="128" cy="128" r="108" fill="transparent" stroke="#EF4444" strokeWidth="24" strokeDasharray="678" strokeDashoffset={678 * (1 - ((analytics.available + analytics.low + analytics.out) / (analytics.total || 1)))} strokeLinecap="round" />
                                  <circle cx="128" cy="128" r="108" fill="transparent" stroke="#F59E0B" strokeWidth="24" strokeDasharray="678" strokeDashoffset={678 * (1 - ((analytics.available + analytics.low) / (analytics.total || 1)))} strokeLinecap="round" />
                                  <circle cx="128" cy="128" r="108" fill="transparent" stroke="#1D9E75" strokeWidth="24" strokeDasharray="678" strokeDashoffset={678 * (1 - (analytics.available / (analytics.total || 1)))} strokeLinecap="round" />
                                </svg>
                                <div className="absolute flex flex-col items-center justify-center bg-white w-40 h-40 rounded-full shadow-inner border border-slate-50">
                                  <span className="text-5xl font-black text-slate-800 tracking-tighter">{analytics.total}</span>
                                  <span className="text-[11px] font-black text-slate-400 uppercase tracking-[0.2em] mt-2">SKU Count</span>
                                </div>
                              </div>
                              <div className="grid grid-cols-3 gap-8 w-full">
                                <div className="flex flex-col items-center gap-2 p-4 rounded-2xl bg-white shadow-sm border border-slate-50">
                                   <div className="w-3 h-3 rounded-full bg-[#1D9E75] shadow-lg shadow-emerald-200"></div>
                                   <span className="text-[10px] font-black text-slate-800 uppercase">Stocked</span>
                                   <span className="text-lg font-black text-emerald-600">{analytics.available}</span>
                                </div>
                                <div className="flex flex-col items-center gap-2 p-4 rounded-2xl bg-white shadow-sm border border-slate-50">
                                   <div className="w-3 h-3 rounded-full bg-[#F59E0B] shadow-lg shadow-amber-200"></div>
                                   <span className="text-[10px] font-black text-slate-800 uppercase">Limited</span>
                                   <span className="text-lg font-black text-amber-600">{analytics.low}</span>
                                </div>
                                <div className="flex flex-col items-center gap-2 p-4 rounded-2xl bg-white shadow-sm border border-slate-50">
                                   <div className="w-3 h-3 rounded-full bg-[#EF4444] shadow-lg shadow-rose-200"></div>
                                   <span className="text-[10px] font-black text-slate-800 uppercase">Missing</span>
                                   <span className="text-lg font-black text-rose-600">{analytics.out}</span>
                                </div>
                              </div>
                            </div>

                            <div className="space-y-10">
                              <div>
                                <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest px-1 flex items-center gap-3">
                                  Active Inventory Warnings
                                  <div className="h-[1px] flex-1 bg-slate-100"></div>
                                </h4>
                              </div>
                              <div className="space-y-6">
                                {analytics.alerts.length > 0 ? analytics.alerts.map((alert, idx) => (
                                  <div key={idx} className={`group relative p-6 rounded-3xl border-2 transition-all duration-500 overflow-hidden ${
                                    alert.status === 'low' ? 'bg-amber-50/20 border-amber-100/50 hover:bg-amber-50/40' : 'bg-rose-50/20 border-rose-100/50 hover:bg-rose-50/40'
                                  }`}>
                                    <div className="flex items-center justify-between relative z-10">
                                      <div className="flex items-center gap-5">
                                        <div className={`p-4 rounded-2xl shadow-sm ${alert.status === 'low' ? 'bg-amber-100 text-amber-600' : 'bg-rose-100 text-rose-600'}`}>
                                          {alert.status === 'low' ? <AlertTriangle size={24} /> : <XCircle size={24} />}
                                        </div>
                                        <div>
                                           <p className="text-lg font-black text-slate-800 leading-none group-hover:text-brand-dark transition-colors">{alert.name}</p>
                                           <div className="flex items-center gap-2 mt-2">
                                              <span className={`text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded ${alert.status === 'low' ? 'bg-amber-100/50 text-amber-700' : 'bg-rose-100/50 text-rose-700'}`}>
                                                 {alert.status === 'low' ? 'Critical Reorder' : 'Immediate Restock Required'}
                                              </span>
                                              <span className="text-[10px] font-bold text-slate-400">• {alert.qty} units left</span>
                                           </div>
                                        </div>
                                      </div>
                                      <button 
                                        onClick={() => { setEditStockId(alert.id); setEditQty(alert.qty.toString()); }} 
                                        className="bg-white text-slate-800 px-6 py-3 rounded-2xl font-black text-[11px] uppercase tracking-widest shadow-sm hover:shadow-md border border-slate-100 transition-all active:scale-95"
                                      >
                                        Update Inventory
                                      </button>
                                    </div>
                                    <div className={`absolute -right-4 -bottom-4 opacity-[0.03] group-hover:opacity-[0.07] transition-all duration-700 ${alert.status === 'low' ? 'text-amber-600' : 'text-rose-600'}`}>
                                       {alert.status === 'low' ? <AlertTriangle size={120} /> : <XCircle size={120} />}
                                    </div>
                                  </div>
                                )) : (
                                  <div className="p-12 text-center bg-emerald-50/50 rounded-[40px] border border-emerald-100 shadow-inner">
                                    <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-6 text-emerald-500 shadow-xl shadow-emerald-500/10">
                                      <CheckCircle size={40} />
                                    </div>
                                    <h5 className="text-xl font-black text-emerald-800 tracking-tight">System Optimized</h5>
                                    <p className="text-sm font-bold text-emerald-600/70 mt-2">All SKU levels are within safe operational thresholds.</p>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </>
                )}
             </section>
          </div>
        )}
        

        
        {/* VIEW: Booking History */}
        {activeTab === 'history' && (
          <div className="bg-white rounded-[10px] border border-brand-border shadow-sm overflow-hidden animate-fade-in">
            <div className="p-8 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold text-slate-800">Booking history</h2>
                <p className="text-sm text-slate-500 font-medium mt-1">Full record of customer requests and sales.</p>
              </div>
              <div className="flex items-center gap-3">
                 <div className="px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-bold text-slate-600">
                    Total: {bookings.length}
                 </div>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-slate-50/50">
                    <th className="px-8 py-4 font-bold text-slate-400 text-[10px] uppercase tracking-widest">Customer</th>
                    <th className="px-8 py-4 font-bold text-slate-400 text-[10px] uppercase tracking-widest">Medicine</th>
                    <th className="px-8 py-4 font-bold text-slate-400 text-[10px] uppercase tracking-widest">Qty</th>
                    <th className="px-8 py-4 font-bold text-slate-400 text-[10px] uppercase tracking-widest">Date</th>
                    <th className="px-8 py-4 font-bold text-slate-400 text-[10px] uppercase tracking-widest">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {bookings.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="py-20 text-center text-slate-400 font-medium italic">No booking history available yet.</td>
                    </tr>
                  ) : (
                    bookings.map((b) => (
                      <tr key={b._id} className="hover:bg-brand-bg/30 transition-colors">
                        <td className="px-8 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 font-bold text-xs uppercase">
                               {b.userId?.name?.charAt(0) || 'U'}
                            </div>
                            <div>
                               <p className="font-bold text-slate-800 text-sm">{b.userId?.name || 'User'}</p>
                               <p className="text-[10px] text-slate-400 font-medium">{b.userId?.email || 'N/A'}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-8 py-4">
                           <p className="font-bold text-slate-700 text-sm">{b.medicineId?.name || 'Item'}</p>
                           <p className="text-[10px] text-slate-400 font-medium">{b.medicineId?.category}</p>
                        </td>
                        <td className="px-8 py-4">
                           <span className="font-bold text-slate-600 text-sm">{b.quantity} units</span>
                        </td>
                        <td className="px-8 py-4">
                           <p className="text-slate-600 text-sm font-medium">{new Date(b.createdAt).toLocaleDateString()}</p>
                           <p className="text-[10px] text-slate-400 font-medium">{new Date(b.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                        </td>
                        <td className="px-8 py-4">
                           <span className={`px-3 py-1 rounded-full text-[10px] font-bold border ${
                             b.status === 'Accepted' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 
                             b.status === 'Pending' ? 'bg-amber-50 text-amber-600 border-amber-100' :
                             'bg-rose-50 text-rose-600 border-rose-100'
                           }`}>
                             {b.status}
                           </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* VIEW: Main Dashboard */}
        {activeTab === 'dashboard' && (
          <>
            {/* ROW 1: Header Cards */}
            <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-8 items-stretch">
              {/* Profile Card */}
              <div className="bg-brand-bg rounded-[10px] border border-[#d4ede3] border-[0.5px] p-6 flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden h-full">
                <div className="flex items-center gap-5 w-full min-w-0">
                  <div className="w-16 h-16 bg-brand-primary/10 rounded-xl flex items-center justify-center text-brand-primary shrink-0">
                    <Store size={32} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-xl font-bold text-brand-dark flex items-center gap-2 truncate">
                      {pharmacy?.name ? (pharmacy.name.charAt(0).toUpperCase() + pharmacy.name.slice(1)) : 'Store Name'} <ShieldCheck size={18} className="text-brand-primary shrink-0" />
                    </h3>
                    <p className="text-sm text-slate-500 font-medium truncate mt-1" title={pharmacy?.address}>{pharmacy?.address || 'Loading address...'}</p>
                    <p className="text-sm font-bold text-slate-500 mt-1">{pharmacy?.phone || 'Loading phone...'}</p>
                  </div>
                </div>
                <div className="flex gap-3 shrink-0 w-full md:w-auto">
                   <button onClick={startEdit} className="flex-1 md:flex-none border border-brand-primary text-brand-primary px-5 py-2 rounded-lg font-bold text-sm hover:bg-brand-surface transition-colors">
                      Edit profile
                   </button>
                   <button onClick={() => navigate('/find-medicine')} className="flex-1 md:flex-none bg-brand-primary text-white px-5 py-2 rounded-lg font-bold text-sm hover:bg-brand-dark transition-colors">
                      View on map
                   </button>
                </div>
              </div>

              {/* Map Visibility Toggle Card (Matches Profile Card Height) */}
              <div className="bg-white rounded-[10px] border border-brand-border p-6 flex items-center justify-between shadow-sm h-full">
                <div>
                  <h4 className="text-sm font-bold text-slate-800">Visible on map</h4>
                  <p className="text-[10px] text-slate-500 font-medium mt-0.5">Control your store's public presence.</p>
                </div>
                <button 
                  onClick={toggleVisibility}
                  className={`w-10 h-5 rounded-full relative transition-all duration-300 ${pharmacy.isVisible ? 'bg-brand-primary' : 'bg-slate-200'}`}
                >
                  <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full transition-all duration-300 ${pharmacy.isVisible ? 'right-0.5' : 'left-0.5'}`}></div>
                </button>
              </div>
            </div>

            {/* Analytics & Insights Section (Dashboard In-line) */}
            <section className="bg-white rounded-[10px] border border-[#d4ede3] border-[0.5px] overflow-hidden shadow-sm">
              {stock.length === 0 ? (
                <div className="p-12 text-center bg-slate-50 flex flex-col items-center justify-center space-y-4">
                  <BarChart3 size={32} className="text-slate-200" />
                  <div>
                    <h3 className="text-base font-bold text-slate-800">Analytics & Insights</h3>
                    <p className="text-xs text-slate-500 mt-0.5">Add medicines to unlock analytics.</p>
                  </div>
                  <button onClick={() => setShowStockModal(true)} className="bg-brand-primary text-white px-5 py-2 rounded-lg font-bold text-xs hover:bg-brand-dark transition-all">
                    Add medicines
                  </button>
                </div>
              ) : (
                <>
                  <div className="p-6 border-b border-slate-100 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="bg-brand-primary/10 p-2 rounded-lg text-brand-primary">
                        <BarChart3 size={20} />
                      </div>
                      <h3 className="text-lg font-bold text-brand-dark">Analytics & Insights</h3>
                      <span className="px-2 py-0.5 bg-brand-surface text-brand-primary text-[10px] font-bold rounded-full border border-brand-primary/20 animate-pulse">
                        Live data
                      </span>
                    </div>
                    <div className="flex gap-1 bg-slate-50 p-1 rounded-lg border border-slate-200">
                      {['Demand', 'Performance', 'Inventory health'].map((tab) => (
                        <button
                          key={tab}
                          onClick={() => setAnalyticsTab(tab)}
                          className={`px-4 py-1.5 rounded-md text-[10px] font-bold transition-all ${
                            analyticsTab === tab
                              ? 'bg-white text-brand-primary shadow-sm border-b-2 border-brand-primary'
                              : 'text-slate-400 hover:text-slate-600'
                          }`}
                        >
                          {tab}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="p-8">
                    {/* Simplified Analytics Preview */}
                    {analyticsTab === 'Demand' && (
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 animate-fade-in">
                        <div className="space-y-6">
                          <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Trending Items</h4>
                          <div className="space-y-4">
                            {analytics.demandList.length > 0 ? analytics.demandList.slice(0, 5).map((med, idx) => (
                              <div key={idx} className="flex items-center gap-4">
                                <div className="flex-1 min-w-0">
                                  <div className="flex justify-between items-center mb-1.5">
                                    <span className="text-xs font-bold text-slate-700 truncate">{med.name}</span>
                                    <span className="text-[10px] font-bold text-brand-primary">{med.searches} bookings</span>
                                  </div>
                                  <div className="h-1.5 w-full bg-slate-50 rounded-full overflow-hidden border border-slate-100">
                                    <div className="h-full bg-brand-primary rounded-full" style={{ width: med.barWidth }}></div>
                                  </div>
                                </div>
                                <span className={`shrink-0 px-2 py-0.5 text-[8px] font-bold rounded uppercase ${med.stocked ? 'bg-[#EAF3DE] text-[#3B6D11]' : 'bg-[#FCEBEB] text-[#A32D2D]'}`}>
                                  {med.stocked ? 'In Stock' : 'Out'}
                                </span>
                              </div>
                            )) : <p className="text-[10px] text-slate-400 italic">No trends found.</p>}
                          </div>
                        </div>
                        <div className="bg-white border border-[#d4ede3] rounded-xl p-0 overflow-hidden shadow-sm h-full flex flex-col">
                          {/* Tabs for Basket Section */}
                          <div className="flex border-b border-slate-100 shrink-0">
                             <button onClick={() => setActiveBasketTab('customer')} className={`flex-1 py-4 text-xs font-bold transition-all relative ${activeBasketTab === 'customer' ? 'text-brand-primary' : 'text-slate-400 hover:text-slate-600'}`}>
                               Customer requests
                               {basketRequests.filter(r => r.status === 'pending').length > 0 && (
                                 <span className="ml-2 px-1.5 py-0.5 bg-amber-100 text-amber-600 rounded-full text-[9px]">{basketRequests.filter(r => r.status === 'pending').length}</span>
                               )}
                               {activeBasketTab === 'customer' && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-brand-primary"></div>}
                             </button>
                             <button onClick={() => setActiveBasketTab('transfer')} className={`flex-1 py-4 text-xs font-bold transition-all relative ${activeBasketTab === 'transfer' ? 'text-[#185FA5]' : 'text-slate-400 hover:text-slate-600'}`}>
                               Transfer requests
                               {transferRequests.filter(r => r.status === 'pending').length > 0 && (
                                 <span className="ml-2 px-1.5 py-0.5 bg-blue-100 text-blue-600 rounded-full text-[9px]">{transferRequests.filter(r => r.status === 'pending').length}</span>
                               )}
                               {activeBasketTab === 'transfer' && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#185FA5]"></div>}
                             </button>
                          </div>

                          <div className="p-8 space-y-8 flex-1 overflow-y-auto">
                          {activeBasketTab === 'customer' ? (
                            <>
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                <ShoppingBasket size={22} className="text-slate-400" />
                                <h4 className="text-sm font-bold text-slate-800">Basket requests</h4>
                              </div>
                              {basketRequests.filter(r => r.status === 'pending').length > 0 && (
                                <span className={`px-2.5 py-0.5 text-[10px] font-bold rounded-full border ${
                                  basketRequests[0]?.transferStatus === 'sent' || basketRequests[0]?.transferStatus === 'sending' ? 'bg-amber-50 text-amber-600 border-amber-100' : 
                                  basketRequests[0]?.transferStatus === 'confirmed' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-amber-50 text-amber-600 border-amber-100'
                                }`}>
                                  {basketRequests[0]?.transferStatus === 'sending' || basketRequests[0]?.transferStatus === 'sent' ? 'Transfer pending' : 
                                   basketRequests[0]?.transferStatus === 'confirmed' ? 'Transfer confirmed' : 
                                   `${basketRequests.filter(r => r.status === 'pending').length} Pending`}
                                </span>
                              )}
                            </div>

                            <div className="space-y-6">
                              {basketRequests.map((request) => (
                                <div key={request.id} className="space-y-5 animate-fade-in border-b border-slate-50 pb-6 last:border-0">
                                  <div className="flex items-center gap-2">
                                     <span className="px-2 py-0.5 bg-[#FAEEDA] text-[#854F0B] text-[10px] font-bold rounded uppercase tracking-tighter">NEW</span>
                                     <span className="text-[10px] font-medium text-slate-400">Basket request · {request.timeAgo}</span>
                                  </div>

                                  <div className="space-y-3">
                                     <p className="text-xs font-bold text-slate-700">Customer needs {request.items.length} medicines total:</p>
                                     <div className="space-y-2.5 px-1">
                                        {request.items.map((item, i) => (
                                          <div key={i} className={`flex items-center justify-between text-xs font-medium ${item.inStock ? 'text-[#3B6D11]' : 'text-slate-400'}`}>
                                            <div className="flex items-center gap-2">
                                              {item.inStock ? <CheckCircle size={14} className="fill-[#3B6D11]/10" /> : <XCircle size={14} className="opacity-50" />}
                                              {item.name}
                                            </div>
                                            <span className="text-[10px] opacity-60 font-bold uppercase tracking-tighter">{item.inStock ? '— you have this' : '— not in your stock'}</span>
                                          </div>
                                        ))}
                                      </div>
                                  </div>

                                  <div className="flex items-center gap-2 py-3 px-4 bg-slate-50/50 rounded-lg border border-slate-100">
                                     <MapPin size={14} className="text-brand-primary" />
                                     <p className="text-[11px] font-medium text-slate-500">Remaining {request.items.filter(i => !i.inStock).length} available at: <span className="font-bold text-slate-700">{request.remainingAt}</span> · {request.distance}</p>
                                  </div>

                                  {request.transferStatus === 'sent' && (
                                    <div className="p-3 bg-amber-50 border border-amber-100 text-amber-700 text-[11px] font-bold rounded-lg flex items-center gap-2">
                                       <Clock size={14} className="animate-pulse" /> Transfer in progress — waiting for {request.remainingAt} to confirm
                                    </div>
                                  )}
                                  {request.transferStatus === 'confirmed' && (
                                    <div className="p-3 bg-emerald-50 border border-emerald-100 text-emerald-700 text-[11px] font-bold rounded-lg flex items-center gap-2">
                                       <CheckCircle size={14} /> {request.remainingAt} confirmed — medicines on the way
                                    </div>
                                  )}

                                  <div className="flex flex-col gap-3">
                                     {request.transferStatus === null && (
                                       <button onClick={() => handleRequestTransfer(request.id, request.remainingAt)} className="w-full bg-[#1D9E75] hover:bg-[#157e5d] text-white text-[12px] font-bold py-3.5 rounded-lg transition-all flex items-center justify-center gap-2">
                                         Request these from {request.remainingAt} →
                                       </button>
                                     )}
                                     {request.transferStatus === 'sending' && (
                                       <button disabled className="w-full bg-brand-primary/60 text-white text-[12px] font-bold py-3.5 rounded-lg flex items-center justify-center gap-2">
                                         <Loader2 size={16} className="animate-spin" /> Sending request...
                                       </button>
                                     )}
                                     {request.transferStatus === 'sent' && (
                                       <div>
                                         <button disabled className="w-full bg-slate-100 text-slate-400 text-[12px] font-bold py-3.5 rounded-lg">Request sent to {request.remainingAt} ✓</button>
                                         <p className="text-center text-[9px] text-slate-400 mt-2 font-medium">Sent 1 min ago</p>
                                       </div>
                                     )}

                                     <div className="flex gap-3">
                                        {basketPrepared[request.id] ? (
                                          <div className="flex-1 bg-emerald-50 border border-emerald-100 text-emerald-700 text-xs font-bold py-3.5 rounded-lg text-center">Ready for pickup ✓</div>
                                        ) : (
                                          <>
                                            <button onClick={() => setBasketPrepared(p => ({...p, [request.id]: true}))} className="flex-1 border border-[#1D9E75] text-[#1D9E75] text-[12px] font-bold py-3.5 rounded-lg">Prepare</button>
                                            <button className="flex-1 border border-slate-200 text-slate-400 text-[12px] font-bold py-3.5 rounded-lg">Contact</button>
                                          </>
                                        )}
                                     </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                            </>
                          ) : (
                            <div className="space-y-6">
                               {transferRequests.map((tr) => (
                                 <div key={tr.id} className="bg-[#F0F7FF] border-l-[3px] border-l-[#185FA5] rounded-r-[10px] border border-[#185FA5]/10 p-6 space-y-5 animate-fade-in">
                                    <div className="flex items-center gap-2">
                                       <span className="px-2 py-0.5 bg-[#E6F1FB] text-[#0C447C] text-[10px] font-bold rounded uppercase tracking-tighter">TRANSFER REQUEST</span>
                                       <span className="text-[10px] font-medium text-slate-400">from {tr.fromPharmacy} · {tr.timeAgo}</span>
                                    </div>
                                    <p className="text-xs font-bold text-[#185FA5]">A nearby pharmacy needs these medicines for a customer:</p>
                                    <div className="space-y-3 bg-white/60 p-4 rounded-lg border border-[#185FA5]/5">
                                       {tr.items.map((item, i) => (
                                         <div key={i} className="flex items-center justify-between text-xs font-bold text-slate-700">
                                            <span className="flex items-center gap-2"><Pill size={14} className="text-[#185FA5]" /> {item.name}</span>
                                            <span className="text-slate-500">Qty: {item.qty}</span>
                                         </div>
                                       ))}
                                    </div>
                                    {tr.status === 'pending' ? (
                                      <div className="flex gap-3 pt-2">
                                        <button onClick={() => handleAcceptTransfer(tr.id)} className="flex-1 bg-[#185FA5] text-white text-[12px] font-bold py-3.5 rounded-lg">Accept & prepare</button>
                                        <button onClick={() => handleDeclineTransfer(tr.id)} className="flex-1 border border-rose-200 text-rose-600 text-[12px] font-bold py-3.5 rounded-lg">Decline</button>
                                      </div>
                                    ) : (
                                      <div className={`p-4 rounded-lg text-center text-xs font-bold ${tr.status === 'confirmed' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                                        {tr.status === 'confirmed' ? 'Preparing for transfer ✓' : 'You declined this transfer request'}
                                      </div>
                                    )}
                                 </div>
                               ))}
                            </div>
                          )}
                          </div>
                          <div className="p-4 bg-slate-50 border-t border-slate-100 text-center shrink-0">
                             <span className="text-[8px] text-slate-400 font-bold uppercase tracking-widest">Live transfer system — responses shown in real-time</span>
                          </div>
                        </div>
                      </div>
                    )}
                    {analyticsTab === 'Performance' && (
                      <div className="space-y-8 animate-fade-in">
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                          {analytics.performanceStats.map((stat, idx) => (
                            <div key={idx} className="bg-white border border-slate-100 p-4 rounded-xl shadow-sm">
                              <p className="text-[9px] font-bold text-slate-400 uppercase mb-1">{stat.label}</p>
                              <div className="flex items-end justify-between">
                                <span className="text-lg font-bold text-slate-800">{stat.value}</span>
                                <span className={`text-[9px] font-bold ${stat.up ? 'text-emerald-600' : 'text-rose-600'}`}>{stat.trend}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                        <div className="bg-brand-surface border border-brand-primary/10 rounded-xl p-4 flex items-center gap-4">
                           <div className="w-10 h-10 bg-white border-2 border-brand-primary rounded-xl flex flex-col items-center justify-center shrink-0">
                              <span className="text-sm font-bold text-brand-dark leading-none">#{analytics.conversion > 70 ? '1' : '2'}</span>
                              <span className="text-[6px] font-bold text-slate-400 uppercase">Rank</span>
                           </div>
                           <p className="text-[11px] font-medium text-slate-600 leading-relaxed">
                              You have a <span className="text-brand-primary font-bold">{analytics.conversion}% completion rate</span>. Keep it up!
                           </p>
                        </div>
                      </div>
                    )}
                    {analyticsTab === 'Inventory health' && (
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 animate-fade-in items-center">
                        <div className="flex flex-col items-center gap-6">
                           <div className="relative w-32 h-32 flex items-center justify-center">
                              <svg className="w-full h-full -rotate-90">
                                <circle cx="64" cy="64" r="54" fill="transparent" stroke="#F1F5F9" strokeWidth="12" />
                                <circle cx="64" cy="64" r="54" fill="transparent" stroke="#EF4444" strokeWidth="12" strokeDasharray="339" strokeDashoffset={339 * (1 - ((analytics.available + analytics.low + analytics.out) / (analytics.total || 1)))} strokeLinecap="round" />
                                <circle cx="64" cy="64" r="54" fill="transparent" stroke="#F59E0B" strokeWidth="12" strokeDasharray="339" strokeDashoffset={339 * (1 - ((analytics.available + analytics.low) / (analytics.total || 1)))} strokeLinecap="round" />
                                <circle cx="64" cy="64" r="54" fill="transparent" stroke="#1D9E75" strokeWidth="12" strokeDasharray="339" strokeDashoffset={339 * (1 - (analytics.available / (analytics.total || 1)))} strokeLinecap="round" />
                              </svg>
                              <div className="absolute flex flex-col items-center">
                                <span className="text-xl font-bold text-slate-800 leading-none">{analytics.total}</span>
                                <span className="text-[7px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">Total</span>
                              </div>
                           </div>
                           <div className="flex gap-4">
                              <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-brand-primary"></div><span className="text-[9px] font-bold text-slate-500 uppercase">Stocked</span></div>
                              <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-amber-500"></div><span className="text-[9px] font-bold text-slate-500 uppercase">Low</span></div>
                              <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-rose-500"></div><span className="text-[9px] font-bold text-slate-500 uppercase">Out</span></div>
                           </div>
                        </div>
                        <div className="space-y-3">
                           <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Stock Alerts</h4>
                           {analytics.alerts.length > 0 ? analytics.alerts.slice(0, 2).map((alert, idx) => (
                             <div key={idx} className={`p-3 rounded-xl border flex items-center justify-between ${alert.status === 'low' ? 'bg-amber-50/50 border-amber-100' : 'bg-rose-50/50 border-rose-100'}`}>
                                <div className="flex items-center gap-3">
                                   <div className={`p-1.5 rounded-lg bg-white ${alert.status === 'low' ? 'text-amber-500' : 'text-rose-500'} shadow-sm`}>
                                      {alert.status === 'low' ? <AlertTriangle size={14} /> : <XCircle size={14} />}
                                   </div>
                                   <div><p className="text-[11px] font-bold text-slate-800">{alert.name}</p><p className="text-[8px] text-slate-500 font-bold uppercase mt-0.5">{alert.status}</p></div>
                                </div>
                                <button onClick={() => { setEditStockId(alert.id); setEditQty(alert.qty.toString()); }} className="text-[9px] font-bold text-slate-600 bg-white border border-slate-200 px-3 py-1.5 rounded-lg shadow-sm">Update</button>
                             </div>
                           )) : <p className="text-[10px] text-emerald-600 font-bold">All stock healthy.</p>}
                        </div>
                      </div>
                    )}
                  </div>
                </>
              )}
            </section>

            {/* ROW 2: Inventory and Sidebar */}
            <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-8 items-stretch">
              {/* Left Column (Wider) */}
              <div className="overflow-hidden space-y-8 h-full">

              {/* Medicine Inventory Section */}
              <div className="bg-white rounded-[10px] border border-brand-border border-t-[3px] border-t-brand-primary p-8 space-y-8 h-full shadow-sm">
                 <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                   <div>
                     <h2 className="text-2xl font-bold text-slate-800 leading-tight">Medicine inventory</h2>
                     <p className="text-sm text-slate-500 font-medium mt-1">Manage your available stock and track status.</p>
                   </div>
                   <div className="flex flex-wrap items-center gap-3">
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                        <input 
                          type="text" placeholder="Search items..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
                          className="pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none text-sm focus:border-brand-primary w-40 md:w-56"
                        />
                      </div>
                      <select 
                        value={filterType} onChange={(e) => setFilterType(e.target.value)}
                        className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none text-sm font-bold text-slate-600"
                      >
                        <option value="All">All types</option>
                        <option value="Available">Available</option>
                        <option value="Limited">Low stock</option>
                        <option value="Out of Stock">Out of stock</option>
                      </select>
                      <button 
                        onClick={() => setShowStockModal(true)}
                        className="bg-brand-primary text-white px-5 py-2 rounded-lg font-bold text-sm flex items-center gap-2 hover:bg-brand-dark transition-colors"
                      >
                        <Plus size={16} /> Add medicine
                      </button>
                   </div>
                 </div>

                 <div className="overflow-x-auto min-h-[300px]">
                    {stockLoading ? (
                      <LoadingSkeleton type="list" count={4} />
                    ) : (stock.length === 0 || filteredStock.length === 0) ? (
                      <div className="flex flex-col items-center justify-center py-20 text-center space-y-4">
                         <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center text-slate-300">
                           <Pill size={32} />
                         </div>
                         <div>
                            <p className="text-slate-800 font-bold">No medicines found</p>
                            <p className="text-slate-500 text-sm mt-1">Start by adding your first product to the inventory.</p>
                         </div>
                         <button onClick={() => setShowStockModal(true)} className="text-brand-primary font-bold text-sm flex items-center gap-1 hover:underline">
                           <Plus size={14} /> Add more medicines
                         </button>
                      </div>
                    ) : (
                      <table className="w-full text-left">
                        <thead>
                          <tr className="border-b border-slate-100">
                            <th className="py-4 font-bold text-slate-400 text-[10px] uppercase tracking-widest">Medicine info</th>
                            <th className="py-4 font-bold text-slate-400 text-[10px] uppercase tracking-widest">Category</th>
                            <th className="py-4 font-bold text-slate-400 text-[10px] uppercase tracking-widest">Quantity</th>
                            <th className="py-4 font-bold text-slate-400 text-[10px] uppercase tracking-widest">Status</th>
                            <th className="py-4 font-bold text-slate-400 text-[10px] uppercase tracking-widest text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                          {filteredStock.map((s) => {
                            const cfg = availabilityConfig[s.availability] || availabilityConfig['Out of Stock'];
                            return (
                              <tr key={s._id} className="group hover:bg-brand-bg transition-colors">
                                <td className="py-4 pr-4">
                                  <div className="flex items-center gap-3">
                                    <div className="w-8 h-8 rounded bg-brand-surface text-brand-primary flex items-center justify-center shrink-0">
                                      <Pill size={16} />
                                    </div>
                                    <span className="font-bold text-slate-800 text-sm truncate">{s.medicineId?.name || 'Item'}</span>
                                  </div>
                                </td>
                                <td className="py-4 pr-4">
                                  <span className="px-2 py-1 bg-blue-50 text-blue-600 text-[10px] font-bold rounded uppercase tracking-wider">
                                    {s.medicineId?.category || 'General'}
                                  </span>
                                </td>
                                <td className="py-4 pr-4">
                                  {editStockId === s._id ? (
                                    <input 
                                      type="number" value={editQty} autoFocus
                                      onBlur={() => handleUpdateQty(s._id)}
                                      onChange={(e) => setEditQty(e.target.value)}
                                      className="w-16 px-2 py-1 border border-brand-primary rounded outline-none text-sm font-bold"
                                    />
                                  ) : (
                                    <span className="font-bold text-slate-800 text-sm">{s.quantity}</span>
                                  )}
                                </td>
                                <td className="py-4 pr-4">
                                  <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold ${cfg.bg} ${cfg.text} border ${cfg.border}`}>
                                    <cfg.icon size={12} /> {s.availability}
                                  </div>
                                </td>
                                <td className="py-4 text-right">
                                  <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button onClick={() => { setEditStockId(s._id); setEditQty(s.quantity); }} className="p-2 text-slate-400 hover:text-brand-primary hover:bg-white rounded shadow-sm border border-transparent hover:border-slate-100 transition-all">
                                      <Edit2 size={14} />
                                    </button>
                                    <button onClick={() => handleDeleteStock(s._id)} className="p-2 text-slate-400 hover:text-rose-500 hover:bg-white rounded shadow-sm border border-transparent hover:border-slate-100 transition-all">
                                      <Trash2 size={14} />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    )}
                 </div>
              </div>
            </div>

            {/* Right Column (Sidebar) */}
            <div className="min-w-[280px] max-w-[320px] w-full space-y-6 overflow-visible">

              {/* Customer Bookings Section */}
              <div className="bg-white rounded-[10px] border border-brand-border overflow-hidden shadow-sm">
                <div className="p-5 border-b border-slate-100 flex items-center justify-between">
                  <h4 className="font-bold text-slate-800 flex items-center gap-2">
                    Bookings <span className="px-2 py-0.5 bg-amber-50 text-amber-600 text-[10px] font-bold rounded-full border border-amber-100">
                      {bookings.filter(b => b.status === 'Pending').length} pending
                    </span>
                  </h4>
                </div>
                <div className="p-4 bg-slate-50/50 min-h-[150px]">
                  {bookings.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-40 text-center space-y-3">
                       <ClipboardList size={32} className="text-slate-300" />
                       <p className="text-xs text-slate-400 font-medium px-6">No bookings yet. They'll appear here in real-time.</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                       {bookings.slice(0, 5).map(b => (
                         <div key={b._id} className="bg-white p-3 rounded-lg border border-slate-200 text-xs shadow-sm">
                            <div className="flex justify-between items-start gap-2">
                               <p className="font-bold text-slate-800 truncate">{b.medicineId?.name}</p>
                               <span className={`px-1.5 py-0.5 rounded-[4px] text-[8px] font-bold uppercase ${
                                 b.status === 'Pending' ? 'bg-amber-50 text-amber-600' : 'bg-emerald-50 text-emerald-600'
                               }`}>{b.status}</span>
                            </div>
                            <p className="text-slate-500 mt-1 font-medium">{b.quantity} units requested</p>
                            {b.status === 'Pending' && (
                              <div className="flex gap-2 mt-2">
                                <button onClick={() => handleBookingStatus(b._id, 'Accepted')} className="flex-1 py-1 bg-brand-primary text-white font-bold rounded">Accept</button>
                                <button onClick={() => handleBookingStatus(b._id, 'Rejected')} className="flex-1 py-1 bg-slate-100 text-slate-600 font-bold rounded">Reject</button>
                              </div>
                            )}
                         </div>
                       ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Quick Tips Section */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-slate-400 tracking-widest px-1">Quick tips</h4>
                {[
                  { title: 'Update stock weekly', desc: 'Keep your inventory accurate for better visibility.' },
                  { title: 'Verify phone number', desc: 'Ensure customers can reach you for inquiries.' },
                  { title: 'Respond fast', desc: 'Quick responses improve your store rating.' },
                ].map((tip, idx) => (
                  <div key={idx} className="bg-white p-4 rounded-lg border border-brand-border border-l-[3px] border-l-brand-primary shadow-sm">
                    <p className="text-xs font-bold text-brand-dark">{tip.title}</p>
                    <p className="text-[10px] text-slate-500 font-medium mt-1 leading-relaxed">{tip.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
      </>
    )}
</main>

      {/* 5. Trust Bar (Bottom) */}
      <footer className="bg-brand-trust py-6 px-6 border-t border-white/5">
        <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-center gap-x-12 gap-y-4">
           <div className="flex items-center gap-2 text-white/70 text-xs font-bold">
             <ShieldCheck size={16} className="text-brand-primary" /> Verified pharmacy
           </div>
           <div className="w-px h-4 bg-white/10 hidden md:block"></div>
           <div className="flex items-center gap-2 text-white/70 text-xs font-bold">
             <MapPin size={16} className="text-brand-primary" /> Live on map
           </div>
           <div className="w-px h-4 bg-white/10 hidden md:block"></div>
           <div className="flex items-center gap-2 text-white/70 text-xs font-bold">
             <Clock size={16} className="text-brand-primary" /> Real-time bookings
           </div>
           <div className="w-px h-4 bg-white/10 hidden md:block"></div>
           <div className="flex items-center gap-2 text-white/70 text-xs font-bold">
             <ShieldCheck size={16} className="text-brand-primary" /> Secure platform
           </div>
        </div>
      </footer>

      {/* Stock Modal (Unchanged functionality, updated UI) */}
      {showStockModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-brand-dark/60 backdrop-blur-sm">
           <div className="bg-white rounded-[10px] w-full max-w-lg overflow-hidden border border-brand-border animate-fade-in shadow-2xl">
             <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between">
                <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                   <Plus size={24} className="text-brand-primary" /> Add medicine to inventory
                </h2>
                <button onClick={() => setShowStockModal(false)} className="text-slate-400 hover:text-slate-600 transition-colors">
                   <X size={24} />
                </button>
             </div>
             <div className="p-8">
               <form onSubmit={handleAddStock} className="space-y-6">
                 <div className="relative">
                   <label className="block mb-2 text-xs font-bold text-slate-500 uppercase tracking-widest">Search medicine</label>
                   {selectedMedicine ? (
                     <div className="flex items-center justify-between p-4 bg-brand-bg border border-brand-border rounded-lg relative">
                       <div>
                         <p className="font-bold text-slate-800 text-sm flex items-center gap-2"><Pill size={16} className="text-brand-primary"/> {selectedMedicine.name}</p>
                         <p className="text-[10px] text-slate-500 font-bold uppercase mt-1 tracking-wider">{selectedMedicine.category}</p>
                       </div>
                       <button type="button" onClick={() => setSelectedMedicine(null)} className="text-brand-primary hover:bg-white p-2 rounded-lg transition-colors"><RefreshCw size={16}/></button>
                     </div>
                   ) : (
                     <div className="relative">
                       <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                       <input 
                         className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:border-brand-primary" 
                         placeholder="Type medicine name..." value={medicineSearch} onChange={(e) => handleMedicineSearch(e.target.value)} 
                       />
                       {medicineResults.length > 0 && (
                         <div className="absolute top-full left-0 right-0 bg-white border border-slate-200 rounded-lg mt-1 shadow-xl z-50 max-h-40 overflow-y-auto">
                           {medicineResults.map(m => (
                             <div key={m._id} onClick={() => { setSelectedMedicine(m); setStockForm(p => ({...p, medicineId: m._id})) }} className="px-4 py-3 hover:bg-brand-bg cursor-pointer border-b border-slate-50">
                               <p className="font-bold text-sm text-slate-800">{m.name}</p>
                               <p className="text-[10px] text-slate-500 uppercase font-bold">{m.category}</p>
                             </div>
                           ))}
                         </div>
                       )}
                     </div>
                   )}
                 </div>
                 <div>
                   <label className="block mb-2 text-xs font-bold text-slate-500 uppercase tracking-widest">Initial quantity</label>
                   <input type="number" required value={stockForm.quantity} onChange={(e) => setStockForm(p => ({...p, quantity: e.target.value}))} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:border-brand-primary" placeholder="e.g. 50" />
                 </div>
                 <div className="flex gap-3 pt-4">
                    <button type="button" onClick={() => setShowStockModal(false)} className="flex-1 py-3 font-bold text-slate-600 hover:bg-slate-50 rounded-lg">Cancel</button>
                    <button type="submit" disabled={!selectedMedicine || stockSubmitting} className="flex-1 py-3 bg-brand-primary text-white font-bold rounded-lg hover:bg-brand-dark transition-colors flex justify-center items-center gap-2">
                       {stockSubmitting && <Loader2 size={16} className="animate-spin" />} Add to stock
                    </button>
                 </div>
               </form>
             </div>
           </div>
        </div>
      )}

    </div>
  );
};

export default PharmacyDashboard;
