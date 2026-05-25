import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useSync } from '../context/SyncContext.jsx';
import QueueManager from '../queue-manager/queueManager.js';
import StorageAdapter from '../storage-layer/storageAdapter.js';
import { ArrowLeft, Edit2, AlertTriangle } from 'lucide-react';

const EditVisit = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isOnline, triggerSync } = useSync();

  const [customerName, setCustomerName] = useState('');
  const [purpose, setPurpose] = useState('');
  const [notes, setNotes] = useState('');
  const [visitStatus, setVisitStatus] = useState('pending');
  const [address, setAddress] = useState('');
  const [originalVisit, setOriginalVisit] = useState(null);
  
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    loadVisitDetails();
  }, [id]);

  const loadVisitDetails = async () => {
    setLoading(true);
    try {
      const visits = await StorageAdapter.getVisits();
      const visit = visits.find(v => v.id === id || v._id === id);
      
      if (visit) {
        setOriginalVisit(visit);
        setCustomerName(visit.customerName);
        setPurpose(visit.purpose);
        setNotes(visit.notes || '');
        setVisitStatus(visit.visitStatus);
        setAddress(visit.address || '');
      } else {
        console.error('Visit report not found locally');
      }
    } catch (err) {
      console.error('Error loading visit from cache:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!customerName || !purpose || !originalVisit) return;

    setIsSubmitting(true);
    
    // Set client updated timestamp for conflict evaluation on the backend
    const clientUpdatedAt = new Date().toISOString();
    
    const visitId = originalVisit._id || originalVisit.id;
    
    // Construct UPDATE_VISIT action payload with versioning
    const updatePayload = {
      visitId,
      customerName,
      purpose,
      notes,
      visitStatus,
      address,
      clientVersion: originalVisit.version || 1, // sends last synced version
      clientUpdatedAt
    };

    try {
      // 1. OPTIMISTIC UPDATE: Write update to local IndexedDB visits cache instantly
      const updatedCache = {
        ...originalVisit,
        customerName,
        purpose,
        notes,
        visitStatus,
        address,
        synced: false, // Mark unsynced locally
        updatedAt: clientUpdatedAt
      };
      await StorageAdapter.saveVisit(updatedCache);

      // 2. ENQUEUE ACTION: Add UPDATE_VISIT action to queue
      await QueueManager.addToQueue('UPDATE_VISIT', updatePayload);
      console.log('Enqueued update action.');

      // 3. AUTO SYNC: If online, trigger background processing
      if (isOnline) {
        triggerSync().catch(err => console.error('Failed auto sync trigger:', err));
      }

      // 4. Optimistic redirect
      navigate('/');
    } catch (err) {
      console.error('Failed to save visit update:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return <div style={{ textAlign: 'center', padding: '40px' }}>Loading visit report...</div>;
  }

  if (!originalVisit) {
    return (
      <div style={{ textAlign: 'center', padding: '40px' }}>
        <AlertTriangle size={32} style={{ color: 'hsl(var(--destructive))', marginBottom: '12px' }} />
        <h3>Report Not Found</h3>
        <button onClick={() => navigate('/')} className="btn btn-outline" style={{ marginTop: '16px' }}>Back Dashboard</button>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '680px', margin: '0 auto' }}>
      
      {/* Back Button */}
      <button onClick={() => navigate(-1)} className="btn btn-outline" style={{ marginBottom: '24px', padding: '8px 12px', fontSize: '13px' }}>
        <ArrowLeft size={16} />
        <span>Back to List</span>
      </button>

      <div className="card">
        <h2 style={{ fontSize: '22px', fontFamily: 'var(--font-display)', fontWeight: 700, marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Edit2 size={20} />
          <span>Edit Visit Report</span>
        </h2>

        {originalVisit.synced === false && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            padding: '12px',
            backgroundColor: 'hsl(var(--warning) / 0.1)',
            color: 'hsl(var(--warning))',
            borderRadius: 'var(--radius)',
            fontSize: '13px',
            fontWeight: 500,
            marginBottom: '20px'
          }}>
            <AlertTriangle size={16} />
            <span>Warning: You are editing an unsynced offline visit.</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Customer / Store Name *</label>
            <input
              type="text"
              className="form-control"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Purpose of Visit *</label>
            <input
              type="text"
              className="form-control"
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Full Address</label>
            <textarea
              className="form-control"
              rows={3}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              style={{ resize: 'vertical' }}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Visit Status</label>
            <select
              className="form-control"
              value={visitStatus}
              onChange={(e) => setVisitStatus(e.target.value)}
            >
              <option value="pending">Pending</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: '28px' }}>
            <label className="form-label">Report Notes / Assessment</label>
            <textarea
              className="form-control"
              rows={5}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              style={{ resize: 'vertical' }}
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="btn btn-primary"
            style={{ width: '100%', padding: '14px' }}
          >
            {isSubmitting ? 'Updating Report...' : 'Update Visit Report'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default EditVisit;
