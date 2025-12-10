import express from "express";
import { authenticate } from "../middleware/auth.js";
import { Enrollment } from "../models/Enrollment.js";
import { Attendance } from "../models/Attendance.js";
import { verifyEmbeddings, generateEmbedding } from "../utils/embedding.js";

const router = express.Router();
const MATCH_THRESHOLD = 0.60;

router.post("/", authenticate, async (req, res) => {
  try {
    const { frontImage, sideImage } = req.body;

    if (!frontImage || !sideImage) {
      return res
        .status(400)
        .json({ message: "Front and side images are required" });
    }

    const enrollment = await Enrollment.findOne({ user: req.user._id });
    if (!enrollment || enrollment.status !== "completed") {
      return res
        .status(404)
        .json({ message: "Enrollment not found or incomplete" });
    }

    const [capturedFront, capturedSide] = await Promise.all([
      generateEmbedding(frontImage),
      generateEmbedding(sideImage),
    ]);

    const verification = verifyEmbeddings({
      capturedFront,
      capturedSide,
      enrolledFront: enrollment.frontCapture.embedding,
      enrolledSide: enrollment.sideCapture.embedding,
      threshold: MATCH_THRESHOLD,
    });

    if (!verification.verified) {
      return res.json({
        success: false,
        similarity: verification.similarity,
        details: verification.details,
        threshold: MATCH_THRESHOLD,
        message: `Match below threshold (${(
          verification.similarity * 100
        ).toFixed(1)}% < ${(MATCH_THRESHOLD * 100).toFixed(0)}%)`,
        timestamp: new Date().toISOString(),
      });
    }

    const attendance = await Attendance.create({
      user: req.user._id,
      timestamp: new Date(),
      verificationScore: verification.similarity,
      status: "present",
      method: "biometric",
    });

    return res.json({
      success: true,
      similarity: verification.similarity,
      details: verification.details,
      timestamp: attendance.timestamp,
      attendance: attendance.toSafeObject(),
    });
  } catch (error) {
    console.error("[verification] Error verifying biometric:", error);
    return res.status(500).json({ message: "Failed to verify biometric" });
  }
});

router.post("/stream", authenticate, async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({ message: "Admin access required" });
    }

    const { image } = req.body;

    if (!image) {
      return res.status(400).json({ message: "Image is required" });
    }

    const enrollments = await Enrollment.find({ status: "completed" }).populate(
      "user"
    );

    if (!enrollments.length) {
      return res
        .status(404)
        .json({ message: "No enrolled users available for matching" });
    }

    const capturedFront = await generateEmbedding(image);
    const capturedSide = capturedFront;

    let bestMatch = null;

    enrollments.forEach((enrollment) => {
      if (
        !enrollment.frontCapture?.embedding?.length ||
        !enrollment.sideCapture?.embedding?.length
      ) {
        return;
      }

      const verification = verifyEmbeddings({
        capturedFront,
        capturedSide,
        enrolledFront: enrollment.frontCapture.embedding,
        enrolledSide: enrollment.sideCapture.embedding,
        threshold: MATCH_THRESHOLD,
      });

      if (!bestMatch || verification.similarity > bestMatch.similarity) {
        bestMatch = {
          verification,
          enrollment,
        };
      }
    });

    // Accept best match even if below threshold, but log it
    if (!bestMatch) {
      return res.json({
        success: false,
        similarity: 0,
        message: "No matching user found",
        timestamp: new Date().toISOString(),
      });
    }

    // If similarity is below threshold, still return it but mark as unverified
    if (!bestMatch.verification.verified) {
      return res.json({
        success: false,
        similarity: bestMatch.verification.similarity,
        message: `Best match found but below threshold (${(
          bestMatch.verification.similarity * 100
        ).toFixed(1)}% < ${(MATCH_THRESHOLD * 100).toFixed(0)}%)`,
        timestamp: new Date().toISOString(),
        user: bestMatch.enrollment.user?.toSafeObject(),
      });
    }

    const matchedUser = bestMatch.enrollment.user;

    const attendance = await Attendance.create({
      user: matchedUser._id,
      timestamp: new Date(),
      verificationScore: bestMatch.verification.similarity,
      status: "present",
      method: "biometric",
    });

    return res.json({
      success: true,
      similarity: bestMatch.verification.similarity,
      details: bestMatch.verification.details,
      timestamp: attendance.timestamp,
      user: matchedUser.toSafeObject(),
      attendance: attendance.toSafeObject(),
    });
  } catch (error) {
    console.error("[verification] Error processing live stream:", error);
    return res
      .status(500)
      .json({ message: "Failed to process live stream image" });
  }
});

export default router;
