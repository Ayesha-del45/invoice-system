import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import StorageAdapter from '../storage-layer/storageAdapter.js';
import { AlertOctagon, RefreshCw, Trash2, ArrowLeftRight, Check } from 'lucide-react';

const FailedSync = () => {
  const [failedVisits, setFailedVisits] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    loadFailedVisits();
  }, []);

  const loadFailedVisits = async () => {
    setLoading(true);
    try {
      const visits = await StorageAdapter.getVisits();
      // Filter visits marked with failedToSync flag
      const list = visits.filter(v => v.failedToSync === true || v.syncError);
      setFailedVisits(list);
    } catch (err) {
      console.error('Failed to load local rejections:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDismiss = async (id) => {
    if (window.confirm('Dismiss this rejection? This will clear the sync error flag from your local report.')) {
      const visits = await StorageAdapter.getVisits();
      const visit = visits.find(v => v.id === id);
      if (visit) {
        delete visit.failedToSync;
        delete visit.syncError;
        visit.synced = true; // Force local override to clear error
        await StorageAdapter.saveVisit(visit);
        await loadFailedVisits();
      }
    }
  };

  const handleReconcile = (id) => {
    // Redirect to edit visit page so they can review original fields and submit an update
    navigate(`/edit-visit/${id}`);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
      
      {/* Header */}
      <div>
        <h2 style={{ fontSize: '22px', fontFamily: 'var(--font-display)', fontWeight: 700 }}>
          Conflict & Sync Rejections
        </h2>
        <p style={{ fontSize: '14px', color: 'hsl(var(--muted-foreground))', marginTop: '2px' }}>
          Visits that could not sync automatically (e.g. version conflicts, validation failures) are listed here.
        </p>
      </div>

      {/* Listing */}
      {loading ? (
        <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
          Loading synchronization rejections...
        </div>
      ) : failedVisits.length === 0 ? (
        <div style={{
          textAlign: 'center',
          padding: '80px 40px',
          border: '2px dashed hsl(var(--border))',
          borderRadius: 'var(--radius-lg)',
          color: 'hsl(var(--muted-foreground))'
        }}>
          <Check size={44} style={{ color: 'hsl(var(--success))', opacity: 0.7, marginBottom: '12px' }} />
          <h4 style={{ fontSize: '16px', fontWeight: 600, color: 'hsl(var(--foreground))' }}>No Rejections Found</h4>
          <p style={{ fontSize: '13px', marginTop: '4px' }}>All offline uploads have processed cleanly without structural conflicts.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {failedVisits.map((visit) => (
            <div 
              key={visit.id} 
              className="card" 
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '16px',
                borderLeft: '4px solid hsl(var(--destructive))'
              }}
            >
              {/* Error Header Alert */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '12px 16px',
                backgroundColor: 'hsl(var(--destructive) / 0.08)',
                color: 'hsl(var(--destructive))',
                borderRadius: 'var(--radius)',
                fontSize: '13px',
                fontWeight: 600
              }}>
                <AlertOctagon size={16} />
                <span>Sync Failure Reason: {visit.syncError || 'Unknown data conflict or version mismatch'}</span>
              </div>

              {/* Visit Details */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', fontSize: '13px' }}>
                <div>
                  <span style={{ color: 'hsl(var(--muted-foreground))', display: 'block' }}>Customer Name</span>
                  <span style={{ fontWeight: 600, marginTop: '2px', display: 'block' }}>{visit.customerName}</span>
                </div>
                <div>
                  <span style={{ color: 'hsl(var(--muted-foreground))', display: 'block' }}>Purpose / Assessment</span>
                  <span style={{ fontWeight: 600, marginTop: '2px', display: 'block' }}>{visit.purpose}</span>
                </div>
                <div>
                  <span style={{ color: 'hsl(var(--muted-foreground))', display: 'block' }}>Local Version Tag</span>
                  <span style={{ fontWeight: 600, marginTop: '2px', display: 'block' }}>v{visit.version || 1}</span>
                </div>
                <div>
                  <span style={{ color: 'hsl(var(--muted-foreground))', display: 'block' }}>Last Offline Edit</span>
                  <span style={{ fontWeight: 600, marginTop: '2px', display: 'block' }}>
                    {new Date(visit.updatedAt || visit.createdAt).toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'flex', gap: '12px', borderTop: '1px solid hsl(var(--border))', paddingTop: '16px', justifyContent: 'flex-end' }}>
                <button 
                  onClick={() => handleDismiss(visit.id)} 
                  className="btn btn-outline" 
                  style={{ fontSize: '13px', padding: '8px 14px' }}
                >
                  <Trash2 size={14} />
                  <span>Dismiss Error</span>
                </button>

                <button 
                  onClick={() => handleReconcile(visit.id)} 
                  className="btn btn-primary" 
                  style={{ fontSize: '13px', padding: '8px 14px' }}
                >
                  <ArrowLeftRight size={14} />
                  <span>Reconcile / Edit Report</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default FailedSync;
