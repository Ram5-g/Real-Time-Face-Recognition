import { ENABLE_MOCK_SOCKET } from './constants';

/**
 * Mock WebSocket for testing real-time events without backend
 * TODO: Replace with actual WebSocket connection to your backend
 */

type EventCallback = (data: unknown) => void;

class MockSocket {
  private listeners: Map<string, EventCallback[]> = new Map();
  private isConnected = false;

  connect() {
    if (!ENABLE_MOCK_SOCKET) return;
    
    this.isConnected = true;
    console.log('[MockSocket] Connected');
    
    // Listen to custom events dispatched by mock API
    if (typeof window !== 'undefined') {
      window.addEventListener('bio.enrollment.updated', this.handleEnrollmentUpdate);
      window.addEventListener('attendance.verified', this.handleAttendanceVerified);
    }
  }

  disconnect() {
    this.isConnected = false;
    console.log('[MockSocket] Disconnected');
    
    if (typeof window !== 'undefined') {
      window.removeEventListener('bio.enrollment.updated', this.handleEnrollmentUpdate);
      window.removeEventListener('attendance.verified', this.handleAttendanceVerified);
    }
  }

  on(event: string, callback: EventCallback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event)!.push(callback);
  }

  off(event: string, callback: EventCallback) {
    const callbacks = this.listeners.get(event);
    if (callbacks) {
      const index = callbacks.indexOf(callback);
      if (index > -1) {
        callbacks.splice(index, 1);
      }
    }
  }

  private emit(event: string, data: unknown) {
    const callbacks = this.listeners.get(event);
    if (callbacks) {
      callbacks.forEach(callback => callback(data));
    }
  }

  private handleEnrollmentUpdate = (e: Event) => {
    const customEvent = e as CustomEvent<unknown>;
    this.emit('bio.enrollment.updated', customEvent.detail);
  };

  private handleAttendanceVerified = (e: Event) => {
    const customEvent = e as CustomEvent<unknown>;
    this.emit('attendance.verified', customEvent.detail);
  };
}

export const mockSocket = new MockSocket();
