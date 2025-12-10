import mongoose from 'mongoose';

const { Schema } = mongoose;

const captureSchema = new Schema({
  mode: {
    type: String,
    enum: ['front', 'side'],
    required: true,
  },
  imageUrl: {
    type: String,
    required: true,
  },
  storagePath: {
    type: String,
    required: true,
  },
  timestamp: {
    type: Date,
    required: true,
  },
  embedding: {
    type: [Number],
    default: [],
  },
}, { _id: false });

const enrollmentSchema = new Schema({
  user: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    unique: true,
    required: true,
  },
  enrollmentId: {
    type: String,
    unique: true,
    required: true,
  },
  status: {
    type: String,
    enum: ['pending', 'training', 'completed', 'failed'],
    default: 'pending',
  },
  frontCapture: captureSchema,
  sideCapture: captureSchema,
}, {
  timestamps: true,
});

export const Enrollment = mongoose.model('Enrollment', enrollmentSchema);

