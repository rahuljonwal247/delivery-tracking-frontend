import { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { io } from 'socket.io-client';

const Map = dynamic(() => import('../components/Map'), { ssr: false });

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export default function Tracking() {
  const [socket, setSocket] = useState<any>(null);
  const [agent, setAgent] = useState<any>(null);
  const [deliveryId, setDeliveryId] = useState<string>('');
  const [isSimulating, setIsSimulating] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    setDeliveryId(`DEL-${Math.random().toString(36).substr(2, 9).toUpperCase()}`);
  }, []);

  useEffect(() => {
    if (!deliveryId) return;

    console.log('Connecting to:', API_URL);
    
    const s = io(API_URL, {
      transports: ['websocket', 'polling'], // Fallback for compatibility
      withCredentials: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    s.on('connect', () => {
      console.log('Connected!');
      setConnected(true);
      addLog('Connected to tracking server');
      s.emit('subscribe_delivery', deliveryId);
    });

    s.on('connect_error', (err) => {
      console.error('Connection error:', err);
      addLog(`Connection error: ${err.message}`);
    });

    s.on('location_update', (data: any) => {
      setAgent(data);
      if (data.statusMessage) addLog(`💬 ${data.name}: ${data.statusMessage}`);
    });

    s.on('delivery_completed', (data: any) => {
      setAgent(data);
      addLog('✅ Delivery completed!');
      setIsSimulating(false);
    });

    s.on('disconnect', () => {
      setConnected(false);
      addLog('Disconnected from server');
    });

    setSocket(s);

    return () => { s.close(); };
  }, [deliveryId]);

  const addLog = (msg: string) => {
    setLogs(prev => [`${new Date().toLocaleTimeString()} - ${msg}`, ...prev].slice(0, 8));
  };

  const startSim = () => {
    if (!socket || !deliveryId || !connected) {
      alert('Not connected to server yet. Please wait...');
      return;
    }
    
    setIsSimulating(true);
    let lat = 18.5204;
    let lng = 73.8567;
    const agentName = 'Agent Rahul';

    socket.emit('agent_location', { deliveryId, lat, lng, agentName });
    addLog('Simulation started');

    const interval = setInterval(() => {
      lat += (Math.random() - 0.5) * 0.002;
      lng += (Math.random() - 0.5) * 0.002;
      socket.emit('agent_location', { deliveryId, lat, lng, agentName });

      if (Math.random() > 0.95) {
        socket.emit('delivery_completed', deliveryId);
        clearInterval(interval);
      }
    }, 3000);

    setTimeout(() => {
      clearInterval(interval);
      setIsSimulating(false);
    }, 30000);
  };

  if (!deliveryId) {
    return (
      <div className="container">
        <h1>🚚 Live Tracking</h1>
        <div className="card">Initializing...</div>
      </div>
    );
  }

  return (
    <div className="container">
      <h1>🚚 Live Tracking</h1>
      
      {!connected && (
        <div className="card" style={{ background: '#fff3cd', marginBottom: 16 }}>
          ⚠️ Connecting to server...
        </div>
      )}
      
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <div>
            <div style={{ fontSize: 12, color: '#666' }}>Delivery ID</div>
            <div style={{ fontWeight: 'bold' }}>{deliveryId}</div>
          </div>
          <div>
            <span style={{ 
              width: 10, 
              height: 10, 
              borderRadius: '50%', 
              background: connected ? '#22c55e' : '#ef4444',
              display: 'inline-block',
              marginRight: 8
            }} />
            {agent && (
              <span className={`status-badge status-${agent.status}`}>
                {agent.status}
              </span>
            )}
          </div>
        </div>

        {!isSimulating ? (
          <button className="btn" onClick={startSim} disabled={!connected}>
            {connected ? 'Start Simulation' : 'Connecting...'}
          </button>
        ) : (
          <button className="btn" disabled>
            <span className="spinner" /> Simulating...
          </button>
        )}

        {agent && (
          <>
            <div style={{ 
              background: '#f8f9fa', 
              padding: 16, 
              borderRadius: 8, 
              marginTop: 16,
              marginBottom: 16
            }}>
              <div><strong>Agent:</strong> {agent.name}</div>
              <div><strong>Coords:</strong> {agent.lat.toFixed(4)}, {agent.lng.toFixed(4)}</div>
              {agent.statusMessage && (
                <div style={{ marginTop: 8, fontStyle: 'italic', color: '#666' }}>
                  "{agent.statusMessage}"
                </div>
              )}
            </div>

            <div className="map-container">
              <Map 
                center={[agent.lat, agent.lng]} 
                markers={[{pos: [agent.lat, agent.lng], popup: agent.name, type: 'agent'}]} 
              />
            </div>
          </>
        )}
      </div>

      <div className="card">
        <h3>Activity Log</h3>
        <div style={{ 
          background: '#1a1a1a', 
          color: '#00ff00', 
          padding: 12, 
          borderRadius: 8,
          fontFamily: 'monospace',
          fontSize: 12,
          marginTop: 12
        }}>
          {logs.map((l, i) => <div key={i}>{l}</div>)}
        </div>
      </div>

      <div style={{ textAlign: 'center', marginTop: 24 }}>
        <a href="/" style={{ color: '#007bff', textDecoration: 'none' }}>
          ← Back to Lookup
        </a>
      </div>
    </div>
  );
}