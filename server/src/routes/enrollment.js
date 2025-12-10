import express from "express";
import { authenticate } from "../middleware/auth.js";
import { Enrollment } from "../models/Enrollment.js";
import { User } from "../models/User.js";
import { generateEmbedding } from "../utils/embedding.js";
import {
  deleteStoredFile,
  uploadFaceCapture,
} from "../services/storageService.js";

const router = express.Router();

router.post("/", authenticate, async (req, res) => {
  try {
    const { frontCapture, sideCapture } = req.body;

    if (!frontCapture || !sideCapture) {
      return res
        .status(400)
        .json({ message: "Both front and side captures are required" });
    }

    const enrollmentId = `enroll_${Date.now()}_${Math.random()
      .toString(36)
      .slice(2, 8)}`;

    const [frontEmbedding, sideEmbedding] = await Promise.all([
      generateEmbedding(frontCapture.imageUrl),
      generateEmbedding(sideCapture.imageUrl),
    ]);

    const [frontUpload, sideUpload] = await Promise.all([
      uploadFaceCapture({
        userId: req.user._id.toString(),
        captureType: "front",
        dataUrl: frontCapture.imageUrl,
      }),
      uploadFaceCapture({
        userId: req.user._id.toString(),
        captureType: "side",
        dataUrl: sideCapture.imageUrl,
      }),
    ]);

    const frontTimestamp = frontCapture.timestamp
      ? new Date(frontCapture.timestamp)
      : new Date();
    const sideTimestamp = sideCapture.timestamp
      ? new Date(sideCapture.timestamp)
      : new Date();

    const enrollmentData = {
      user: req.user._id,
      enrollmentId,
      status: "training",
      frontCapture: {
        mode: "front",
        imageUrl: frontUpload.url,
        storagePath: frontUpload.storagePath,
        timestamp: frontTimestamp,
        embedding: frontEmbedding,
      },
      sideCapture: {
        mode: "side",
        imageUrl: sideUpload.url,
        storagePath: sideUpload.storagePath,
        timestamp: sideTimestamp,
        embedding: sideEmbedding,
      },
    };

    await Enrollment.findOneAndUpdate(
      { user: req.user._id },
      enrollmentData,
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    await User.findByIdAndUpdate(req.user._id, {
      biometricImages: {
        frontImageUrl: frontUpload.url,
        sideImageUrl: sideUpload.url,
      },
      enrollmentStatus: "training",
      enrollmentId,
    });

    res.status(202).json({
      enrollmentId,
      status: "training",
    });

    setTimeout(async () => {
      try {
        await Enrollment.findOneAndUpdate(
          { user: req.user._id },
          { status: "completed" }
        );

        await User.findByIdAndUpdate(req.user._id, {
          biometricEnabled: true,
          enrollmentStatus: "completed",
          enrollmentId,
        });
      } catch (error) {
        console.error("[enrollment] Failed to finalize enrollment:", error);
      }
    }, 2500);
  } catch (error) {
    console.error("[enrollment] Error creating enrollment:", error);
    res.status(500).json({ message: "Failed to process enrollment" });
  }
});

router.get("/", authenticate, async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({ message: "Admin access required" });
    }

    const enrollments = await Enrollment.find({})
      .populate("user");

    return res.json({
      enrollments: enrollments.map((entry) => ({
        enrollmentId: entry.enrollmentId,
        status: entry.status,
        user: entry.user ? entry.user.toSafeObject() : null,
        frontCapture: entry.frontCapture
          ? {
              imageUrl: entry.frontCapture.imageUrl,
              timestamp: entry.frontCapture.timestamp,
            }
          : null,
        sideCapture: entry.sideCapture
          ? {
              imageUrl: entry.sideCapture.imageUrl,
              timestamp: entry.sideCapture.timestamp,
            }
          : null,
        createdAt: entry.createdAt,
        updatedAt: entry.updatedAt,
      })),
    });
  } catch (error) {
    console.error("[enrollment] Error fetching enrollments:", error);
    return res.status(500).json({ message: "Failed to load enrollments" });
  }
});

router.get("/me", authenticate, async (req, res) => {
  try {
    const enrollment = await Enrollment.findOne({ user: req.user._id });
    if (!enrollment) {
      return res.status(404).json({ message: "No enrollment found" });
    }

    return res.json({
      enrollment: {
        enrollmentId: enrollment.enrollmentId,
        status: enrollment.status,
        frontCapture: enrollment.frontCapture,
        sideCapture: enrollment.sideCapture,
        createdAt: enrollment.createdAt,
        updatedAt: enrollment.updatedAt,
      },
    });
  } catch (error) {
    console.error("[enrollment] Error fetching enrollment:", error);
    return res.status(500).json({ message: "Failed to load enrollment" });
  }
});

router.delete("/:userId", authenticate, async (req, res) => {
  try {
    const { userId } = req.params;

    if (req.user.role !== "admin" && req.user._id.toString() !== userId) {
      return res
        .status(403)
        .json({ message: "Not authorized to reset this enrollment" });
    }

    const enrollment = await Enrollment.findOneAndDelete({ user: userId });

    if (enrollment) {
      await Promise.all([
        deleteStoredFile(enrollment.frontCapture?.storagePath),
        deleteStoredFile(enrollment.sideCapture?.storagePath),
      ]);
    }

    await User.findByIdAndUpdate(userId, {
      biometricEnabled: false,
      enrollmentStatus: null,
      enrollmentId: null,
      $unset: { biometricImages: "" },
    });

    return res.status(204).send();
  } catch (error) {
    console.error("[enrollment] Error resetting enrollment:", error);
    return res.status(500).json({ message: "Failed to reset enrollment" });
  }
});

export default router;

