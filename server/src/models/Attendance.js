import mongoose from 'mongoose';

const { Schema } = mongoose;

const attendanceSchema = new Schema({
  user: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  timestamp: {
    type: Date,
    required: true,
    default: () => new Date(),
  },
  verificationScore: {
    type: Number,
    required: true,
  },
  status: {
    type: String,
    enum: ['present', 'late', 'absent'],
    default: 'present',
  },
  method: {
    type: String,
    enum: ['biometric', 'manual', 'otp'],
    default: 'biometric',
  },
}, {
  timestamps: true,
});

attendanceSchema.methods.toSafeObject = function toSafeObject() {
  const {
    _id,
    user,
    timestamp,
    verificationScore,
    status,
    method,
    createdAt,
    updatedAt,
  } = this;

  return {
    id: _id.toString(),
    user: user.toString(),
    timestamp,
    verificationScore,
    status,
    method,
    createdAt,
    updatedAt,
  };
};

export const Attendance = mongoose.model('Attendance', attendanceSchema);

