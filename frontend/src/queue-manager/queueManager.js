import StorageAdapter from '../storage-layer/storageAdapter.js';

class QueueManager {
  /**
   * Enqueues an action for syncing later.
   * Action format matches the required queue item schema:
   * {
   *   id: "temp-id",
   *   actionType: "CREATE_VISIT" | "UPDATE_VISIT",
   *   payload: {},
   *   retryCount: 0,
   *   synced: false,
   *   createdAt: "ISOString"
   * }
   */
  async addToQueue(actionType, payload) {
    const tempId = payload.clientTempId || payload.visitId || `temp-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    const queueItem = {
      id: tempId,
      actionType,
      payload: {
        ...payload,
        clientTempId: payload.clientTempId || tempId
      },
      retryCount: 0,
      synced: false,
      createdAt: new Date().toISOString()
    };

    await StorageAdapter.enqueue(queueItem);
    return queueItem;
  }

  // Gets all queued items ordered oldest to newest
  async getQueue() {
    return await StorageAdapter.getQueue();
  }

  // Dequeues / removes an item from queue after successful sync
  async removeFromQueue(id) {
    await StorageAdapter.dequeue(id);
  }

  // Increments retry count for a failed queued action
  async incrementRetryCount(id) {
    const queue = await this.getQueue();
    const item = queue.find(q => q.id === id);
    if (item) {
      item.retryCount += 1;
      await StorageAdapter.enqueue(item);
    }
  }

  // Clear all queue entries
  async clear() {
    await StorageAdapter.clearQueue();
  }
}

export default new QueueManager();
