import { UserRole, CaptureMode } from './constants';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  enrollmentId?: string;
  enrollmentStatus?: 'pending' | 'training' | 'completed' | 'failed';
  biometricEnabled: boolean;
  phone?: string;
  parentName?: string;
  parentPhone?: string;
  biometricImages?: {
    frontImageUrl?: string;
    sideImageUrl?: string;
  };
  createdAt?: string;
  updatedAt?: string;
}

export interface BiometricCapture {
  mode: CaptureMode;
  imageUrl: string;
  timestamp: string | Date;
  storagePath?: string;
  embedding?: number[];
}

export interface EnrollmentData {
  userId: string;
  frontCapture: BiometricCapture;
  sideCapture: BiometricCapture;
  enrollmentId?: string;
  status: 'pending' | 'training' | 'completed' | 'failed';
}

export interface VerificationResult {
  success: boolean;
  similarity: number;
  timestamp: Date | string;
  userId: string;
  details?: string;
  message?: string;
  threshold?: number;
  attendance?: AttendanceRecord;
}

export interface AttendanceRecord {
  id: string;
  userId: string;
  timestamp: Date | string;
  verificationScore: number;
  status: 'present' | 'late' | 'absent';
  method: 'biometric' | 'manual' | 'otp';
}

export interface Schedule {
  id: string;
  title: string;
  startTime: string;
  endTime: string;
  day: string;
  room?: string;
  instructor?: string;
}
