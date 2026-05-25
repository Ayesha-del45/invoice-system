import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useSync } from '../context/SyncContext.jsx';
import { ListFilter, Search, Calendar, User, MapPin } from 'lucide-react';

const AdminVisits = () => {
  const { isOnline } = useSync();
  const [visits, setVisits] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [dateStart, setDateStart] = useState('');
  const [dateEnd, setDateEnd] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    loadAllVisits();
  }, [search, status, dateStart, dateEnd, page, isOnline]);

  const loadAllVisits = async () => {
    if (!isOnline) return;
    setLoading(true);
    try {
      const queryParams = new URLSearchParams();
      if (search) queryParams.append('search', search);
      if (status) queryParams.append('status', status);
      if (dateStart) queryParams.append('dateStart', dateStart);
      if (dateEnd) queryParams.append('dateEnd', dateEnd);
      queryParams.append('page', page);
      queryParams.append('limit', 15);

      const res = await axios.get(`/api/visits?${queryParams.toString()}`);
      setVisits(res.data.data || []);
      setTotal(res.data.total || 0);
    } catch (err) {
      console.error('Failed to load admin visits:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
      
      {/* Header */}
      <div>
        <h2 style={{ fontSize: '22px', fontFamily: 'var(--font-display)', fontWeight: 700 }}>
          Comprehensive Visit Database
        </h2>
        <p style={{ fontSize: '14px', color: 'hsl(var(--muted-foreground))', marginTop: '2px' }}>
          Overview of all recorded customer field visits. Drill down using filters below.
        </p>
      </div>

      {/* Filters Card */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <h3 style={{ fontSize: '16px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
          <ListFilter size={18} />
          <span>Search & Filter Criteria</span>
        </h3>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '16px'
        }}>
          {/* Search bar */}
          <div className="form-group" style={{ margin: 0 }}>
            <label className="form-label">Search Keywords</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', border: '1px solid hsl(var(--border))', borderRadius: 'var(--radius)', padding: '0 16px', backgroundColor: 'hsl(var(--background))' }}>
              <Search size={16} style={{ color: 'hsl(var(--muted-foreground))' }} />
              <input 
                type="text" 
                placeholder="e.g. Metro Retail"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ border: 'none', background: 'transparent', outline: 'none', padding: '10px 0', width: '100%', fontSize: '13px', color: 'hsl(var(--foreground))' }}
              />
            </div>
          </div>

          {/* Status select */}
          <div className="form-group" style={{ margin: 0 }}>
            <label className="form-label">Visit Status</label>
            <select className="form-control" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          {/* Date start */}
          <div className="form-group" style={{ margin: 0 }}>
            <label className="form-label">Start Date</label>
            <input type="date" className="form-control" value={dateStart} onChange={(e) => setDateStart(e.target.value)} />
          </div>

          {/* Date end */}
          <div className="form-group" style={{ margin: 0 }}>
            <label className="form-label">End Date</label>
            <input type="date" className="form-control" value={dateEnd} onChange={(e) => setDateEnd(e.target.value)} />
          </div>
        </div>
      </div>

      {/* Database list grid */}
      <div className="card" style={{ padding: '24px' }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px', color: 'hsl(var(--muted-foreground))' }}>
            Querying visits records...
          </div>
        ) : visits.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', color: 'hsl(var(--muted-foreground))' }}>
            No records matched your search parameters.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {visits.map((visit) => (
              <div 
                key={visit._id} 
                className="card card-hover" 
                style={{
                  padding: '20px',
                  display: 'grid',
                  gridTemplateColumns: '1fr auto',
                  gap: '20px',
                  alignItems: 'center'
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <h4 style={{ fontSize: '16px', fontWeight: 600 }}>{visit.customerName}</h4>
                    <span style={{ fontSize: '11px', color: 'hsl(var(--muted-foreground))', fontFamily: 'monospace' }}>v{visit.version || 1}</span>
                  </div>
                  
                  <span style={{ fontSize: '13px', color: 'hsl(var(--muted-foreground))' }}>
                    <strong>Purpose:</strong> {visit.purpose}
                  </span>

                  {visit.address && (
                    <span style={{ fontSize: '13px', color: 'hsl(var(--muted-foreground))' }}>
                      <strong>Address:</strong> {visit.address}
                    </span>
                  )}

                  {visit.notes && (
                    <span style={{ fontSize: '13px', color: 'hsl(var(--muted-foreground))', fontStyle: 'italic', marginTop: '4px', display: 'block' }}>
                      "{visit.notes}"
                    </span>
                  )}

                  <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', marginTop: '6px' }}>
                    <span style={{ fontSize: '12px', color: 'hsl(var(--muted-foreground))', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Calendar size={12} />
                      {new Date(visit.createdAt).toLocaleString()}
                    </span>

                    {visit.createdBy && (
                      <span style={{ fontSize: '12px', color: 'hsl(var(--muted-foreground))', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <User size={12} />
                        {visit.createdBy.name}
                      </span>
                    )}

                    {visit.latitude !== null && (
                      <span style={{ fontSize: '12px', color: 'hsl(var(--muted-foreground))', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <MapPin size={12} />
                        {visit.latitude.toFixed(5)}, {visit.longitude.toFixed(5)}
                      </span>
                    )}
                  </div>
                </div>

                <div>
                  <span className={`badge badge-${visit.visitStatus}`}>
                    {visit.visitStatus}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminVisits;
