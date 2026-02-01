// Centralized API configuration
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export const api = {
  baseUrl: API_URL,
  
  async geocode(address: string) {
    const res = await fetch(`${API_URL}/api/geocode?address=${encodeURIComponent(address)}`);
    if (!res.ok) throw new Error('Geocoding failed');
    return res.json();
  },
  
  async reverseGeocode(lat: number, lng: number) {
    const res = await fetch(`${API_URL}/api/geocode?lat=${lat}&lng=${lng}`);
    if (!res.ok) throw new Error('Reverse geocoding failed');
    return res.json();
  },
  
  async searchSuggestions(query: string) {
    const res = await fetch(`${API_URL}/api/suggestions?q=${encodeURIComponent(query)}`);
    if (!res.ok) throw new Error('Search failed');
    return res.json();
  }
};