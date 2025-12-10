import { MOCK_DELAY, API_ENDPOINTS, SIMILARITY_THRESHOLD } from './constants';
import { EnrollmentData, VerificationResult, AttendanceRecord } from './types';
import { generateMockEmbedding } from './biometric-utils';

/**
 * Mock API for testing without backend
 * Replace these with actual fetch() calls to your backend
 */

class MockAPI {
  private enrolledUsers: Map<string, EnrollmentData> = new Map();
  private attendanceRecords: AttendanceRecord[] = [];

  /**
   * Enroll a user with biometric data
   * TODO: Replace with actual API call: POST /api/enroll
   */
  async enroll(data: EnrollmentData): Promise<{
    enrollmentId: string;
    status: 'training' | 'completed' | 'failed';
  }> {
    await this.delay();
    
    const enrollmentId = `enroll_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    // Generate embeddings
    data.frontCapture.embedding = generateMockEmbedding(data.frontCapture.imageUrl);
    data.sideCapture.embedding = generateMockEmbedding(data.sideCapture.imageUrl);
    
    // Store enrollment
    this.enrolledUsers.set(data.userId, {
      ...data,
      enrollmentId,
      status: 'training',
    });
    
    // Simulate training process
    setTimeout(() => {
      const enrollment = this.enrolledUsers.get(data.userId);
      if (enrollment) {
        enrollment.status = 'completed';
        this.enrolledUsers.set(data.userId, enrollment);
        
        // Emit socket event if enabled
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('bio.enrollment.updated', {
            detail: { userId: data.userId, enrollmentId, status: 'completed' },
          }));
        }
      }
    }, 3000);
    
    return {
      enrollmentId,
      status: 'training',
    };
  }

  /**
   * Verify biometric data against enrolled user
   * TODO: Replace with actual API call: POST /api/verify
   */
  async verify(userId: string, frontImage: string, sideImage: string): Promise<VerificationResult> {
    await this.delay();
    
    const enrollment = this.enrolledUsers.get(userId);
    
    if (!enrollment || enrollment.status !== 'completed') {
      return {
        success: false,
        similarity: 0,
        timestamp: new Date(),
        userId,
      };
    }
    
    // Generate embeddings for captured images
    const capturedFrontEmbedding = generateMockEmbedding(frontImage);
    const capturedSideEmbedding = generateMockEmbedding(sideImage);
    
    // Calculate similarity (simplified - using front view only for mock)
    const enrolledFrontEmbedding = enrollment.frontCapture.embedding || [];
    
    let similarity = 0;
    if (enrolledFrontEmbedding.length > 0) {
      let dotProduct = 0;
      for (let i = 0; i < Math.min(capturedFrontEmbedding.length, enrolledFrontEmbedding.length); i++) {
        dotProduct += capturedFrontEmbedding[i] * enrolledFrontEmbedding[i];
      }
      similarity = dotProduct;
    }
    
    // Add some randomness to simulate real-world variation
    similarity = Math.max(0, Math.min(1, similarity + (Math.random() * 0.1 - 0.05)));
    
    const result: VerificationResult = {
      success: similarity >= SIMILARITY_THRESHOLD,
      similarity,
      timestamp: new Date(),
      userId,
    };
    
    // Emit socket event
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('attendance.verified', {
        detail: result,
      }));
    }
    
    return result;
  }

  /**
   * Get enrollment data for a user
   */
  async getEnrollment(userId: string): Promise<EnrollmentData | null> {
    await this.delay(500);
    return this.enrolledUsers.get(userId) || null;
  }

  /**
   * Reset enrollment for a user (admin function)
   */
  async resetEnrollment(userId: string): Promise<void> {
    await this.delay();
    this.enrolledUsers.delete(userId);
  }

  /**
   * Record attendance
   */
  async recordAttendance(record: Omit<AttendanceRecord, 'id'>): Promise<AttendanceRecord> {
    await this.delay();
    
    const attendanceRecord: AttendanceRecord = {
      ...record,
      id: `att_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    };
    
    this.attendanceRecords.push(attendanceRecord);
    return attendanceRecord;
  }

  /**
   * Get attendance records
   */
  async getAttendanceRecords(userId?: string): Promise<AttendanceRecord[]> {
    await this.delay(500);
    
    if (userId) {
      return this.attendanceRecords.filter(r => r.userId === userId);
    }
    
    return [...this.attendanceRecords];
  }

  private delay(ms: number = MOCK_DELAY): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

export const mockAPI = new MockAPI();
