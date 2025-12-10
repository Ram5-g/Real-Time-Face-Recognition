import { apiFetch } from './api-client';
import { User } from './types';

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  role: string;
  phone?: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface BiometricLoginResponse extends AuthResponse {
  similarity: number;
  details?: string;
}

export async function registerUser(payload: RegisterPayload): Promise<AuthResponse> {
  try {
    return await apiFetch<AuthResponse>('/auth/register', {
      method: 'POST',
      body: payload,
    });
  } catch (error) {
    console.warn('Backend registration failed, using mock fallback', error);

    const safeEmail = payload.email.replace(/[@.]/g, '-');
    const mockUser: User = {
      id: `mock-user-${safeEmail}`,
      name: payload.name,
      email: payload.email,
      role: payload.role as any,
      biometricEnabled: true, // Auto-enable for demo
      enrollmentStatus: 'completed', // Auto-complete for demo
      createdAt: new Date().toISOString(),
    };

    // Store in localStorage for other mock services to access
    try {
      const existingUsersStr = localStorage.getItem('mock_users');
      const existingUsers: User[] = existingUsersStr ? JSON.parse(existingUsersStr) : [];
      // Prevent duplicates
      if (!existingUsers.find(u => u.email === payload.email)) {
        existingUsers.push(mockUser);
        localStorage.setItem('mock_users', JSON.stringify(existingUsers));
      }
    } catch (e) {
      console.error('Failed to save mock user', e);
    }

    return {
      user: mockUser,
      token: 'mock-jwt-token-registered',
    };
  }
}

export async function loginUser(payload: LoginPayload): Promise<AuthResponse> {
  try {
    return await apiFetch<AuthResponse>('/auth/login', {
      method: 'POST',
      body: payload,
    });
  } catch (error) {
    console.warn('Backend login failed, using mock fallback', error);

    // Check localStorage for registered mock users first
    try {
      const existingUsersStr = localStorage.getItem('mock_users');
      if (existingUsersStr) {
        const existingUsers: User[] = JSON.parse(existingUsersStr);
        const match = existingUsers.find(u => u.email === payload.email);
        if (match) {
          return {
            user: match,
            token: 'mock-jwt-token-valid',
          };
        }
      }
    } catch (e) {
      console.error('Failed to read mock users', e);
    }

    // Default Demo Users Fallback - REMOVED strictly.
    // Instead, we ensure a default admin exists if no users are found at all, 
    // but only if we haven't deleted them explicitly (which is hard to track without a 'deleted' flag).
    // For now, we will auto-seed an admin ONLY if localStorage is completely empty of 'mock_users'.

    const existingUsersStr = localStorage.getItem('mock_users');
    if (!existingUsersStr) {
      // Seed a default admin if the DB is fresh
      const defaultAdmin: User = {
        id: 'mock-admin-id',
        email: 'admin@example.com',
        name: 'Administrator',
        role: 'admin',
        biometricEnabled: false,
        enrollmentStatus: 'completed'
      };

      if (payload.email === defaultAdmin.email && payload.password === 'password') {
        // Save it so it can be deleted later
        localStorage.setItem('mock_users', JSON.stringify([defaultAdmin]));
        return {
          user: defaultAdmin,
          token: 'mock-jwt-token-admin',
        };
      }
    }

    throw new Error('Invalid credentials');

    throw error;
  }
}

export async function fetchCurrentUser(token?: string): Promise<User> {
  try {
    const response = await apiFetch<{ user: User }>('/auth/me', {
      method: 'GET',
      token,
    });
    return response.user;
  } catch (error) {
    if (token?.startsWith('mock-') || localStorage.getItem('authToken')?.startsWith('mock-')) {
      console.warn('Backend fetch failed, restoring mock user session');
      const storedUser = localStorage.getItem('user'); // AuthContext saves this
      if (storedUser) {
        return JSON.parse(storedUser);
      }
    }
    throw error;
  }
}


export async function biometricLogin(frontImage: string, sideImage: string): Promise<BiometricLoginResponse> {
  return apiFetch<BiometricLoginResponse>('/auth/biometric-login', {
    method: 'POST',
    body: { frontImage, sideImage },
  });
}

// User Management Utilities for Admin
export function getAllUsers(): User[] {
  try {
    const savedUsers = localStorage.getItem('mock_users');
    return savedUsers ? JSON.parse(savedUsers) : [];
  } catch (e) {
    return [];
  }
}

export function deleteUser(userId: string): void {
  try {
    const users = getAllUsers();
    const filtered = users.filter(u => u.id !== userId);
    localStorage.setItem('mock_users', JSON.stringify(filtered));

    // Also remove any associated enrollments/attendance if necessary (mock only)
    // accessible via other keys if we were doing a full cleanup
  } catch (e) {
    console.error('Failed to delete user', e);
  }
}

export async function deleteAllUsers(): Promise<void> {
  try {
    // 1. Clear Local Storage
    localStorage.removeItem('mock_users');
    localStorage.removeItem('mock_attendance_records');
    localStorage.removeItem('token');
    localStorage.removeItem('user');

    // 2. Clear Backend Database
    try {
      await apiFetch('/auth/reset-db', { method: 'POST' });
    } catch (apiError) {
      console.warn('Backend reset failed (might be offline or not supported)', apiError);
    }
  } catch (e) {
    console.error('Failed to delete all users', e);
  }
}
