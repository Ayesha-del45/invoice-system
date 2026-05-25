import React, { useState, useEffect } from 'react';
import { useSync } from '../context/SyncContext.jsx';
import QueueManager from '../queue-manager/queueManager.js';
import { Database, RefreshCw, Trash2, Calendar, DatabaseZap, Clock } from 'lucide-react';

const Queue = () => {
  const { isOnline, pendingCount, isSyncing, triggerSync } = useSync();
  const [queue, setQueue] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadQueue();
  }, [pendingCount]);

  const loadQueue = async () => {
    setLoading(true);
    try {
      const list = await QueueManager.getQueue();
      setQueue(list);
    } catch (err) {
      console.error('Failed to load queue from IndexedDB:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleClearQueue = async () => {
    if (window.confirm('Are you sure you want to clear your local offline queue? Unsynced actions will be lost.')) {
      await QueueManager.clear();
      await loadQueue();
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
      
      {/* Top Header Controls */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h2 style={{ fontSize: '22px', fontFamily: 'var(--font-display)', fontWeight: 700 }}>
            Local Offline Action Queue
          </h2>
          <p style={{ fontSize: '14px', color: 'hsl(var(--muted-foreground))', marginTop: '2px' }}>
            Actions recorded offline are stored here and sync automatically when network returns.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '12px' }}>
          {queue.length > 0 && (
            <button onClick={handleClearQueue} className="btn btn-outline" style={{ color: 'hsl(var(--destructive))', borderColor: 'hsl(var(--destructive) / 0.2)' }}>
              <Trash2 size={16} />
              <span>Clear Queue</span>
            </button>
          )}

          <button 
            onClick={triggerSync} 
            disabled={isSyncing || !isOnline || queue.length === 0}
            className="btn btn-primary"
          >
            <RefreshCw size={16} className={isSyncing ? 'animate-pulse-soft' : ''} />
            <span>Force Sync Now</span>
          </button>
        </div>
      </div>

      {/* Network Alert Banner */}
      {!isOnline && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          padding: '16px 20px',
          backgroundColor: 'hsl(var(--warning) / 0.1)',
          color: 'hsl(var(--warning))',
          borderRadius: 'var(--radius-lg)',
          border: '1px solid hsl(var(--warning) / 0.2)',
          fontSize: '14px',
          fontWeight: 500
        }}>
          <Clock size={20} />
          <span>Device is currently OFFLINE. Queued actions are securely cached in your IndexedDB browser storage.</span>
        </div>
      )}

      {/* Queue Listing */}
      {loading ? (
        <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
          Loading offline queue items...
        </div>
      ) : queue.length === 0 ? (
        <div style={{
          textAlign: 'center',
          padding: '80px 40px',
          border: '2px dashed hsl(var(--border))',
          borderRadius: 'var(--radius-lg)',
          color: 'hsl(var(--muted-foreground))'
        }}>
          <DatabaseZap size={44} style={{ opacity: 0.5, marginBottom: '12px' }} />
          <h4 style={{ fontSize: '16px', fontWeight: 600, color: 'hsl(var(--foreground))' }}>All Caught Up!</h4>
          <p style={{ fontSize: '13px', marginTop: '4px' }}>There are no unsynced actions in your queue. All reports have synchronized successfully.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {queue.map((item, index) => (
            <div 
              key={item.id} 
              className="card" 
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '14px',
                borderLeft: '4px solid hsl(var(--primary))'
              }}
            >
              {/* Card Header */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid hsl(var(--border))', paddingBottom: '12px', flexWrap: 'wrap', gap: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span style={{ fontSize: '12px', fontWeight: 700, color: 'hsl(var(--muted-foreground))' }}>#{index + 1}</span>
                  <span className="badge badge-pending" style={{ textTransform: 'uppercase', fontSize: '11px', letterSpacing: '0.05em' }}>
                    {item.actionType.replace('_', ' ')}
                  </span>
                  <span style={{ fontSize: '12px', color: 'hsl(var(--muted-foreground))', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Calendar size={12} />
                    {new Date(item.createdAt).toLocaleString()}
                  </span>
                </div>
                
                <div style={{ fontSize: '13px', color: 'hsl(var(--muted-foreground))' }}>
                  <strong>Retries:</strong> <span style={{ fontWeight: 600, color: item.retryCount > 0 ? 'hsl(var(--destructive))' : 'inherit' }}>{item.retryCount}</span>
                </div>
              </div>

              {/* Card Body (Payload details) */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px', fontSize: '13px' }}>
                <div>
                  <span style={{ color: 'hsl(var(--muted-foreground))', display: 'block' }}>Customer Name</span>
                  <span style={{ fontWeight: 600, marginTop: '2px', display: 'block' }}>{item.payload.customerName}</span>
                </div>
                <div>
                  <span style={{ color: 'hsl(var(--muted-foreground))', display: 'block' }}>Purpose / Objective</span>
                  <span style={{ fontWeight: 600, marginTop: '2px', display: 'block' }}>{item.payload.purpose}</span>
                </div>
                {item.payload.visitStatus && (
                  <div>
                    <span style={{ color: 'hsl(var(--muted-foreground))', display: 'block' }}>Visit Status</span>
                    <span className={`badge badge-${item.payload.visitStatus}`} style={{ marginTop: '2px' }}>{item.payload.visitStatus}</span>
                  </div>
                )}
                <div>
                  <span style={{ color: 'hsl(var(--muted-foreground))', display: 'block' }}>Local ID / Sync Tag</span>
                  <span style={{ fontFamily: 'monospace', fontSize: '11px', marginTop: '2px', display: 'block', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {item.id}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Queue;
