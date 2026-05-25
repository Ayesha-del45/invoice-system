/**
 * Native IndexedDB wrapper for Offline-First Storage.
 * Manages two object stores:
 *  1. 'queue' - stores actions that need to sync [CREATE_VISIT, UPDATE_VISIT]
 *  2. 'visits' - caches visit documents for instant optimistic rendering in offline mode
 */

const DB_NAME = 'FieldVisitOfflineDB';
const DB_VERSION = 1;

class StorageAdapter {
  constructor() {
    this.db = null;
  }

  // Opens the connection to IndexedDB
  async init() {
    if (this.db) return this.db;

    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event) => {
        const db = event.target.result;
        
        // Store for offline action items (id is unique UUID/tempId)
        if (!db.objectStoreNames.contains('queue')) {
          db.createObjectStore('queue', { keyPath: 'id' });
        }
        
        // Store for cached visits (keyPath is either _id from server or clientTempId)
        if (!db.objectStoreNames.contains('visits')) {
          db.createObjectStore('visits', { keyPath: 'id' });
        }
      };

      request.onsuccess = (event) => {
        this.db = event.target.result;
        resolve(this.db);
      };

      request.onerror = (event) => {
        console.error('IndexedDB open error:', event.target.error);
        reject(event.target.error);
      };
    });
  }

  // Generic helper to get a transaction store
  async getStore(storeName, mode = 'readonly') {
    const db = await this.init();
    const transaction = db.transaction(storeName, mode);
    return transaction.objectStore(storeName);
  }

  // --- QUEUE STORE METHODS ---

  async getQueue() {
    const store = await this.getStore('queue', 'readonly');
    return new Promise((resolve, reject) => {
      const request = store.getAll();
      request.onsuccess = () => {
        // Sort by createdAt so actions process in correct order (FIFO)
        const sorted = request.result.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
        resolve(sorted);
      };
      request.onerror = () => reject(request.error);
    });
  }

  async enqueue(action) {
    const store = await this.getStore('queue', 'readwrite');
    return new Promise((resolve, reject) => {
      const request = store.put(action);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async dequeue(id) {
    const store = await this.getStore('queue', 'readwrite');
    return new Promise((resolve, reject) => {
      const request = store.delete(id);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async clearQueue() {
    const store = await this.getStore('queue', 'readwrite');
    return new Promise((resolve, reject) => {
      const request = store.clear();
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  // --- VISITS CACHE STORE METHODS ---

  async getVisits() {
    const store = await this.getStore('visits', 'readonly');
    return new Promise((resolve, reject) => {
      const request = store.getAll();
      request.onsuccess = () => {
        // Sort visits by date
        const sorted = request.result.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        resolve(sorted);
      };
      request.onerror = () => reject(request.error);
    });
  }

  async saveVisit(visit) {
    const store = await this.getStore('visits', 'readwrite');
    return new Promise((resolve, reject) => {
      const request = store.put(visit);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async saveBulkVisits(visits) {
    const db = await this.init();
    const transaction = db.transaction('visits', 'readwrite');
    const store = transaction.objectStore('visits');

    return new Promise((resolve, reject) => {
      visits.forEach(visit => {
        store.put(visit);
      });
      
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
  }

  async deleteVisit(id) {
    const store = await this.getStore('visits', 'readwrite');
    return new Promise((resolve, reject) => {
      const request = store.delete(id);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async clearVisits() {
    const store = await this.getStore('visits', 'readwrite');
    return new Promise((resolve, reject) => {
      const request = store.clear();
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }
}

export default new StorageAdapter();
