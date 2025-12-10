// Editable configuration constants for the biometric attendance system

export const ROLES = ['student', 'parent', 'faculty', 'admin'] as const;
export type UserRole = typeof ROLES[number];

export const SIMILARITY_THRESHOLD = 0.6; // Cosine similarity threshold for verification

export const DEFAULT_BREAKS = {
  morning: '10:30-10:45',
  lunch: '13:00-13:45',
};

export const ENABLE_MOCK_SOCKET = true; // Set to false when using real backend

export const CAPTURE_RESOLUTION = {
  width: 640,
  height: 480,
};

export const BIOMETRIC_CAPTURE_MODES = ['front', 'side'] as const;
export type CaptureMode = typeof BIOMETRIC_CAPTURE_MODES[number];

export const API_ENDPOINTS = {
  enroll: '/api/enroll',
  verify: '/api/verify',
  events: '/api/events',
  attendance: '/api/attendance',
};

export const MOCK_DELAY = 1500; // Simulated API delay in ms
