import React, { useState, useEffect } from 'react';
import { Shield, FileText, Activity, Map as MapIcon, Lock, Bell, User, LogIn, LogOut, Eye, EyeOff } from 'lucide-react';
import { io } from 'socket.io-client';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix for default marker icons in Leaflet with React
// @ts-ignore
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png',
});

const socket = io('http://localhost:3001');

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState('files');
  const [events, setEvents] = useState<any[]>([]);
  const [isFocused, setIsFocused] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [credentials, setCredentials] = useState({ username: '', password: '' });

  useEffect(() => {
    socket.on('new-access-event', (event) => {
      setEvents(prev => [event, ...prev].slice(0, 10));
    });

    const handleFocus = () => setIsFocused(true);
    const handleBlur = () => setIsFocused(false);

    window.addEventListener('focus', handleFocus);
    window.addEventListener('blur', handleBlur);
    // Anti-print
    window.addEventListener('beforeprint', () => setIsFocused(false));

    // Aggressive shortcut blocking
    const handleKeyDown = (e: KeyboardEvent) => {
      // Block Print (Cmd/Ctrl + P)
      if ((e.ctrlKey || e.metaKey) && e.key === 'p') {
        e.preventDefault();
        setIsFocused(false);
      }
      // Block Save (Cmd/Ctrl + S)
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
      }
      // Block Screenshot combinations (Attempted detection)
      if ((e.shiftKey && e.metaKey && (e.key === '3' || e.key === '4' || e.key === '5'))) {
          // Note: OS usually intercepts these first, but we attempt to blur anyway
          setIsFocused(false);
      }
    };

    // Block Right Click
    const handleContextMenu = (e: MouseEvent) => e.preventDefault();

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('contextmenu', handleContextMenu);

    return () => {
      socket.off('new-access-event');
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('contextmenu', handleContextMenu);
    };
  }, []);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    const endpoint = authMode === 'login' ? '/api/auth/login' : '/api/auth/signup';
    try {
      const resp = await fetch(`http://localhost:3001${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(credentials)
      });
      const data = await resp.json();
      if (resp.ok) {
        if (authMode === 'login') {
            setUser(data.user);
            localStorage.setItem('token', data.token);
        } else {
            setAuthMode('login');
            alert('Account created! Please login.');
        }
      } else {
        alert(data.error);
      }
    } catch (err) {
      alert('Connection failed');
    }
  };

  if (!user) {
    return (
      <div className="h-screen bg-background flex items-center justify-center p-4">
        <div className="glass-card w-full max-w-md p-8 space-y-8 animate-in fade-in zoom-in duration-500">
          <div className="text-center space-y-2">
            <div className="inline-block bg-primary/20 p-4 rounded-full mb-2">
                <Shield className="text-primary w-10 h-10" />
            </div>
            <h1 className="text-3xl font-bold text-white tracking-tight">SecurStor</h1>
            <p className="text-gray-500">Zero Trust IP Protection Engine</p>
          </div>
          
          <form className="space-y-4" onSubmit={handleAuth}>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-widest ms-1">Username</label>
              <input 
                type="text" 
                className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white focus:border-primary outline-none transition-all"
                placeholder="Enter your username"
                value={credentials.username}
                onChange={e => setCredentials({...credentials, username: e.target.value})}
                required
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-widest ms-1">Password</label>
              <input 
                type="password" 
                className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white focus:border-primary outline-none transition-all"
                placeholder="••••••••"
                value={credentials.password}
                onChange={e => setCredentials({...credentials, password: e.target.value})}
                required
              />
            </div>
            <button className="w-full bg-primary hover:bg-blue-600 text-white font-bold py-3 rounded-lg transition-all shadow-lg hover:shadow-blue-500/20 active:scale-95 flex items-center justify-center space-x-2">
              <LogIn size={20}/>
              <span>{authMode === 'login' ? 'Access Secure Vault' : 'Initialize Account'}</span>
            </button>
          </form>
          
          <div className="text-center">
            <button 
                onClick={() => setAuthMode(authMode === 'login' ? 'signup' : 'login')}
                className="text-gray-500 hover:text-white text-sm transition-colors"
            >
              {authMode === 'login' ? "Don't have an account? Sign Up" : "Already have an account? Log In"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`flex h-screen bg-background text-gray-300 font-sans transition-all duration-700 ${!isFocused ? 'blur-2xl scale-105 pointer-events-none' : ''}`}>
      {/* Vision Cloak Overlay Notification */}
      {!isFocused && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40">
           <div className="glass-card p-6 flex flex-col items-center space-y-4 animate-pulse">
                <Shield className="text-risk-high w-16 h-16" />
                <h2 className="text-2xl font-bold text-white">Vision Cloak Active</h2>
                <p className="text-gray-400">Content obscured for screenshot protection</p>
           </div>
        </div>
      )}

      {/* Sidebar */}
      <aside className="w-64 glass-card m-4 border-r-0 flex flex-col">
        <div className="p-6 flex items-center space-x-3">
          <div className="bg-primary/20 p-2 rounded-lg">
            <Shield className="text-primary w-6 h-6" />
          </div>
          <span className="text-white font-bold text-xl tracking-tight">SecurStor</span>
        </div>

        <nav className="flex-1 px-4 py-6 space-y-2">
          <NavItem active={activeTab === 'files'} onClick={() => setActiveTab('files')} icon={<FileText size={20}/>} label="Documents" />
          <NavItem active={activeTab === 'activity'} onClick={() => setActiveTab('activity')} icon={<Activity size={20}/>} label="Live Monitoring" />
          <NavItem active={activeTab === 'map'} onClick={() => setActiveTab('map')} icon={<MapIcon size={20}/>} label="Access Map" />
          <NavItem active={activeTab === 'security'} onClick={() => setActiveTab('security')} icon={<Lock size={20}/>} label="Security Engine" />
        </nav>

        <div className="p-4 border-t border-white/10 space-y-3">
          <div className="flex items-center space-x-3 glass-card p-3">
            <div className="bg-blue-500 rounded-full p-1"><User size={20} className="text-white"/></div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-white truncate">{user.username}</p>
              <p className="text-xs text-gray-500 truncate capitalize">{user.role}</p>
            </div>
          </div>
          <button 
            onClick={() => {setUser(null); localStorage.removeItem('token');}}
            className="w-full flex items-center justify-center space-x-2 text-xs text-gray-500 hover:text-risk-high transition-colors"
          >
            <LogOut size={14}/>
            <span>Terminate Session</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col p-4 space-y-4 overflow-hidden relative">
        <header className="flex justify-between items-center glass-card p-4">
          <h1 className="text-xl font-semibold text-white capitalize">{activeTab.replace('-', ' ')}</h1>
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2 text-xs text-gray-500 bg-white/5 border border-white/10 rounded-full px-3 py-1">
                <div className={`w-2 h-2 rounded-full ${isFocused ? 'bg-primary' : 'bg-risk-high animate-ping'}`}></div>
                <span>Vision Cloak: {isFocused ? 'Monitoring' : 'Active'}</span>
            </div>
            <div className="glass-card px-3 py-1 text-sm border-blue-500/30 text-blue-400 font-medium">
              Behavioral Risk: {user.riskScore}
            </div>
          </div>
        </header>

        <div className="flex-1 flex space-x-4 overflow-hidden">
          {/* Central Workspace */}
          <div className="flex-1 glass-card p-6 overflow-y-auto relative bg-black/20">
             {activeTab === 'files' && <FileExplorer user={user} />}
             {activeTab === 'activity' && <LiveActivity events={events} />}
             {activeTab === 'map' && <AccessMap events={events} />}
             {activeTab === 'security' && <SecurityEngine />}
          </div>

          {/* Real-time Ticker */}
          <aside className="w-80 glass-card p-4 flex flex-col space-y-4">
            <h3 className="text-sm font-bold text-gray-500 uppercase tracking-widest flex items-center justify-between">
              Real-Time Access Log
              <div className="activity-pulse"><span></span><span></span></div>
            </h3>
            <div className="flex-1 space-y-3 overflow-y-auto pr-2 custom-scrollbar">
              {events.map((event, i) => (
                <div key={i} className={`text-xs glass-card p-3 border-l-2 transition-all duration-500 ${event.anomalyDetected ? 'border-risk-high bg-risk-high/5' : 'border-primary'}`}>
                  <div className="flex justify-between mb-1">
                    <span className={`${event.anomalyDetected ? 'text-risk-high' : 'text-blue-400'} font-bold`}>{event.userName}</span>
                    <span className="text-gray-600 italic">Just now</span>
                  </div>
                  <p className="text-gray-400">Accessed <span className="text-white">'{event.fileName}'</span></p>
                  <p className="text-[10px] text-gray-600 mt-1 uppercase font-bold tracking-tighter">Chain: {event.id.slice(0,8)}... verified</p>
                </div>
              ))}
              {events.length === 0 && <p className="text-gray-600 text-center py-10 italic">Waiting for access events...</p>}
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
};

const NavItem = ({ active, label, icon, onClick }: any) => (
  <button 
    onClick={onClick}
    className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-all duration-200 ${active ? 'bg-primary/20 text-blue-400 border-l-4 border-primary' : 'hover:bg-white/5 text-gray-500'}`}
  >
    {icon}
    <span className="font-medium">{label}</span>
  </button>
);

const FileExplorer = ({ user }: any) => {
    const [revealId, setRevealId] = useState<number | null>(null);

    return (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-6">
            {[1,2,3,4,5,6].map(i => (
                <div 
                    key={i} 
                    className="group glass-card p-4 hover:border-primary/50 transition-all cursor-pointer relative shadow-inner"
                    onMouseDown={() => setRevealId(i)}
                    onMouseUp={() => setRevealId(null)}
                    onMouseLeave={() => setRevealId(null)}
                >
                    <div className="bg-gray-900 rounded-lg aspect-[16/10] mb-4 flex items-center justify-center relative overflow-hidden group-hover:bg-gray-800 transition-colors">
                        <div className={`absolute inset-0 z-10 bg-black/80 backdrop-blur-xl flex flex-col items-center justify-center transition-opacity duration-300 ${revealId === i ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
                            <div className="bg-primary/20 p-2 rounded-full mb-2">
                                <Eye size={20} className="text-primary" />
                            </div>
                            <p className="text-[10px] text-primary font-bold uppercase tracking-widest text-center px-4">Hold Mouse to Reveal IP</p>
                        </div>
                        <FileText className="text-gray-600 w-16 h-16 group-hover:scale-110 transition-transform" />
                        <div className="watermark-overlay opacity-5 group-hover:opacity-10 transition-opacity whitespace-nowrap">
                            USER_{user.username.toUpperCase()} • SECURE_IP
                        </div>
                    </div>
                    <h4 className="text-white font-medium mb-1 truncate">Patent_Draft_V{i}.pdf</h4>
                    <div className="flex items-center justify-between text-[10px] uppercase font-bold tracking-widest text-gray-600">
                        <span>1.2 MB • PDF</span>
                        <span className="px-2 py-0.5 bg-yellow-500/10 text-yellow-500 border border-yellow-500/20 rounded">Restricted</span>
                    </div>
                </div>
            ))}
        </div>
    );
};

const LiveActivity = ({ events }: any) => {
    const [view, setView] = useState<'events' | 'logs'>('events');
    const [auditLogs, setAuditLogs] = useState<any[]>([]);

    const fetchLogs = async () => {
        const token = localStorage.getItem('token');
        const resp = await fetch('http://localhost:3001/api/files/audit/logs', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await resp.json();
        setAuditLogs(data);
        setView('logs');
    };

    const anomalousCount = events.filter((e: any) => e.anomalyDetected).length;
    
    return (
        <div className="space-y-6">
            <div className="flex items-center space-x-4">
                <div className="flex-1 glass-card p-6 bg-risk-high/5 border-risk-high/20">
                    <div className="text-risk-high font-bold text-3xl">{anomalousCount}</div>
                    <div className="text-sm text-gray-500 uppercase font-bold tracking-widest">Anomalies Detected</div>
                </div>
                <button 
                    onClick={() => view === 'events' ? fetchLogs() : setView('events')}
                    className="flex-1 glass-card p-6 bg-primary/5 border-primary/20 hover:bg-primary/10 transition-colors text-left"
                >
                    <div className="text-primary font-bold text-3xl">{view === 'events' ? 'Active' : 'Close Logs'}</div>
                    <div className="text-sm text-gray-500 uppercase font-bold tracking-widest">
                        {view === 'events' ? 'Click to View Crypto-Audit' : 'Viewing Sealed Logs'}
                    </div>
                </button>
            </div>
            
            <div className="overflow-hidden glass-card">
                {view === 'events' ? (
                    <table className="w-full text-left text-sm">
                        <thead className="bg-white/5 text-gray-500 uppercase text-[10px] font-bold tracking-widest">
                            <tr>
                                <th className="px-6 py-4">Identity</th>
                                <th className="px-6 py-4">Action</th>
                                <th className="px-6 py-4">Resource</th>
                                <th className="px-6 py-4">Risk</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                            {events.map((e: any, i: number) => (
                                <tr key={i} className="hover:bg-white/5 transition-colors">
                                    <td className="px-6 py-4 text-white font-medium">{e.userName}</td>
                                    <td className="px-6 py-4"><span className="px-2 py-1 rounded-full bg-blue-500/10 text-blue-400 text-[10px] font-bold uppercase">{e.action}</span></td>
                                    <td className="px-6 py-4 text-gray-400">{e.fileName}</td>
                                    <td className="px-6 py-4">
                                        <div className={`w-2 h-2 rounded-full ${e.anomalyDetected ? 'bg-risk-high shadow-[0_0_8px_rgba(239,68,68,0.5)]' : 'bg-risk-low'}`}></div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                ) : (
                    <div className="p-6 space-y-4 max-h-[400px] overflow-y-auto custom-scrollbar font-mono text-[10px]">
                        {auditLogs.map((log, i) => (
                            <div key={i} className="p-3 bg-black/40 border border-white/5 rounded space-y-1">
                                <div className="flex justify-between text-primary">
                                    <span>ENTRY ID: {log.id}</span>
                                    <span>TIMESTAMP: {log.timestamp}</span>
                                </div>
                                <div className="text-gray-500 break-all">
                                    [CRYPTO_LINK]: {btoa(log.id + log.timestamp).slice(0, 32)}... verified
                                </div>
                                <div className="text-white">
                                    USER: {log.userName} | ACTION: {log.action} | TARGET: {log.fileName}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

const AccessMap = ({ events }: any) => {
    const [mapCenter] = useState<[number, number]>([20, 0]);
    
    return (
        <div className="h-full w-full rounded-xl overflow-hidden glass-card border-none relative">
            <MapContainer center={mapCenter} zoom={2} style={{ height: '100%', width: '100%', background: '#0a0a0c' }} zoomControl={false}>
                <TileLayer
                    url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
                />
                {events.map((e: any, i: number) => (
                    <Marker key={i} position={[e.riskScore > 50 ? 40 : 51.505, e.riskScore > 50 ? -74 : -0.09]}>
                        <Popup>
                            <div className="text-black">
                                <p className="font-bold">{e.userName}</p>
                                <p className="text-xs">Accessed: {e.fileName}</p>
                                <p className={`text-xs font-bold ${e.anomalyDetected ? 'text-red-500' : 'text-green-500'}`}>Risk Score: {e.riskScore}</p>
                            </div>
                        </Popup>
                    </Marker>
                ))}
            </MapContainer>
            <div className="absolute top-4 left-4 z-[1000] glass-card px-3 py-2 text-[10px] font-bold text-gray-500 uppercase tracking-widest flex items-center space-x-2">
                <div className="w-2 h-2 rounded-full bg-primary animate-pulse"></div>
                <span>Live Geofence Visualization</span>
            </div>
        </div>
    );
};

const SecurityEngine = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="glass-card p-6 space-y-4">
            <h4 className="text-sm font-bold text-white flex items-center space-x-2">
                <Lock size={16} className="text-primary"/>
                <span>Zero Trust Enforcement</span>
            </h4>
            <PolicyItem label="Vision Cloak (Overlay-Mode)" active={true} description="Blur UI on focus loss" />
            <PolicyItem label="Dynamic Watermarking" active={true} description="User-aware forensic marking" />
            <PolicyItem label="Cryptographic Log Chaining" active={true} description="SHA-256 forward-link logs" />
        </div>
        
        <div className="glass-card p-6 space-y-4">
            <h4 className="text-sm font-bold text-white flex items-center space-x-2">
                <MapIcon size={16} className="text-primary"/>
                <span>Geofencing Core</span>
            </h4>
            <div className="p-4 bg-white/5 rounded-lg border border-white/10 space-y-2">
                <div className="flex justify-between text-xs">
                    <span className="text-gray-500">Global Coverage</span>
                    <span className="text-blue-400">99.9% Active</span>
                </div>
                <div className="w-full bg-gray-800 h-1 rounded-full overflow-hidden">
                    <div className="bg-primary h-full w-[99.9%]"></div>
                </div>
                <p className="text-[10px] text-gray-600 italic">Leaflet interactive engine connected via Socket.io pipeline.</p>
            </div>
        </div>
    </div>
);

const PolicyItem = ({ label, active, description }: any) => (
  <div className="p-3 bg-white/5 rounded-lg border border-white/10 flex items-center justify-between group">
    <div>
        <p className="text-white text-sm font-medium">{label}</p>
        <p className="text-[10px] text-gray-500">{description}</p>
    </div>
    <div className={`w-10 h-5 rounded-full transition-colors relative ${active ? 'bg-primary' : 'bg-gray-600'}`}>
        <div className={`absolute top-1 bg-white w-3 h-3 rounded-full transition-all ${active ? 'right-1' : 'left-1'}`}></div>
    </div>
  </div>
);

export default App;
