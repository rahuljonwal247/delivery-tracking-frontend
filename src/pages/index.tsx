import { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { api } from '../lib/api';

const Map = dynamic(() => import('../components/Map'), { ssr: false });

interface AddressData {
  lat: number;
  lng: number;
  address: string;
  components: any;
}

export default function AddressLookup() {
  const [location, setLocation] = useState<AddressData | null>(null);
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [permissionDenied, setPermissionDenied] = useState(false);

  useEffect(() => {
    if (navigator.geolocation) {
      setLoading(true);
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          try {
            const res = await api.reverseGeocode(pos.coords.latitude, pos.coords.longitude);
            setLocation(res);
          } catch (e) {
            console.error('Reverse geocoding failed');
          }
          setLoading(false);
        },
        () => {
          setPermissionDenied(true);
          setLoading(false);
        }
      );
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(async () => {
      if (query.length > 2 && showSuggestions) {
        try {
          const res = await api.searchSuggestions(query);
          setSuggestions(res);
        } catch (e) {
          setSuggestions([]);
        }
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [query, showSuggestions]);

  const handleSearch = async (searchQuery?: string) => {
    const q = searchQuery || query;
    if (!q) return;
    
    setLoading(true);
    setShowSuggestions(false);
    try {
      const res = await api.geocode(q);
      setLocation(res);
    } catch (e) {
      alert('Address not found!');
    }
    setLoading(false);
  };

  return (
    <div className="container">
      <h1 style={{ marginBottom: 8 }}>📍 Address Lookup</h1>
      <p style={{ color: '#666', marginBottom: 24 }}>Maharashtra, India</p>

      <div className="card">
        <div style={{ position: 'relative', marginBottom: 16 }}>
          <input
            className="input"
            placeholder="Try: Pune Railway Station, MG Road..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => setShowSuggestions(true)}
          />
          
          {showSuggestions && suggestions.length > 0 && (
            <div className="suggestions">
              {suggestions.map((s, i) => (
                <div
                  key={i}
                  className="suggestion-item"
                  onClick={() => {
                    setQuery(s.name);
                    handleSearch(s.name);
                  }}
                >
                  {s.name}
                </div>
              ))}
            </div>
          )}
        </div>

        {permissionDenied && (
          <div style={{ 
            background: '#fff3cd', 
            padding: 12, 
            borderRadius: 8, 
            marginBottom: 16,
            color: '#856404'
          }}>
            ⚠️ Location access denied. Please search manually.
          </div>
        )}

        <button className="btn" onClick={() => handleSearch()} disabled={loading}>
          {loading && <span className="spinner" />}
          {loading ? 'Searching...' : 'Search Address'}
        </button>
      </div>

      {location && (
        <div className="card">
          <h2 style={{ marginBottom: 16 }}>Address Details</h2>
          
          <div className="form-grid">
            <div>
              <label>Latitude</label>
              <input className="input" value={location.lat.toFixed(6)} readOnly />
            </div>
            <div>
              <label>Longitude</label>
              <input className="input" value={location.lng.toFixed(6)} readOnly />
            </div>
          </div>

          <div className="form-grid">
            <div>
              <label>City</label>
              <input className="input" value={location.components.city || 'N/A'} readOnly />
            </div>
            <div>
              <label>Area</label>
              <input className="input" value={location.components.suburb || 'N/A'} readOnly />
            </div>
          </div>

          <div style={{ marginBottom: 16 }}>
            <label>Full Address</label>
            <textarea 
              className="input" 
              value={location.address} 
              readOnly 
              rows={3}
              style={{ resize: 'none' }}
            />
          </div>

          <div className="map-container">
            <Map center={[location.lat, location.lng]} markers={[{pos: [location.lat, location.lng], popup: location.address}]} />
          </div>
        </div>
      )}

      <div style={{ textAlign: 'center', marginTop: 24 }}>
        <a href="/tracking" style={{ color: '#007bff', textDecoration: 'none' }}>
          Go to Live Tracking →
        </a>
      </div>
    </div>
  );
}