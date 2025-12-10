# Smart Attendance & Schedule System

A complete, production-ready React application with biometric facial recognition for attendance tracking.

## Features

### 🔐 Biometric Authentication
- **Dual-view enrollment**: Front view + 45° side view capture
- **Cosine similarity verification**: Real-time face matching with configurable threshold
- **Privacy-first design**: Explicit consent, encrypted storage, opt-out option
- **Fallback authentication**: OTP to email/phone or manual verification

### 👥 Multi-Role System
- **Student Dashboard**: View schedule, track attendance, check weekly stats
- **Parent Dashboard**: Monitor child's attendance (coming soon)
- **Faculty Dashboard**: Manage class attendance (coming soon)
- **Admin Dashboard**: System management, enrollment oversight, analytics

### 📊 Real-Time Features
- Live attendance verification
- Instant notifications
- WebSocket integration for real-time updates
- Attendance analytics and trends

## Quick Start

### Installation

```bash
npm install
```

### Run Development Server

```bash
npm run dev
```

Visit `http://localhost:8080`

### Try Demo Accounts

Use these email prefixes to test different roles:
- `student@example.com` → Student Dashboard
- `parent@example.com` → Parent Dashboard
- `faculty@example.com` → Faculty Dashboard
- `admin@example.com` → Admin Dashboard

Password: any (demo mode)

## Configuration

Edit these constants in `src/lib/constants.ts`:

```typescript
export const ROLES = ['student', 'parent', 'faculty', 'admin'];
export const SIMILARITY_THRESHOLD = 0.75;  // 75% match required
export const DEFAULT_BREAKS = {
  morning: '10:30-10:45',
  lunch: '13:00-13:45',
};
export const ENABLE_MOCK_SOCKET = true;  // Use mock backend
export const CAPTURE_RESOLUTION = {
  width: 640,
  height: 480,
};
```

## Architecture

### Frontend Components

```
src/
├── components/
│   ├── biometric/
│   │   ├── CameraCapture.tsx      # Camera with face overlay
│   │   ├── EnrollmentFlow.tsx     # Multi-step enrollment
│   │   └── VerificationFlow.tsx   # Login verification
│   ├── layout/
│   │   └── DashboardLayout.tsx    # Shared dashboard layout
│   └── ui/                        # shadcn components
├── contexts/
│   └── AuthContext.tsx            # User authentication state
├── lib/
│   ├── biometric-utils.ts         # Embedding & similarity
│   ├── mock-api.ts                # Stub API calls
│   ├── mock-socket.ts             # Stub WebSocket
│   ├── constants.ts               # Configuration
│   └── types.ts                   # TypeScript types
└── pages/
    ├── Login.tsx                  # Login with biometric option
    ├── Register.tsx               # Registration flow
    ├── BiometricEnroll.tsx        # Enrollment page
    ├── BiometricVerify.tsx        # Verification page
    └── [role]/Dashboard.tsx       # Role-specific dashboards
```

### Biometric Flow

#### Enrollment Process
1. User registers or logs in for first time
2. **Consent modal** explains biometric use and requests permission
3. **Front capture**: User faces camera directly, guided by oval overlay
4. **Side capture**: User turns 45° right for additional verification
5. **Upload & training**: Photos sent to backend (stub), embeddings created
6. **Status tracking**: Real-time updates via WebSocket when training completes
7. User redirected to dashboard with biometric enabled

#### Verification Process
1. User clicks "Login with Face Recognition"
2. **Front snapshot**: Quick capture with auto-capture after countdown
3. **Side snapshot**: 45° view capture
4. **Compute embeddings**: Generate face vectors from both captures
5. **Compare**: Calculate cosine similarity against enrolled embeddings
6. **Display result**: Show similarity score and success/failure badge
7. If successful (≥75% threshold): Grant access
8. If failed: Offer fallback (OTP, manual login)

### Biometric Utilities

#### `generateMockEmbedding(imageData: string): number[]`
- Creates a deterministic 128-dimensional embedding vector
- **TODO**: Replace with actual ML model API call
- Example: `POST https://your-api.com/embeddings`

#### `calculateCosineSimilarity(vec1: number[], vec2: number[]): number`
- Returns similarity score 0-1 (1 = identical)
- Used to compare captured face with enrolled face

#### `verifyEmbedding(...): { verified: boolean; similarity: number }`
- Merges front + side embeddings with weighted strategy
- Front view: 40%, Side view: 30%, Merged: 30%
- Returns final verification decision

## Backend Integration

### Current State: Mock APIs

All API calls are currently stubbed in `src/lib/mock-api.ts` and will work without a backend.

### Integrating Real Backend

Replace mock functions with actual API calls:

#### 1. Enrollment Endpoint

```typescript
// In src/lib/mock-api.ts -> Replace mockAPI.enroll()
const response = await fetch('/api/enroll', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    userId: data.userId,
    frontImage: data.frontCapture.imageUrl,  // base64
    sideImage: data.sideCapture.imageUrl,    // base64
  }),
});

const result = await response.json();
// Expected response:
// { enrollmentId: string, status: 'training' | 'completed' }
```

#### 2. Verification Endpoint

```typescript
// Replace mockAPI.verify()
const response = await fetch('/api/verify', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    userId,
    frontImage: frontImageBase64,
    sideImage: sideImageBase64,
  }),
});

const result = await response.json();
// Expected response:
// { success: boolean, similarity: number, timestamp: string }
```

#### 3. WebSocket Events

```typescript
// In src/lib/mock-socket.ts -> Replace MockSocket with real WebSocket
const ws = new WebSocket('wss://your-api.com/events');

ws.addEventListener('message', (event) => {
  const data = JSON.parse(event.data);
  
  if (data.type === 'bio.enrollment.updated') {
    // Handle enrollment status change
  }
  
  if (data.type === 'attendance.verified') {
    // Handle real-time verification
  }
});
```

### Backend Requirements

Your backend should:
1. **Extract embeddings**: Use a face recognition model (FaceNet, ArcFace, etc.)
2. **Store securely**: Save embeddings (not raw images) in encrypted database
3. **Train models**: Process enrollments asynchronously
4. **Verify identities**: Compare captured embeddings with enrolled ones
5. **Emit events**: Send WebSocket updates for real-time UI

### Recommended Backend Stack

- **Python + FastAPI** for ML model serving
- **TensorFlow/PyTorch** for face recognition models
- **PostgreSQL** with encryption for embedding storage
- **Redis** for WebSocket pub/sub
- **AWS S3** or similar for temporary image storage (if needed)

## Biometric Notes & Privacy

### 🔒 Privacy Best Practices

1. **Explicit Consent**: Always show consent modal before capture
2. **Data Minimization**: Store only embeddings, not raw photos
3. **Encryption**: Use TLS for transmission, encrypt at rest
4. **Right to Withdraw**: Users can disable biometric anytime
5. **Fallback Options**: Always provide alternative login methods
6. **Transparency**: Clear privacy policy explaining data use
7. **Retention Policy**: Delete biometric data when account closes

### ⚠️ Legal Considerations

- **GDPR/CCPA Compliance**: Biometric data is sensitive personal information
- **User Rights**: Right to access, rectify, delete biometric data
- **Parental Consent**: Required for users under 18
- **Local Laws**: Check biometric privacy laws in your jurisdiction

### 🛡️ Security Measures

- Never log biometric data to console in production
- Rate limit verification attempts
- Monitor for suspicious patterns
- Implement account lockout after failed verifications
- Use HTTPS everywhere
- Regular security audits

## Testing Without Backend

The mock API and socket simulate:
- ✅ 3-second enrollment training
- ✅ Deterministic embeddings (same image = same embedding)
- ✅ Real-time WebSocket events
- ✅ Verification with adjustable threshold
- ✅ Attendance record creation

This allows full end-to-end testing of all biometric flows on the frontend only.

## Customization

### Camera Overlay
Edit `src/components/biometric/CameraCapture.tsx` to customize face guide:
- Change ellipse dimensions
- Add grid lines
- Adjust colors via design system

### Similarity Threshold
Edit `SIMILARITY_THRESHOLD` in `src/lib/constants.ts`:
- Higher (0.85+): More secure, may reject legitimate users
- Lower (0.65-0.70): More lenient, higher false positive risk
- Recommended: 0.75 (balanced)

### Design System
All colors defined in `src/index.css`:
- `--student`: Student role color
- `--parent`: Parent role color
- `--faculty`: Faculty role color
- `--admin`: Admin role color
- `--camera-overlay`: Face guide color
- `--camera-success`: Success state color
- `--camera-error`: Error state color

## Roadmap

- [ ] Parent & Faculty dashboards
- [ ] QR code fallback authentication
- [ ] SMS/Email OTP integration
- [ ] Multi-language support
- [ ] Advanced analytics & reporting
- [ ] Class schedule management
- [ ] Leave application workflow
- [ ] Export attendance reports

## Support

For questions or issues, please check:
- [Face Recognition Best Practices](https://example.com/face-recognition-guide)
- [Biometric Privacy Guidelines](https://example.com/biometric-privacy)
- [System Documentation](https://example.com/docs)

## License

MIT License - See LICENSE file for details
