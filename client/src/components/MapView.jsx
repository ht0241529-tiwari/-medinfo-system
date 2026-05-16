import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix default marker icons (Leaflet + bundlers)
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// Custom pharmacy icon (red - Practo style)
const greenIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41]
});

const goldIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-gold.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41]
});

const redIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41]
});

const greyIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-grey.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41]
});

const availabilityConfig = {
  'Available': { color: '#10B981', icon: greenIcon },
  'Limited': { color: '#F59E0B', icon: goldIcon },
  'Out of Stock': { color: '#EF4444', icon: redIcon },
};

const MapView = ({ userLocation, pharmacies }) => {
  const center = userLocation
    ? [userLocation.lat, userLocation.lon]
    : [12.9716, 77.5946]; // Default: Bengaluru

  return (
    <div className="w-full h-full min-h-[400px] z-0">
      <MapContainer
        center={center}
        zoom={13}
        style={{ height: '100%', width: '100%', minHeight: '400px' }}
        attributionControl={true}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {/* User location marker */}
        {userLocation && (
          <Marker position={[userLocation.lat, userLocation.lon]}>
            <Popup>
              <div className="font-bold text-slate-800">📍 Your Location</div>
            </Popup>
          </Marker>
        )}

        {/* Pharmacy markers */}
        {pharmacies?.map((pharmacy) => {
          let avail = pharmacy.stockInfo?.availability || 'Out of Stock';
          if (pharmacy.stockInfo?.quantity === 0) avail = 'Out of Stock';
          const cfg = availabilityConfig[avail] || availabilityConfig['Out of Stock'];
          
          // Override icon if pharmacy is closed
          const markerIcon = pharmacy.isOpen === false ? greyIcon : cfg.icon;

          return (
            <Marker
              key={pharmacy._id}
              position={[pharmacy.latitude, pharmacy.longitude]}
              icon={markerIcon}
            >
            <Popup>
              <div className="min-w-[180px] p-1">
                <p className="font-bold text-slate-800 mb-1 leading-tight">{pharmacy.name}</p>
                <p className="text-xs text-slate-500 mb-2 leading-snug">{pharmacy.address}</p>
                
                <div className="flex items-center gap-2 mb-2">
                  <span style={{
                    background: cfg.color,
                    color: '#fff', 
                    borderRadius: '4px', 
                    padding: '2px 8px', 
                    fontSize: '0.65rem', 
                    fontWeight: 800,
                  }}>
                    {avail}
                  </span>
                  {pharmacy.distance !== undefined && (
                    <span className="text-xs font-semibold text-slate-500">
                      {pharmacy.distance} km
                    </span>
                  )}
                </div>
                
                <a 
                  href={`tel:${pharmacy.phone}`} 
                  className="flex items-center gap-1 text-sm font-semibold text-blue-600 hover:text-blue-700 decoration-blue-200 hover:underline transition-all mt-1"
                >
                  📞 {pharmacy.phone}
                </a>
              </div>
            </Popup>
          </Marker>
        )})}
      </MapContainer>
    </div>
  );
};

export default MapView;
