import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSync } from '../context/SyncContext.jsx';
import QueueManager from '../queue-manager/queueManager.js';
import StorageAdapter from '../storage-layer/storageAdapter.js';
import { MapPin, Navigation, ArrowLeft } from 'lucide-react';
import axios from 'axios';

const CreateVisit = () => {
  const [customerName, setCustomerName] = useState('');
  const [purpose, setPurpose] = useState('');
  const [notes, setNotes] = useState('');
  const [visitStatus, setVisitStatus] = useState('pending');
  const [address, setAddress] = useState('');
  const [latitude, setLatitude] = useState(null);
  const [longitude, setLongitude] = useState(null);
  
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError, setGeoError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { isOnline, triggerSync } = useSync();
  const navigate = useNavigate();

  // Automatically fetch GPS coordinates on mount
  useEffect(() => {
    handleGetLocation();
  }, []);

  const handleGetLocation = () => {
    if (!navigator.geolocation) {
      setGeoError('Geolocation is not supported by your browser');
      return;
    }

    setGeoLoading(true);
    setGeoError('');

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLatitude(position.coords.latitude);
        setLongitude(position.coords.longitude);
        setGeoLoading(false);
      },
      (error) => {
        console.error('Error fetching location:', error);
        setGeoError('Could not fetch GPS coordinates automatically');
        setGeoLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!customerName || !purpose) return;

    setIsSubmitting(true);

    const clientTempId = `temp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const newVisitPayload = {
      clientTempId,
      customerName,
      purpose,
      notes,
      visitStatus,
      latitude,
      longitude,
      address,
      createdAt: new Date().toISOString(),
      synced: false
    };

    try {
      // 1. OPTIMISTIC UPDATE: Write straight to IndexedDB visits cache so it shows in UI immediately
      const cachedVisit = {
        ...newVisitPayload,
        id: clientTempId // keyPath for IndexedDB
      };
      await StorageAdapter.saveVisit(cachedVisit);
      console.log('Optimistically saved visit to cache:', clientTempId);

      // 2. ENQUEUE ACTION: Put CREATE_VISIT into offline queue
      await QueueManager.addToQueue('CREATE_VISIT', newVisitPayload);
      console.log('Enqueued create action.');

      // 3. AUTO SYNC: If online, trigger the sync engine in background
      if (isOnline) {
        // Run background trigger
        triggerSync().catch(err => console.error('Failed auto sync trigger:', err));
      }

      // 4. Redirect immediately (Optimistic response completed!)
      navigate('/');
    } catch (err) {
      console.error('Submit visit failed:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: '680px', margin: '0 auto' }}>
      
      {/* Back Button */}
      <button onClick={() => navigate(-1)} className="btn btn-outline" style={{ marginBottom: '24px', padding: '8px 12px', fontSize: '13px' }}>
        <ArrowLeft size={16} />
        <span>Back to List</span>
      </button>

      <div className="card">
        <h2 style={{ fontSize: '22px', fontFamily: 'var(--font-display)', fontWeight: 700, marginBottom: '20px' }}>
          Record New Field Visit
        </h2>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Customer / Store Name *</label>
            <input
              type="text"
              className="form-control"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="e.g. Metro Retail Store"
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
              placeholder="e.g. Restocking check, invoice dispute resolution..."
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
              placeholder="e.g. 123 Commercial Avenue, Suite 4B"
              style={{ resize: 'vertical' }}
            />
          </div>

          {/* GPS Coordinates Section */}
          <div className="form-group" style={{
            padding: '16px',
            backgroundColor: 'hsl(var(--secondary))',
            borderRadius: 'var(--radius)',
            border: '1px solid hsl(var(--border))',
            marginBottom: '20px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyBetween: 'space-between', justifyContent: 'space-between', marginBottom: '12px' }}>
              <span className="form-label" style={{ margin: 0, display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'hsl(var(--foreground))' }}>
                <MapPin size={16} />
                <span>GPS Location Coordinates</span>
              </span>
              <button
                type="button"
                onClick={handleGetLocation}
                disabled={geoLoading}
                className="btn btn-outline"
                style={{ padding: '4px 10px', fontSize: '11px', height: '28px', display: 'flex', gap: '4px' }}
              >
                <Navigation size={12} className={geoLoading ? 'animate-pulse-soft' : ''} />
                <span>Fetch GPS</span>
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <span style={{ fontSize: '11px', color: 'hsl(var(--muted-foreground))', display: 'block' }}>Latitude</span>
                <span style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginTop: '2px' }}>
                  {latitude !== null ? latitude.toFixed(6) : '--'}
                </span>
              </div>
              <div>
                <span style={{ fontSize: '11px', color: 'hsl(var(--muted-foreground))', display: 'block' }}>Longitude</span>
                <span style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginTop: '2px' }}>
                  {longitude !== null ? longitude.toFixed(6) : '--'}
                </span>
              </div>
            </div>

            {geoError && (
              <span style={{ color: 'hsl(var(--destructive))', fontSize: '11px', display: 'block', marginTop: '8px' }}>
                {geoError}
              </span>
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '24px' }}>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">Initial Status</label>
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
          </div>

          <div className="form-group" style={{ marginBottom: '28px' }}>
            <label className="form-label">Agent Assessment / Report Notes</label>
            <textarea
              className="form-control"
              rows={4}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Record direct feedback, issues, or details noted during the visit..."
              style={{ resize: 'vertical' }}
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="btn btn-primary"
            style={{ width: '100%', padding: '14px' }}
          >
            {isSubmitting ? 'Saving Report...' : 'Save Visit Report'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default CreateVisit;
