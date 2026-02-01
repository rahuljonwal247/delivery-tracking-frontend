export interface GeoLocation {
  lat: number;
  lng: number;
  address: string;
  components: {
    houseNumber?: string;
    road?: string;
    suburb?: string;
    city?: string;
    state?: string;
    postcode?: string;
    country?: string;
  };
}

export interface DeliveryAgent {
  id: string;
  name: string;
  lat: number;
  lng: number;
  status: 'idle' | 'delivering' | 'completed';
  statusMessage?: string;
}