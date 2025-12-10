import path from "path";
import crypto from "crypto";
import { promises as fs } from "fs";

const DATA_URL_REGEX = /^data:(?<contentType>.+);base64,(?<data>.+)$/;
const DEFAULT_UPLOAD_DIR = "./uploads";

function getUploadRoot() {
  const configured = process.env.UPLOAD_DIR || DEFAULT_UPLOAD_DIR;
  return path.resolve(process.cwd(), configured);
}

function getExtension(contentType) {
  const parts = contentType.split("/");
  if (parts.length === 2 && parts[1]) {
    return parts[1].toLowerCase();
  }
  return "jpg";
}

async function ensureDirectory(targetPath) {
  await fs.mkdir(targetPath, { recursive: true });
}

function parseBase64DataUrl(dataUrl) {
  if (typeof dataUrl !== "string") {
    throw new Error("Invalid image payload.");
  }

  const match = dataUrl.match(DATA_URL_REGEX);
  if (!match || !match.groups) {
    throw new Error("Image data must be a base64 data URL.");
  }

  const { contentType, data } = match.groups;
  const buffer = Buffer.from(data, "base64");
  return { contentType, buffer };
}

export async function uploadFaceCapture({ userId, captureType, dataUrl }) {
  const { contentType, buffer } = parseBase64DataUrl(dataUrl);

  const uploadRoot = getUploadRoot();
  const userDirectory = path.join(uploadRoot, userId, "biometric");
  await ensureDirectory(userDirectory);

  const extension = getExtension(contentType);
  const fileName = `${captureType}-${Date.now()}-${crypto
    .randomUUID()
    .slice(0, 8)}.${extension}`;
  const absolutePath = path.join(userDirectory, fileName);

  await fs.writeFile(absolutePath, buffer);

  const relativePath = path.relative(uploadRoot, absolutePath).replace(/\\/g, "/");
  const publicUrl = `/uploads/${relativePath}`;

  return {
    storagePath: absolutePath,
    url: publicUrl,
  };
}

export async function deleteStoredFile(storagePath) {
  if (!storagePath) {
    return;
  }

  try {
    await fs.unlink(storagePath);
  } catch (error) {
    if (error.code !== "ENOENT") {
      console.error("[storage] Failed to delete file:", storagePath, error);
    }
  }
}

