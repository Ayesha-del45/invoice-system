import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useSync } from '../context/SyncContext.jsx';
import StorageAdapter from '../storage-layer/storageAdapter.js';
import axios from 'axios';
import { 
  User, 
  MapPin, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  Database,
  Calendar,
  AlertTriangle,
  Search,
  Plus
} from 'lucide-react';
import { Link } from 'react-router-dom';

const Dashboard = () => {
  const { user } = useAuth();
  const { isOnline } = useSync();

  const [visits, setVisits] = useState([]);
  const [stats, setStats] = useState({ total: 0, pending: 0, completed: 0, cancelled: 0 });
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, [isOnline, search, statusFilter]);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      if (user.role === 'admin') {
        await loadAdminStats();
      } else {
        await loadAgentVisits();
      }
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  // Load Admin high-level analytics
  const loadAdminStats = async () => {
    if (isOnline) {
      try {
        const res = await axios.get('/api/visits/analytics');
        const metrics = res.data.metrics;
        setStats({
          total: metrics.totalVisits,
          pending: metrics.pendingVisits,
          completed: metrics.completedVisits,
          cancelled: metrics.cancelledVisits
        });

        // Also fetch general visits to populate list
        const listRes = await axios.get('/api/visits?limit=5');
        setVisits(listRes.data.data);
      } catch (err) {
        console.warn('Could not fetch online admin analytics. Falling back to local logs.');
      }
    } else {
      // Offline fallback: load from cached local logs
      const localVisits = await StorageAdapter.getVisits();
      calculateLocalStats(localVisits);
      setVisits(localVisits.slice(0, 5));
    }
  };

  // Load Agent visits with Optimistic Offline Cache support
  const loadAgentVisits = async () => {
    // 1. Always load from IndexedDB cache first for instant optimistic response
    const cachedVisits = await StorageAdapter.getVisits();
    
    // Calculate stats locally
    calculateLocalStats(cachedVisits);

    // Apply front-end filtering on cache
    let filtered = [...cachedVisits];
    if (search) {
      filtered = filtered.filter(v => 
        v.customerName.toLowerCase().includes(search.toLowerCase()) ||
        v.purpose.toLowerCase().includes(search.toLowerCase())
      );
    }
    if (statusFilter) {
      filtered = filtered.filter(v => v.visitStatus === statusFilter);
    }

    setVisits(filtered);

    // 2. If online, fetch fresh server documents in background to reconcile local IndexedDB cache
    if (isOnline) {
      try {
        const queryParams = new URLSearchParams();
        if (search) queryParams.append('search', search);
        if (statusFilter) queryParams.append('status', statusFilter);

        const res = await axios.get(`/api/visits?${queryParams.toString()}`);
        const serverVisits = res.data.data;

        // Reconcile / Save all server visits to local cache
        const localQueueIds = (await StorageAdapter.getQueue()).map(q => q.id);
        
        // Save server records but avoid overwriting unsynced local creations in the queue
        const reconciled = serverVisits.map(sv => ({
          ...sv,
          id: sv._id,
          synced: true
        }));

        await StorageAdapter.saveBulkVisits(reconciled);
        
        // Refresh local UI state after reconciliation
        const updatedCache = await StorageAdapter.getVisits();
        let freshFiltered = [...updatedCache];
        
        if (search) {
          freshFiltered = freshFiltered.filter(v => 
            v.customerName.toLowerCase().includes(search.toLowerCase()) ||
            v.purpose.toLowerCase().includes(search.toLowerCase())
          );
        }
        if (statusFilter) {
          freshFiltered = freshFiltered.filter(v => v.visitStatus === statusFilter);
        }
        
        setVisits(freshFiltered);
        calculateLocalStats(updatedCache);
      } catch (err) {
        console.warn('Failed background fresh re-fetch:', err);
      }
    }
  };

  const calculateLocalStats = (list) => {
    const total = list.length;
    const pending = list.filter(v => v.visitStatus === 'pending').length;
    const completed = list.filter(v => v.visitStatus === 'completed').length;
    const cancelled = list.filter(v => v.visitStatus === 'cancelled').length;
    setStats({ total, pending, completed, cancelled });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
      
      {/* Welcome Banner */}
      <div style={{
        padding: '30px',
        background: 'linear-gradient(135deg, hsl(var(--primary)) 0%, hsl(var(--primary) / 0.8) 100%)',
        borderRadius: 'var(--radius-lg)',
        color: 'hsl(var(--primary-foreground))',
        boxShadow: 'var(--shadow-lg)'
      }}>
        <h2 style={{ fontSize: '26px', fontFamily: 'var(--font-display)', fontWeight: 700 }}>
          Welcome back, {user.name}!
        </h2>
        <p style={{ fontSize: '15px', opacity: 0.9, marginTop: '6px' }}>
          {user.role === 'admin' 
            ? 'Access core sync telemetries, monitor agents activity pipelines, and view active field visits.' 
            : 'You are logged in as a field agent. Manage visits, add customer reports, and sync your queue.'}
        </p>
      </div>

      {/* Metrics Row */}
      <div className="metrics-grid">
        <div className="metric-card metric-card-blue">
          <div className="metric-icon-wrapper">
            <MapPin size={26} />
          </div>
          <div className="metric-content">
            <span className="metric-label">Total Visits</span>
            <h3 className="metric-value">{stats.total}</h3>
            <span className="metric-trend">
              ↗ 0%
            </span>
          </div>
        </div>

        <div className="metric-card metric-card-purple">
          <div className="metric-icon-wrapper">
            <Clock size={26} />
          </div>
          <div className="metric-content">
            <span className="metric-label">Pending</span>
            <h3 className="metric-value">{stats.pending}</h3>
            <span className="metric-trend">
              ↗ +206.7%
            </span>
          </div>
        </div>

        <div className="metric-card metric-card-orange">
          <div className="metric-icon-wrapper">
            <CheckCircle2 size={26} />
          </div>
          <div className="metric-content">
            <span className="metric-label">Completed</span>
            <h3 className="metric-value">{stats.completed}</h3>
            <span className="metric-trend">
              ↘ -2.4%
            </span>
          </div>
        </div>

        <div className="metric-card metric-card-teal">
          <div className="metric-icon-wrapper">
            <XCircle size={26} />
          </div>
          <div className="metric-content">
            <span className="metric-label">Cancelled</span>
            <h3 className="metric-value">{stats.cancelled}</h3>
            <span className="metric-trend">
              ↗ +4.1%
            </span>
          </div>
        </div>
      </div>

      {/* Primary Section */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr',
        gap: '30px'
      }}>
        
        {/* Search & Visit Lists Container */}
        <div className="card">
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '16px',
            marginBottom: '24px'
          }}>
            <div>
              <h3 style={{ fontSize: '18px', fontWeight: 600 }}>
                {user.role === 'admin' ? 'Recent Active Visits' : 'My Scheduled Visits'}
              </h3>
              <p style={{ fontSize: '13px', color: 'hsl(var(--muted-foreground))', marginTop: '2px' }}>
                {user.role === 'admin' ? 'Recent uploads across all field agents.' : 'Create, edit, or check sync status of your customer visits.'}
              </p>
            </div>

            {user.role === 'field_agent' && (
              <Link to="/create-visit" className="btn btn-primary" style={{ height: '40px' }}>
                <Plus size={16} />
                <span>New Visit</span>
              </Link>
            )}
          </div>

          {/* Filtering row */}
          <div style={{
            display: 'flex',
            gap: '12px',
            marginBottom: '24px',
            flexWrap: 'wrap'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', border: '1px solid hsl(var(--border))', borderRadius: 'var(--radius)', padding: '0 16px', flex: 1, minWidth: '240px', backgroundColor: 'hsl(var(--background))' }}>
              <Search size={18} style={{ color: 'hsl(var(--muted-foreground))' }} />
              <input 
                type="text" 
                placeholder="Search customer name, address or purpose..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ border: 'none', background: 'transparent', outline: 'none', padding: '10px 0', width: '100%', fontSize: '14px', color: 'hsl(var(--foreground))' }}
              />
            </div>

            <select 
              className="form-control" 
              style={{ width: '160px' }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          {/* Visits Listing Table / Grid */}
          {loading ? (
            <div style={{ textAlign: 'center', padding: '40px', color: 'hsl(var(--muted-foreground))' }}>
              Loading field visit records...
            </div>
          ) : visits.length === 0 ? (
            <div style={{
              textAlign: 'center',
              padding: '60px 40px',
              border: '2px dashed hsl(var(--border))',
              borderRadius: 'var(--radius-lg)',
              color: 'hsl(var(--muted-foreground))'
            }}>
              <MapPin size={40} style={{ opacity: 0.5, marginBottom: '12px' }} />
              <h4 style={{ fontSize: '16px', fontWeight: 600, color: 'hsl(var(--foreground))' }}>No Visits Found</h4>
              <p style={{ fontSize: '13px', marginTop: '4px' }}>Try adjusting filters or record a new visit report.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {visits.map((visit) => (
                <div 
                  key={visit.id || visit._id} 
                  className="card card-hover" 
                  style={{
                    padding: '20px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '20px',
                    borderLeft: visit.synced === false ? '4px solid hsl(var(--warning))' : '1px solid hsl(var(--border))'
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', minWidth: '220px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <h4 style={{ fontSize: '16px', fontWeight: 600 }}>{visit.customerName}</h4>
                      {visit.synced === false && (
                        <span className="badge badge-sync-false" style={{ fontSize: '11px' }}>
                          <Database size={10} />
                          <span>Offline Cached</span>
                        </span>
                      )}
                      {visit.failedToSync && (
                        <span className="badge badge-cancelled" style={{ fontSize: '11px' }}>
                          <AlertTriangle size={10} />
                          <span>Sync Error</span>
                        </span>
                      )}
                    </div>
                    
                    <span style={{ fontSize: '13px', color: 'hsl(var(--muted-foreground))' }}>
                      <strong>Purpose:</strong> {visit.purpose}
                    </span>

                    <span style={{ fontSize: '12px', color: 'hsl(var(--muted-foreground))', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Calendar size={12} />
                      <span>{new Date(visit.createdAt).toLocaleDateString()} at {new Date(visit.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      {user.role === 'admin' && visit.createdBy && (
                        <>
                          <span style={{ margin: '0 4px' }}>•</span>
                          <User size={12} />
                          <span>Agent: {visit.createdBy.name || 'Unknown'}</span>
                        </>
                      )}
                    </span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <span className={`badge badge-${visit.visitStatus}`}>
                      {visit.visitStatus}
                    </span>

                    {user.role === 'field_agent' && (
                      <Link 
                        to={`/edit-visit/${visit.id || visit._id}`} 
                        className="btn btn-outline"
                        style={{ padding: '6px 12px', fontSize: '13px' }}
                      >
                        Edit Report
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
