import express from 'express';
import { authenticate } from '../middleware/auth.js';
import { Attendance } from '../models/Attendance.js';

const router = express.Router();

router.post('/', authenticate, async (req, res) => {
  try {
    const {
      userId,
      timestamp = new Date(),
      verificationScore,
      status = 'present',
      method = 'biometric',
    } = req.body;

    const targetUserId = userId || req.user._id.toString();

    if (req.user.role !== 'admin' && targetUserId !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to create attendance for this user' });
    }

    if (typeof verificationScore !== 'number') {
      return res.status(400).json({ message: 'verificationScore is required' });
    }

    const attendance = await Attendance.create({
      user: targetUserId,
      timestamp,
      verificationScore,
      status,
      method,
    });

    return res.status(201).json({
      attendance: attendance.toSafeObject(),
    });
  } catch (error) {
    console.error('[attendance] Error recording attendance:', error);
    return res.status(500).json({ message: 'Failed to record attendance' });
  }
});

router.get('/', authenticate, async (req, res) => {
  try {
    const { userId } = req.query;

    if (userId && req.user.role !== 'admin' && userId !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to view attendance for this user' });
    }

    const query = {};
    if (userId) {
      query.user = userId;
    } else if (req.user.role !== 'admin') {
      query.user = req.user._id;
    }

    const records = await Attendance.find(query)
      .sort({ timestamp: -1 })
      .limit(200);

    return res.json({
      attendance: records.map((record) => record.toSafeObject()),
    });
  } catch (error) {
    console.error('[attendance] Error fetching attendance:', error);
    return res.status(500).json({ message: 'Failed to load attendance' });
  }
});

export default router;

