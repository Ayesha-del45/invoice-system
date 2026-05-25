import mongoose from 'mongoose';

const visitSchema = new mongoose.Schema(
  {
    customerName: {
      type: String,
      required: [true, 'Please add customer name'],
      trim: true,
    },
    purpose: {
      type: String,
      required: [true, 'Please add visit purpose'],
    },
    notes: {
      type: String,
      default: '',
    },
    visitStatus: {
      type: String,
      enum: ['pending', 'completed', 'cancelled'],
      default: 'pending',
    },
    latitude: {
      type: Number,
      default: null,
    },
    longitude: {
      type: Number,
      default: null,
    },
    address: {
      type: String,
      default: '',
    },
    attachments: [
      {
        fileName: String,
        filePath: String,
        fileType: String,
        uploadedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    lastUpdatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    clientTempId: {
      type: String,
      default: null,
      index: true, // indexed for fast idempotency checks
    },
    version: {
      type: Number,
      default: 1, // Used for conflict resolution
    },
  },
  {
    timestamps: true, // Will provide createdAt and updatedAt (crucial for timestamps sync logic)
  }
);

// Pre-save middleware to increment version on document updates
visitSchema.pre('save', function (next) {
  if (this.isModified()) {
    this.version = (this.version || 0) + 1;
  }
  next();
});

const Visit = mongoose.model('Visit', visitSchema);
export default Visit;
