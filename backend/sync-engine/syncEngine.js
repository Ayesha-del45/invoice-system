import Visit from '../models/Visit.js';
import VisitRepository from '../repositories/VisitRepository.js';
import SyncLogRepository from '../repositories/SyncLogRepository.js';

class SyncEngine {
  /**
   * Processes a bulk array of queued actions from an agent.
   * Ensures idempotency, handles conflicts, tracks partial successes, and saves sync logs.
   */
  async processSyncQueue(actions, userId, deviceInfo = {}) {
    const syncStartTime = new Date();
    
    const results = {
      success: [],     // Successful action IDs
      failed: [],      // Failed actions with errors
      retryable: [],   // Actions that failed due to temporary issues (e.g., DB locks)
    };

    let processedCount = 0;
    let failedCount = 0;

    for (const action of actions) {
      const { id: queueItemId, actionType, payload } = action;

      if (!queueItemId || !actionType || !payload) {
        results.failed.push({
          queueItemId,
          error: 'Malformed queue action structure',
          retryable: false
        });
        failedCount++;
        continue;
      }

      try {
        switch (actionType) {
          case 'CREATE_VISIT':
            await this.handleCreateVisit(payload, userId, queueItemId, results);
            break;

          case 'UPDATE_VISIT':
            await this.handleUpdateVisit(payload, userId, queueItemId, results);
            break;

          default:
            results.failed.push({
              queueItemId,
              error: `Unsupported action type: ${actionType}`,
              retryable: false
            });
            failedCount++;
        }
      } catch (error) {
        console.error(`Sync Engine error processing action ${queueItemId}:`, error);
        
        // Determine if error is database temporary/retryable or permanent logic error
        const isNetworkOrLock = error.name === 'MongoNetworkError' || error.name === 'VersionError';
        results.failed.push({
          queueItemId,
          error: error.message || 'Unknown processing error',
          retryable: isNetworkOrLock
        });
        
        if (isNetworkOrLock) {
          results.retryable.push(queueItemId);
        } else {
          failedCount++;
        }
      }
    }

    const syncEndTime = new Date();
    
    // Determine overall sync status
    let status = 'success';
    if (failedCount > 0 && results.success.length > 0) {
      status = 'partial_failure';
    } else if (failedCount > 0 && results.success.length === 0) {
      status = 'failed';
    }

    // Async record of telemetry sync log in database (won't block response)
    try {
      await SyncLogRepository.create({
        syncStartTime,
        syncEndTime,
        status,
        actionType: 'BULK_SYNC',
        syncedBy: userId,
        deviceInfo,
        retryCount: 0, // client handles retries, or tracks total retries
        failedReason: failedCount > 0 ? `Failed ${failedCount} of ${actions.length} items` : '',
        details: {
          successCount: results.success.length,
          failedCount: results.failed.length,
          retryableCount: results.retryable.length,
          failedItems: results.failed.map(f => ({ id: f.queueItemId, err: f.error }))
        }
      });
    } catch (logError) {
      console.error('Failed to save sync log:', logError);
    }

    return {
      status,
      results
    };
  }

  /**
   * Processes CREATE_VISIT action with Idempotency Protection.
   */
  async handleCreateVisit(payload, userId, queueItemId, results) {
    const { clientTempId } = payload;

    if (!clientTempId) {
      results.failed.push({
        queueItemId,
        error: 'Missing clientTempId in CREATE_VISIT payload',
        retryable: false
      });
      return;
    }

    // 1. Idempotency Check: see if this visit has already been created (e.g. from an earlier interrupted sync)
    const existingVisit = await Visit.findOne({ clientTempId });
    if (existingVisit) {
      results.success.push({
        queueItemId,
        visitId: existingVisit._id,
        status: 'idempotent_skip', // Synced already, safely skipped duplicate
        version: existingVisit.version
      });
      return;
    }

    // 2. Perform safe creation
    const visitData = {
      ...payload,
      createdBy: userId,
      lastUpdatedBy: userId,
      version: 1 // Baseline server version
    };

    const newVisit = await VisitRepository.create(visitData);
    results.success.push({
      queueItemId,
      visitId: newVisit._id,
      status: 'created',
      version: newVisit.version
    });
  }

  /**
   * Processes UPDATE_VISIT action with Concurrency Conflict Handling.
   */
  async handleUpdateVisit(payload, userId, queueItemId, results) {
    const { visitId, clientVersion, clientUpdatedAt, ...updateFields } = payload;

    if (!visitId) {
      results.failed.push({
        queueItemId,
        error: 'Missing visitId in UPDATE_VISIT payload',
        retryable: false
      });
      return;
    }

    // 1. Fetch current server document
    const serverVisit = await Visit.findById(visitId);
    if (!serverVisit) {
      results.failed.push({
        queueItemId,
        error: 'Visit document not found on server',
        retryable: false
      });
      return;
    }

    // 2. Concurrency Conflict Check (using version comparison)
    const serverVersion = serverVisit.version;
    const hasVersionMismatch = clientVersion !== undefined && serverVersion > clientVersion;

    if (hasVersionMismatch) {
      // Conflict detected!
      // Implement Latest Update Strategy (Timestamp comparison)
      const serverTime = new Date(serverVisit.updatedAt).getTime();
      const clientTime = clientUpdatedAt ? new Date(clientUpdatedAt).getTime() : 0;

      if (clientTime > serverTime) {
        // Client modification is newer. Apply latest update.
        const updatedVisit = await VisitRepository.update(visitId, {
          ...updateFields,
          lastUpdatedBy: userId,
          // Increment the server version to manifest the change
          version: serverVersion + 1
        });

        results.success.push({
          queueItemId,
          visitId: updatedVisit._id,
          status: 'conflict_resolved_latest_wins',
          version: updatedVisit.version
        });
      } else {
        // Server version is newer and client changes are outdated.
        // Reject client update and supply current server version/state for local rollback/merge
        results.failed.push({
          queueItemId,
          error: 'Sync conflict: Server has a newer modification',
          retryable: false,
          serverState: {
            visitId: serverVisit._id,
            customerName: serverVisit.customerName,
            purpose: serverVisit.purpose,
            notes: serverVisit.notes,
            visitStatus: serverVisit.visitStatus,
            version: serverVisit.version,
            updatedAt: serverVisit.updatedAt
          }
        });
      }
    } else {
      // No conflict. Apply update normally.
      const updatedVisit = await VisitRepository.update(visitId, {
        ...updateFields,
        lastUpdatedBy: userId,
        version: serverVersion + 1
      });

      results.success.push({
        queueItemId,
        visitId: updatedVisit._id,
        status: 'updated',
        version: updatedVisit.version
      });
    }
  }
}

export default new SyncEngine();
