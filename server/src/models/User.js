import mongoose from 'mongoose';

const { Schema } = mongoose;

const userSchema = new Schema({
  name: {
    type: String,
    required: true,
    trim: true,
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  },
  passwordHash: {
    type: String,
    required: true,
  },
  role: {
    type: String,
    enum: ['student', 'parent', 'faculty', 'admin'],
    default: 'student',
  },
  biometricEnabled: {
    type: Boolean,
    default: false,
  },
  enrollmentStatus: {
    type: String,
    enum: ['pending', 'training', 'completed', 'failed', null],
    default: null,
  },
  enrollmentId: {
    type: String,
  },
  phone: {
    type: String,
  },
  biometricImages: {
    frontImageUrl: { type: String },
    sideImageUrl: { type: String },
  },
}, {
  timestamps: true,
});

userSchema.methods.toSafeObject = function toSafeObject() {
  const {
    _id,
    name,
    email,
    role,
    biometricEnabled,
    enrollmentStatus,
    enrollmentId,
    phone,
    biometricImages,
    createdAt,
    updatedAt,
  } = this;

  return {
    id: _id.toString(),
    name,
    email,
    role,
    biometricEnabled,
    enrollmentStatus,
    enrollmentId,
    phone,
    biometricImages,
    createdAt,
    updatedAt,
  };
};

export const User = mongoose.model('User', userSchema);

