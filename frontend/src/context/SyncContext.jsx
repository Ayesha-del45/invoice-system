import React, { createContext, useState, useEffect, useContext } from 'react';
import SyncManager from '../sync-manager/syncManager.js';
import QueueManager from '../queue-manager/queueManager.js';

const SyncContext = createContext(null);

export const SyncProvider = ({ children }) => {
  const [isOnline, setIsOnline] = useState(SyncManager.isOnline());
  const [pendingCount, setPendingCount] = useState(0);
  const [isSyncing, setIsSyncing] = useState(false);

  // Helper to refresh current queue length from IndexedDB
  const refreshQueueCount = async () => {
    try {
      const queue = await QueueManager.getQueue();
      setPendingCount(queue.length);
    } catch (err) {
      console.error('Failed to get queue count:', err);
    }
  };

  useEffect(() => {
    // 1. Refresh count initially
    refreshQueueCount();

    // 2. Subscribe to network changes from SyncManager
    const unsubscribeNetwork = SyncManager.subscribe((online) => {
      setIsOnline(online);
      if (online) {
        // Automatically sync on reconnect
        handleSync();
      }
    });

    // 3. Set interval to poll queue count locally (e.g. every 2 seconds)
    const interval = setInterval(refreshQueueCount, 2000);

    return () => {
      unsubscribeNetwork();
      clearInterval(interval);
    };
  }, []);

  // Manual Trigger Sync
  const handleSync = async () => {
    if (isSyncing) return;
    setIsSyncing(true);
    try {
      await SyncManager.triggerSync();
      await refreshQueueCount();
    } catch (err) {
      console.error('Manual sync triggered error:', err);
    } finally {
      setIsSyncing(false);
    }
  };

  const value = {
    isOnline,
    pendingCount,
    isSyncing,
    triggerSync: handleSync,
    refreshQueueCount,
  };

  return <SyncContext.Provider value={value}>{children}</SyncContext.Provider>;
};

export const useSync = () => {
  const context = useContext(SyncContext);
  if (!context) {
    throw new Error('useSync must be used within a SyncProvider');
  }
  return context;
};
