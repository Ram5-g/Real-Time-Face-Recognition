import express from "express";
import bcrypt from "bcryptjs";
import { User } from "../models/User.js";
import { createToken } from "../utils/token.js";
import { authenticate } from "../middleware/auth.js";
import { Enrollment } from "../models/Enrollment.js";
import { Attendance } from "../models/Attendance.js";
import { verifyEmbeddings, generateEmbedding } from "../utils/embedding.js";

const router = express.Router();
const MATCH_THRESHOLD = 0.60;

router.post("/register", async (req, res) => {
  try {
    const { name, email, password, role = "student", phone } = req.body;

    if (!name || !email || !password) {
      return res
        .status(400)
        .json({ message: "Name, email, and password are required" });
    }

    if (password.length < 8) {
      return res
        .status(400)
        .json({ message: "Password must be at least 8 characters long" });
    }

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res
        .status(409)
        .json({ message: "An account with this email already exists" });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({
      name,
      email: email.toLowerCase(),
      passwordHash,
      role,
      phone,
      enrollmentStatus: "pending",
    });

    const token = createToken(
      { sub: user._id.toString(), role: user.role },
      process.env.JWT_SECRET
    );

    return res.status(201).json({
      user: user.toSafeObject(),
      token,
    });
  } catch (error) {
    console.error("[auth] Register error:", error);
    return res.status(500).json({ message: "Failed to register user" });
  }
});

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res
        .status(400)
        .json({ message: "Email and password are required" });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const passwordMatch = await bcrypt.compare(password, user.passwordHash);
    if (!passwordMatch) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const token = createToken(
      { sub: user._id.toString(), role: user.role },
      process.env.JWT_SECRET
    );

    return res.json({
      user: user.toSafeObject(),
      token,
    });
  } catch (error) {
    console.error("[auth] Login error:", error);
    return res.status(500).json({ message: "Failed to login" });
  }
});

router.post("/biometric-login", async (req, res) => {
  try {
    const { frontImage, sideImage } = req.body;

    if (!frontImage || !sideImage) {
      return res.status(400).json({ message: "Front and side images are required" });
    }

    const capturedFront = await generateEmbedding(frontImage);
    const capturedSide = await generateEmbedding(sideImage);

    const enrollments = await Enrollment.find({ status: "completed" }).populate("user");

    if (!enrollments.length) {
      return res.status(404).json({ message: "No enrolled users available for matching" });
    }

    let bestMatch = null;
    let highestSimilarity = 0;

    for (const enrollment of enrollments) {
      if (!enrollment.frontCapture?.embedding?.length || !enrollment.sideCapture?.embedding?.length) {
        continue;
      }

      const verification = verifyEmbeddings({
        capturedFront,
        capturedSide,
        enrolledFront: enrollment.frontCapture.embedding,
        enrolledSide: enrollment.sideCapture.embedding,
        threshold: MATCH_THRESHOLD,
      });

      if (verification.similarity > highestSimilarity) {
        highestSimilarity = verification.similarity;
        bestMatch = { enrollment, verification };
      }
    }

    if (!bestMatch || !bestMatch.verification.verified) {
      return res.status(401).json({
        success: false,
        similarity: highestSimilarity,
        message: `No matching user found above threshold (${(highestSimilarity * 100).toFixed(1)}% < ${(MATCH_THRESHOLD * 100).toFixed(0)}%)`,
        timestamp: new Date().toISOString(),
      });
    }

    const matchedUser = bestMatch.enrollment.user;
    const token = createToken({ sub: matchedUser._id.toString(), role: matchedUser.role }, process.env.JWT_SECRET);

    await Attendance.create({
      user: matchedUser._id,
      timestamp: new Date(),
      verificationScore: bestMatch.verification.similarity,
      status: "present",
      method: "biometric",
    });

    return res.json({
      user: matchedUser.toSafeObject(),
      token,
      similarity: bestMatch.verification.similarity,
      details: bestMatch.verification.details,
    });
  } catch (error) {
    console.error("[auth] Biometric login error:", error);
    return res.status(500).json({ message: "Failed to process biometric login" });
  }
});

router.get("/me", authenticate, async (req, res) => {
  try {
    return res.json({ user: req.user.toSafeObject() });
  } catch (error) {
    console.error("[auth] Me error:", error);
    return res.status(500).json({ message: "Failed to load profile" });
  }
});

// DANGER: Reset Database Endpoint
router.post("/reset-db", async (req, res) => {
  try {
    // Optional: Add a secret header check for safety if this were prod
    // if (req.headers['x-admin-secret'] !== process.env.ADMIN_SECRET) return res.sendStatus(403);

    await User.deleteMany({});
    await Enrollment.deleteMany({});
    await Attendance.deleteMany({});

    // Seed default admin
    const passwordHash = await bcrypt.hash("password", 12);
    await User.create({
      name: "System Admin",
      email: "admin@example.com",
      passwordHash,
      role: "admin",
      enrollmentStatus: "completed", // Admin doesn't need enrollment usually
    });

    console.log("[auth] Database reset and admin seeded.");
    return res.json({ message: "Database reset and admin user seeded (admin@example.com / password)" });
  } catch (error) {
    console.error("[auth] Reset error:", error);
    return res.status(500).json({ message: "Failed to reset database" });
  }
});

// Seed Admin Only (Non-destructive)
router.post("/seed-admin", async (req, res) => {
  try {
    const existingAdmin = await User.findOne({ email: "admin@example.com" });
    if (existingAdmin) {
      return res.json({ message: "Admin already exists" });
    }

    const passwordHash = await bcrypt.hash("password", 12);
    await User.create({
      name: "System Admin",
      email: "admin@example.com",
      passwordHash,
      role: "admin",
      enrollmentStatus: "completed",
    });

    console.log("[auth] Admin seeded manually.");
    return res.json({ message: "Admin user created (admin@example.com / password)" });
  } catch (error) {
    console.error("[auth] Seed admin error:", error);
    return res.status(500).json({ message: "Failed to seed admin" });
  }
});

export default router;
