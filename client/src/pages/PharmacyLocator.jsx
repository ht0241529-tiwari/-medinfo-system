import { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { toast } from 'react-toastify';
import { pharmaciesAPI, bookingsAPI, medicinesAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import MapView from '../components/MapView';
import PharmacyCard from '../components/PharmacyCard';
import LoadingSkeleton from '../components/LoadingSkeleton';
import { MapPin, Search, Navigation2, RefreshCw, AlertCircle, Pill, ChevronDown, CheckCircle2, ShoppingCart, X, Loader2, Minus, Plus, Heart, ClipboardCheck } from 'lucide-react';

const cities = [
  { name: 'Mumbai', lat: 19.0760, lon: 72.8777 },
  { name: 'Delhi', lat: 28.6139, lon: 77.2090 },
  { name: 'Pune', lat: 18.5204, lon: 73.8567 },
  { name: 'Bangalore', lat: 12.9716, lon: 77.5946 },
  { name: 'Chennai', lat: 13.0827, lon: 80.2707 },
];

const PharmacyLocator = () => {
  const { isAuthenticated, isCustomer } = useAuth();
  const [query, setQuery] = useState('');
  const [searched, setSearched] = useState(false);
  const [pharmacies, setPharmacies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showOutOfStock, setShowOutOfStock] = useState(false);
  
  const [userLocation, setUserLocation] = useState(cities[0]);
  const [isLocationActual, setIsLocationActual] = useState(false);
  const [locationStatusMsg, setLocationStatusMsg] = useState('Detecting location...');
  const [selectedCity, setSelectedCity] = useState('Mumbai');

  const [sortBy, setSortBy] = useState('auto');
  const [medicineName, setMedicineName] = useState('');

  // Booking modal state
  const [bookingModal, setBookingModal] = useState(null); // { pharmacy, medicineId, medicineName }
  const [bookingQty, setBookingQty] = useState(1);
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  
  const location = useLocation();
  const searchRef = useRef(null);

  useEffect(() => {
    // Parse URL params first
    const queryParams = new URLSearchParams(location.search);
    const searchParam = queryParams.get('medicineName') || queryParams.get('query');
    if (searchParam) {
      setQuery(searchParam);
      setMedicineName(searchParam);
      // If we already have userLocation (e.g. from a previous session or if it loaded fast), trigger search
      if (userLocation) {
        triggerSearch(userLocation, searchParam);
      }
    }
    
    // Attempt geolocation
    initLocation(searchParam);
  }, []);

  const initLocation = (initialMedicine = '') => {
    if (!navigator.geolocation) {
      handleLocationFallback('Geolocation is not supported. Showing results for Mumbai.', initialMedicine);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lon: pos.coords.longitude };
        setUserLocation(coords);
        setIsLocationActual(true);
        setSelectedCity('Auto');
        setLocationStatusMsg('');
        
        // Auto search
        if (initialMedicine) {
            triggerSearch(coords, initialMedicine);
        } else {
            loadGenericPharmacies(coords);
        }
      },
      () => {
        handleLocationFallback('Location access denied. Showing results for Mumbai.', initialMedicine);
      },
      { timeout: 10000 }
    );
  };

  const handleLocationFallback = (msg, medName) => {
    setIsLocationActual(false);
    setUserLocation(cities[0]); // Mumbai
    setSelectedCity('Mumbai');
    setLocationStatusMsg(msg);
    toast.info('Using default city: Mumbai');
    
    if (medName) {
        triggerSearch(cities[0], medName);
    } else {
        loadGenericPharmacies(cities[0]);
    }
  };

  const requestActualLocation = () => {
    setLocationStatusMsg('Requesting location...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lon: pos.coords.longitude };
        setUserLocation(coords);
        setIsLocationActual(true);
        setSelectedCity('Auto');
        setLocationStatusMsg('');
        toast.success('Location updated!');
        if (query) triggerSearch(coords, query);
        else loadGenericPharmacies(coords);
      },
      () => {
        toast.error('Location access denied. Please enable it in your browser settings.');
        setLocationStatusMsg('Location access denied. Showing results for ' + selectedCity);
      }
    );
  };

  const changeCity = (cityName) => {
    const city = cities.find(c => c.name === cityName);
    if (!city) return;
    
    setSelectedCity(city.name);
    setUserLocation({ lat: city.lat, lon: city.lon });
    setIsLocationActual(false);
    setLocationStatusMsg(`Showing results based on selected city (${city.name})`);
    
    if (query) triggerSearch(city, query);
    else loadGenericPharmacies(city);
  };

  const loadGenericPharmacies = async (coords) => {
    setLoading(true);
    try {
      const res = await pharmaciesAPI.getNearby(coords.lat, coords.lon);
      setPharmacies(res.data.pharmacies || []);
      setSearched(false);
      setMedicineName('');
    } catch {
      setPharmacies([]);
    } finally {
      setLoading(false);
    }
  };

  const handleManualSearch = (e) => {
    e?.preventDefault();
    if (!query.trim()) {
        loadGenericPharmacies(userLocation);
        return;
    }
    triggerSearch(userLocation, query.trim());
  };

  const triggerSearch = async (coords, medName) => {
    setLoading(true);
    setSearched(true);
    setMedicineName(medName);
    setQuery(medName);

    try {
      const res = await pharmaciesAPI.getNearby(coords.lat, coords.lon, medName);
      setPharmacies(res.data.pharmacies || []);
    } catch (err) {
      toast.error('Failed to find pharmacies.');
      setPharmacies([]);
    } finally {
      setLoading(false);
    }
  };

  const filteredPharmacies = pharmacies.filter(p => {
    // Hide pharmacies with no name or names that look like raw IDs (long hex strings)
    const isIdOnly = !p.name || /^[a-f0-9]{20,}$/i.test(p.name);
    if (isIdOnly) return false;

    if (!showOutOfStock) {
      const isOutOfStock = p.stockInfo?.availability === 'Out of Stock' || p.stockInfo?.quantity === 0;
      if (isOutOfStock) return false;
    }

    return true;
  });

  const sortedPharmacies = [...filteredPharmacies].sort((a, b) => {
    // Prioritize Open pharmacies
    if (a.isOpen !== b.isOpen) return a.isOpen ? -1 : 1;

    if (sortBy === 'distance') return a.distance - b.distance;
    if (sortBy === 'rating') return b.rating - a.rating;
    if (sortBy === 'availability') {
      const order = { Available: 0, Limited: 1, 'Out of Stock': 2 };
      return (order[a.stockInfo?.availability] || 2) - (order[b.stockInfo?.availability] || 2);
    }
    return 0;
  });

  const handleBookNow = (pharmacy) => {
    if (!isAuthenticated || !isCustomer) {
      toast.info('Please log in as a Customer to reserve medicines.');
      return;
    }
    if (!searched || !medicineName) {
      toast.info('Please search for a specific medicine first.');
      return;
    }
    setBookingQty(1);
    setBookingModal({ pharmacy, medicineName });
  };

  const handleSubmitBooking = async () => {
    if (!bookingModal || bookingQty < 1) return;
    setBookingSubmitting(true);
    try {
      // Get medicine ID from name (search it)
      const searchRes = await medicinesAPI.search(bookingModal.medicineName);
      const meds = searchRes.data.medicines || [];
      if (meds.length === 0) { toast.error('Could not find medicine. Please try again.'); setBookingSubmitting(false); return; }
      
      await bookingsAPI.create({
        pharmacyId: bookingModal.pharmacy._id,
        medicineId: meds[0]._id,
        quantity: bookingQty,
      });
      toast.success(`✅ Reservation request sent! ${bookingModal.pharmacy.name} will contact you shortly.`);
      setBookingModal(null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Reservation failed. Please try again.');
    } finally {
      setBookingSubmitting(false);
    }
  };

  return (
    <>
    <div className="bg-white min-h-screen pb-20">
      
      {/* Search Header Row */}
      <div className="bg-white border-b border-slate-200 pt-8 pb-8 px-6 z-10 relative">
        <div className="max-w-6xl mx-auto">
          
          <h1 className="text-2xl font-bold text-slate-800 mb-6 flex items-center justify-center md:justify-start gap-2">
            Locate Pharmacies
          </h1>

          <form onSubmit={handleManualSearch} className="flex flex-col md:flex-row items-center gap-3 w-full">
            
            {/* Medicine Input */}
            <div className="relative flex-grow w-full md:w-auto">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <Pill className="text-slate-400" size={20} />
              </div>
              <input
                ref={searchRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search paracetamol, aspirin..."
                className="w-full pl-11 pr-4 py-3.5 rounded border border-slate-300 bg-white text-base font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:border-patient-mid focus:ring-2 focus:ring-patient-light transition-all"
              />
            </div>

            {/* City Dropdown */}
            <div className="relative w-full md:w-48 shrink-0">
               <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <MapPin className="text-slate-400" size={18} />
               </div>
               <select 
                 value={selectedCity}
                 onChange={(e) => {
                     if (e.target.value === 'Auto') requestActualLocation();
                     else changeCity(e.target.value);
                 }}
                 className="w-full pl-10 pr-8 py-3.5 rounded border border-slate-300 bg-white text-base font-medium text-slate-800 focus:outline-none focus:border-patient-mid focus:ring-2 focus:ring-patient-light appearance-none cursor-pointer"
               >
                 {isLocationActual && <option value="Auto">Current Location</option>}
                 {cities.map(c => (
                     <option key={c.name} value={c.name}>{c.name}</option>
                 ))}
               </select>
               <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                <ChevronDown className="text-slate-400" size={16} />
               </div>
            </div>

            {/* Buttons */}
            <div className="flex gap-3 w-full md:w-auto shrink-0 mt-2 md:mt-0">
              <button 
                type="submit" 
                className="flex-1 md:flex-none px-8 py-3.5 bg-patient-mid hover:bg-patient-dark text-white font-bold rounded transition-colors flex items-center justify-center gap-2"
              >
                {loading ? <RefreshCw className="animate-spin" size={18} /> : 'Search'}
              </button>
              
              <button 
                type="button"
                onClick={requestActualLocation}
                title="Use My Location"
                className="px-4 py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded transition-colors flex items-center justify-center"
              >
                <Navigation2 size={20} />
              </button>
            </div>
            
          </form>

          {/* Quick Chips & Status */}
          <div className="mt-5 flex flex-col md:flex-row items-center justify-between gap-4">
             <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
               <span className="text-sm font-semibold text-slate-500 mr-1">Quick Select:</span>
               {cities.map(c => (
                   <button 
                      key={c.name}
                      onClick={() => changeCity(c.name)}
                      className={`px-3 py-1 text-sm font-semibold rounded-full border transition-colors ${
                          selectedCity === c.name 
                          ? 'bg-patient-light border-patient-light text-patient-dark' 
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                   >
                     {c.name}
                   </button>
               ))}
             </div>

             {!isLocationActual && locationStatusMsg && (
                 <div className="text-sm font-medium text-amber-700 bg-amber-50 px-3 py-1.5 rounded-lg border border-amber-200 flex items-center gap-2">
                    <AlertCircle size={14} /> {locationStatusMsg}
                 </div>
             )}
          </div>

        </div>
      </div>

      {/* Main Results Section */}
      <div className="max-w-6xl mx-auto px-6 py-8">
        
        {/* Results Toolbar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
           <h2 className="text-xl font-bold text-slate-800">
             {searched && medicineName ? (
               <>Pharmacies carrying <span className="text-patient-dark">"{medicineName}"</span></>
             ) : (
               'Pharmacies in this area'
             )}
             <span className="text-sm font-medium px-2 py-0.5 bg-slate-200 text-slate-600 rounded-full ml-3 align-middle">
               {pharmacies.length} results
             </span>
           </h2>

           <div className="flex flex-wrap items-center gap-4">
             <label className="flex items-center gap-2 cursor-pointer select-none group">
               <div className="relative">
                 <input 
                   type="checkbox" 
                   checked={showOutOfStock} 
                   onChange={(e) => setShowOutOfStock(e.target.checked)}
                   className="sr-only peer" 
                 />
                 <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-patient-mid"></div>
               </div>
               <span className="text-xs font-bold text-slate-500 group-hover:text-slate-700 transition-colors">Show out of stock</span>
             </label>

             <select 
               value={sortBy} 
               onChange={(e) => setSortBy(e.target.value)} 
               className="bg-white border border-slate-200 text-slate-700 text-xs font-medium py-2 pl-4 pr-10 rounded focus:outline-none focus:border-patient-mid appearance-none cursor-pointer"
               style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'16\' height=\'16\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%2364748B\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpolyline points=\'6 9 12 15 18 9\'%3E%3C/polyline%3E%3C/svg%3E")', backgroundPosition: 'right 12px center', backgroundRepeat: 'no-repeat' }}
             >
               <option value="auto">Sort by Smart Match</option>
               <option value="distance">Sort by Distance</option>
               {searched && <option value="availability">Sort by Stock Availability</option>}
               <option value="rating">Sort by Rating</option>
             </select>
           </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-[calc(100vh-280px)] min-h-[600px]">
          
           {/* Left Column: List */}
           <div className="lg:col-span-5 h-full overflow-y-auto pr-3 custom-scrollbar">
             {loading ? (
                <div className="mt-2"><LoadingSkeleton type="list" count={4} /></div>
             ) : sortedPharmacies.length === 0 ? (
               <div className="bg-white border border-slate-200 rounded p-10 text-center h-[300px] flex flex-col justify-center items-center">
                 <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                   <Search size={32} className="text-slate-400" />
                 </div>
                 <h3 className="text-lg font-bold text-slate-800 mb-2">No pharmacies found</h3>
                 <p className="text-slate-500 mb-4 max-w-xs text-sm leading-relaxed">
                   {searched 
                     ? `We couldn't find "${medicineName}" in stock in ${isLocationActual ? 'your area' : selectedCity}.` 
                     : `There are no participating pharmacies in ${selectedCity} yet.`}
                 </p>
                  <button 
                   onClick={() => { setQuery(''); loadGenericPharmacies(userLocation); }}
                   className="px-6 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm rounded transition-colors"
                  >
                    Reset map
                  </button>
               </div>
             ) : (
               <div className="flex flex-col gap-4">
                 {sortedPharmacies.map((pharmacy, index) => (
                   <div key={pharmacy._id} className="relative animate-fade-in opacity-0" style={{ animationDelay: `${index * 50}ms`, animationFillMode: 'forwards' }}>
                      <PharmacyCard 
                        pharmacy={pharmacy} 
                        isBestMatch={index === 0 && searched && sortedPharmacies.length > 1} 
                        onReserve={searched ? handleBookNow : undefined}
                      />
                   </div>
                 ))}
                 <div className="h-4"></div>
               </div>
             )}
           </div>

           {/* Right Column: Map */}
           <div className="lg:col-span-7 h-full bg-slate-200 rounded overflow-hidden border border-slate-200 relative z-0">
             <MapView userLocation={userLocation} pharmacies={sortedPharmacies} />
           </div>
        </div>
      </div>
    </div>

    {/* Booking Modal - Wide Horizontal Style */}
    {bookingModal && (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-md animate-fade-in">
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl overflow-hidden border border-slate-100 transform transition-all scale-100">
          
          {/* Compact Header */}
          <div className="bg-gradient-to-r from-patient-dark to-patient-mid p-6 text-white relative">
            <div className="absolute top-0 right-0 w-64 h-full bg-white/5 skew-x-[-20deg] translate-x-32"></div>
            <button 
              onClick={() => setBookingModal(null)} 
              className="absolute top-4 right-4 text-white/60 hover:text-white transition-colors z-10"
            >
              <X size={24} />
            </button>
            <div className="flex items-center gap-3 relative z-10">
              <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center backdrop-blur-sm">
                <ShoppingCart size={20} />
              </div>
              <div>
                <h2 className="text-lg font-bold tracking-tight uppercase">Reserve Medicine</h2>
                <p className="text-[10px] text-emerald-100 font-bold opacity-80 uppercase tracking-widest">Priority Healthcare Order</p>
              </div>
            </div>
          </div>

          <div className="flex flex-col md:flex-row">
            {/* Left Column: Medicine Info */}
            <div className="p-8 md:w-7/12 border-b md:border-b-0 md:border-r border-slate-100">
              <div className="space-y-6">
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Medicine Details</p>
                  <h3 className="text-2xl font-black text-slate-800 leading-tight mb-2">{bookingModal.medicineName}</h3>
                  <div className="inline-flex items-center gap-2 px-3 py-1 bg-patient-light text-patient-dark rounded-full text-xs font-bold border border-patient-light">
                     <Pill size={14} /> Clinical Item
                  </div>
                </div>

                <div className="space-y-3 pt-2">
                   <div className="flex items-center gap-3 text-slate-700">
                      <div className="w-8 h-8 bg-slate-50 rounded-lg flex items-center justify-center">
                        <MapPin size={16} className="text-slate-400" />
                      </div>
                      <div>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Pharmacy Location</p>
                        <p className="text-sm font-bold text-slate-700">{bookingModal.pharmacy.name}</p>
                      </div>
                   </div>
                   <p className="text-xs text-slate-500 font-medium pl-11 leading-relaxed">
                     {bookingModal.pharmacy.address}
                   </p>
                </div>

                <div className="pt-4">
                  <div className="flex items-center gap-3 text-emerald-600 bg-emerald-50/50 p-4 rounded-xl border border-emerald-100">
                    <ClipboardCheck size={20} className="shrink-0" />
                    <p className="text-[11px] leading-relaxed font-semibold">
                      Stock will be reserved immediately upon pharmacy approval. No payment required online.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Quantity & Actions */}
            <div className="p-8 md:w-5/12 bg-slate-50/30 flex flex-col justify-center">
              <div className="space-y-8">
                {/* Quantity Block */}
                <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                  <div className="flex items-center justify-between mb-4">
                     <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Select Quantity</label>
                     <span className="text-[10px] font-bold text-emerald-600">Stock: {bookingModal.pharmacy.stockInfo?.quantity || 10}</span>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <button 
                      onClick={() => setBookingQty(q => Math.max(1, q - 1))} 
                      className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-all active:scale-90"
                    >
                      <Minus size={18} />
                    </button>
                    <div className="flex flex-col items-center">
                      <span className="text-4xl font-black text-slate-800 tabular-nums leading-none">{bookingQty}</span>
                      <span className="text-[10px] font-black text-slate-400 uppercase mt-1">Units</span>
                    </div>
                    <button 
                      onClick={() => setBookingQty(q => q + 1)} 
                      className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-all active:scale-90"
                    >
                      <Plus size={18} />
                    </button>
                  </div>
                </div>

                {/* Confirm Button */}
                <div className="space-y-3">
                  <button
                    onClick={handleSubmitBooking}
                    disabled={bookingSubmitting}
                    className="w-full py-4 bg-patient-mid hover:bg-patient-dark text-white font-bold rounded-xl flex items-center justify-center gap-3 transition-all shadow-lg shadow-patient-light/40 hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-50"
                  >
                    {bookingSubmitting ? (
                      <Loader2 size={22} className="animate-spin" />
                    ) : (
                      <>
                        <ShoppingCart size={20} />
                        <span className="text-base uppercase tracking-wide">Confirm Request</span>
                      </>
                    )}
                  </button>
                  <button 
                    onClick={() => setBookingModal(null)} 
                    className="w-full py-3 text-slate-400 hover:text-slate-600 font-bold transition-all text-sm uppercase tracking-widest"
                  >
                    Cancel Order
                  </button>
                </div>
              </div>
            </div>
          </div>
          
          {/* Wide Security Footer */}
          <div className="bg-white py-3 text-center border-t border-slate-100">
             <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] flex items-center justify-center gap-2">
                <CheckCircle2 size={12} className="text-emerald-500" /> Medifo Protocol Secure
             </p>
          </div>
        </div>
      </div>
    )}
    </>
  );
};

export default PharmacyLocator;
