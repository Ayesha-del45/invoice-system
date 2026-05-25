import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useSync } from '../context/SyncContext.jsx';
import { Activity, Clock, AlertOctagon, CheckCircle2, RefreshCw, Smartphone } from 'lucide-react';

const SyncMonitoring = () => {
  const { isOnline } = useSync();
  const [logs, setLogs] = useState([]);
  const [stats, setStats] = useState({ totalRuns: 0, failedRuns: 0, partialFailedRuns: 0, successRuns: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadSyncTelemetry();
  }, [isOnline]);

  const loadSyncTelemetry = async () => {
    if (!isOnline) {
      setError('Monitoring panel requires network connection');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const res = await axios.get('/api/sync/logs');
      setLogs(res.data.data || []);
      setStats(res.data.aggregates || { totalRuns: 0, failedRuns: 0, partialFailedRuns: 0, successRuns: 0 });
    } catch (err) {
      console.error('Failed to load sync telemetry:', err);
      setError('Could not fetch operational sync logs from server');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
      
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h2 style={{ fontSize: '22px', fontFamily: 'var(--font-display)', fontWeight: 700 }}>
            Sync Telemetry & Monitor Panel
          </h2>
          <p style={{ fontSize: '14px', color: 'hsl(var(--muted-foreground))', marginTop: '2px' }}>
            Audit log entries tracking bulk synchronizations, processing performance, and error analysis.
          </p>
        </div>

        <button onClick={loadSyncTelemetry} disabled={loading} className="btn btn-outline">
          <RefreshCw size={16} className={loading ? 'animate-pulse-soft' : ''} />
          <span>Refresh Logs</span>
        </button>
      </div>

      {error ? (
        <div className="card" style={{ textAlign: 'center', padding: '40px', color: 'hsl(var(--destructive))' }}>
          {error}
        </div>
      ) : loading ? (
        <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
          Loading operational sync telemetry logs...
        </div>
      ) : (
        <>
          {/* Stats Summaries */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '20px' }}>
            <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
              <div style={{ padding: '12px', borderRadius: 'var(--radius)', backgroundColor: 'hsl(var(--primary) / 0.1)', color: 'hsl(var(--primary))' }}>
                <Activity size={24} />
              </div>
              <div>
                <span style={{ fontSize: '13px', color: 'hsl(var(--muted-foreground))', fontWeight: 500 }}>Total Synchronizations</span>
                <h3 style={{ fontSize: '28px', fontWeight: 700, marginTop: '2px' }}>{stats.totalRuns}</h3>
              </div>
            </div>

            <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
              <div style={{ padding: '12px', borderRadius: 'var(--radius)', backgroundColor: 'hsl(var(--success) / 0.1)', color: 'hsl(var(--success))' }}>
                <CheckCircle2 size={24} />
              </div>
              <div>
                <span style={{ fontSize: '13px', color: 'hsl(var(--muted-foreground))', fontWeight: 500 }}>Successful Runs</span>
                <h3 style={{ fontSize: '28px', fontWeight: 700, marginTop: '2px' }}>{stats.successRuns}</h3>
              </div>
            </div>

            <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
              <div style={{ padding: '12px', borderRadius: 'var(--radius)', backgroundColor: 'hsl(var(--warning) / 0.1)', color: 'hsl(var(--warning))' }}>
                <Clock size={24} />
              </div>
              <div>
                <span style={{ fontSize: '13px', color: 'hsl(var(--muted-foreground))', fontWeight: 500 }}>Partial Failures</span>
                <h3 style={{ fontSize: '28px', fontWeight: 700, marginTop: '2px' }}>{stats.partialFailedRuns}</h3>
              </div>
            </div>

            <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
              <div style={{ padding: '12px', borderRadius: 'var(--radius)', backgroundColor: 'hsl(var(--destructive) / 0.1)', color: 'hsl(var(--destructive))' }}>
                <AlertOctagon size={24} />
              </div>
              <div>
                <span style={{ fontSize: '13px', color: 'hsl(var(--muted-foreground))', fontWeight: 500 }}>Failed Attempts</span>
                <h3 style={{ fontSize: '28px', fontWeight: 700, marginTop: '2px' }}>{stats.failedRuns}</h3>
              </div>
            </div>
          </div>

          {/* Logs Timeline Table */}
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{ padding: '24px', borderBottom: '1px solid hsl(var(--border))' }}>
              <h3 style={{ fontSize: '18px', fontWeight: 600 }}>Sync Activity Trail</h3>
              <p style={{ fontSize: '13px', color: 'hsl(var(--muted-foreground))', marginTop: '2px' }}>
                Chronological list of all connectivity reconciliations.
              </p>
            </div>

            {logs.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px', color: 'hsl(var(--muted-foreground))' }}>
                No telemetry logs registered on server yet.
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '14px' }}>
                  <thead>
                    <tr style={{ backgroundColor: 'hsl(var(--secondary))', borderBottom: '1px solid hsl(var(--border))' }}>
                      <th style={{ padding: '16px 24px', fontWeight: 600 }}>Sync Time</th>
                      <th style={{ padding: '16px 24px', fontWeight: 600 }}>Agent</th>
                      <th style={{ padding: '16px 24px', fontWeight: 600 }}>Device Info</th>
                      <th style={{ padding: '16px 24px', fontWeight: 600 }}>Performance</th>
                      <th style={{ padding: '16px 24px', fontWeight: 600 }}>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {logs.map((log) => {
                      const duration = new Date(log.syncEndTime).getTime() - new Date(log.syncStartTime).getTime();
                      return (
                        <tr key={log._id} style={{ borderBottom: '1px solid hsl(var(--border))', transition: 'background-color 0.15s' }}>
                          <td style={{ padding: '16px 24px' }}>
                            <span style={{ fontWeight: 500, display: 'block' }}>
                              {new Date(log.syncStartTime).toLocaleDateString()}
                            </span>
                            <span style={{ fontSize: '12px', color: 'hsl(var(--muted-foreground))' }}>
                              {new Date(log.syncStartTime).toLocaleTimeString()}
                            </span>
                          </td>
                          
                          <td style={{ padding: '16px 24px', fontWeight: 500 }}>
                            {log.syncedBy ? log.syncedBy.name : 'System / Auto'}
                          </td>

                          <td style={{ padding: '16px 24px' }}>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '13px' }}>
                              <Smartphone size={14} style={{ color: 'hsl(var(--muted-foreground))' }} />
                              {log.deviceInfo?.osName || 'Web Browser'}
                            </span>
                          </td>

                          <td style={{ padding: '16px 24px' }}>
                            <span style={{ fontWeight: 500 }}>{duration}ms</span>
                            <span style={{ fontSize: '12px', color: 'hsl(var(--muted-foreground))', display: 'block' }}>
                              Success: {log.details?.successCount || 0} • Failed: {log.details?.failedCount || 0}
                            </span>
                          </td>

                          <td style={{ padding: '16px 24px' }}>
                            <span className={`badge badge-${log.status === 'partial_failure' ? 'pending' : log.status === 'success' ? 'completed' : 'cancelled'}`}>
                              {log.status.replace('_', ' ')}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default SyncMonitoring;
