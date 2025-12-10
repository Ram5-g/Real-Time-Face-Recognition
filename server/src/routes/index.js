import express from 'express';
import authRoutes from './auth.js';
import enrollmentRoutes from './enrollment.js';
import verificationRoutes from './verification.js';
import attendanceRoutes from './attendance.js';

const router = express.Router();

router.use('/auth', authRoutes);
router.use('/enroll', enrollmentRoutes);
router.use('/verify', verificationRoutes);
router.use('/attendance', attendanceRoutes);

router.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

export default router;

