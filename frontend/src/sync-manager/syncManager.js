import QueueManager from '../queue-manager/queueManager.js';
import StorageAdapter from '../storage-layer/storageAdapter.js';
import axios from 'axios';

class SyncManager {
  constructor() {
    this.isSyncing = false;
    this.listeners = new Set();
    this.setupNetworkListeners();
  }

  // Network State
  isOnline() {
    return navigator.onLine;
  }

  setupNetworkListeners() {
    window.addEventListener('online', () => {
      console.log('App is online. Triggering auto-sync...');
      this.triggerSync();
      this.notifyListeners(true);
    });

    window.addEventListener('offline', () => {
      console.log('App is offline. Using cached storage...');
      this.notifyListeners(false);
    });
  }

  // Subscribe to connectivity updates
  subscribe(callback) {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  notifyListeners(online) {
    this.listeners.forEach(cb => cb(online));
  }

  /**
   * Main Trigger Sync Engine.
   * Pulls queued items, pushes to bulk sync API, processes failures/successes/conflict resolutions.
   */
  async triggerSync() {
    if (this.isSyncing) {
      console.log('Sync already in progress. Skipping duplicate run.');
      return;
    }

    if (!this.isOnline()) {
      console.log('Auto-sync aborted: Device is offline.');
      return;
    }

    const queue = await QueueManager.getQueue();
    if (queue.length === 0) {
      console.log('Sync skipped: Local queue is empty.');
      return;
    }

    this.isSyncing = true;
    console.log(`Starting synchronization of ${queue.length} action(s)...`);

    try {
      const token = localStorage.getItem('accessToken');
      if (!token) {
        console.log('Sync aborted: User is not authenticated.');
        this.isSyncing = false;
        return;
      }

      // Format payload exactly as requested by backend Bulk Sync API:
      // POST /api/sync accepts [{ id, actionType, payload }]
      const syncPayload = queue.map(q => ({
        id: q.id,
        actionType: q.actionType,
        payload: q.payload
      }));

      // Call Bulk Sync Endpoint
      const response = await axios.post('/api/sync', syncPayload, {
        headers: {
          Authorization: `Bearer ${token}`,
          'x-device-id': localStorage.getItem('deviceId') || 'web-browser'
        }
      });

      const { results } = response.data;

      // 1. Process Successes
      if (results && results.success) {
        for (const successItem of results.success) {
          const { queueItemId, visitId, status, version } = successItem;
          
          // Remove from local IndexedDB queue
          await QueueManager.removeFromQueue(queueItemId);
          
          // Update cached local visit with server values (so it has the MongoDB ID now instead of clientTempId)
          const localVisits = await StorageAdapter.getVisits();
          const localVisitIndex = localVisits.findIndex(v => v.id === queueItemId || v._id === visitId);
          
          if (localVisitIndex !== -1) {
            const cachedVisit = localVisits[localVisitIndex];
            // Remove old clientTempId entry if needed
            await StorageAdapter.deleteVisit(cachedVisit.id);
            
            // Re-save with MongoDB ID and updated version info
            const updatedCache = {
              ...cachedVisit,
              id: visitId,
              _id: visitId,
              version: version,
              synced: true,
              visitStatus: cachedVisit.visitStatus || 'pending'
            };
            await StorageAdapter.saveVisit(updatedCache);
          }
        }
      }

      // 2. Process Failures
      if (results && results.failed) {
        for (const failedItem of results.failed) {
          const { queueItemId, error, retryable, serverState } = failedItem;
          
          if (retryable) {
            // Temporary issue - increment retry and leave in queue to retry next time
            await QueueManager.incrementRetryCount(queueItemId);
            console.warn(`Action ${queueItemId} is retryable. Incrementing retry count.`);
          } else {
            // Permanent failure or version conflict rejection
            await QueueManager.removeFromQueue(queueItemId);
            
            if (serverState) {
              // Server has updated state that wins the conflict.
              // Update local cache with server state to align local client document
              const updatedDoc = {
                ...serverState,
                id: serverState.visitId,
                synced: true
              };
              await StorageAdapter.saveVisit(updatedDoc);
              console.warn(`Conflict detected for ${queueItemId}. Applied server version state.`);
            } else {
              // Non-retryable error, drop from queue but mark visit cache as 'failed_sync'
              const localVisits = await StorageAdapter.getVisits();
              const cached = localVisits.find(v => v.id === queueItemId);
              if (cached) {
                cached.syncError = error;
                cached.failedToSync = true;
                await StorageAdapter.saveVisit(cached);
              }
            }
          }
        }
      }

      console.log('Synchronization complete.');
    } catch (error) {
      console.error('Network or server error during auto-sync:', error);
      
      // If error is 401 Unauthorized (expired token), we should handle refresh
      if (error.response && error.response.status === 401) {
        console.warn('Unauthorized sync attempt. Need token refresh.');
      }
    } finally {
      this.isSyncing = false;
    }
  }
}

export default new SyncManager();
