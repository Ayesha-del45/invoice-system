import mongoose from 'mongoose';

const syncLogSchema = new mongoose.Schema(
  {
    syncStartTime: {
      type: Date,
      required: true,
    },
    syncEndTime: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      enum: ['success', 'partial_failure', 'failed'],
      required: true,
    },
    actionType: {
      type: String,
      required: true, // e.g., 'CREATE_VISIT', 'UPDATE_VISIT', 'BULK_SYNC'
    },
    syncedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    deviceInfo: {
      userAgent: { type: String, default: '' },
      osName: { type: String, default: '' },
      deviceId: { type: String, default: '' },
    },
    retryCount: {
      type: Number,
      default: 0,
    },
    failedReason: {
      type: String,
      default: '',
    },
    details: {
      type: mongoose.Schema.Types.Mixed, // Storing summary of success/failed item IDs
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

const SyncLog = mongoose.model('SyncLog', syncLogSchema);
export default SyncLog;
