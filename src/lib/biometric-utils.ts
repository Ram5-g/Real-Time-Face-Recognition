import { SIMILARITY_THRESHOLD } from './constants';

/**
 * Generate a mock face embedding vector
 * In production, this should call a real ML model API
 * @param imageData Base64 image data or image URL
 * @returns A deterministic 128-dimensional embedding vector
 */
export function generateMockEmbedding(imageData: string): number[] {
  // Create a deterministic hash from the image data
  let hash = 0;
  for (let i = 0; i < imageData.length; i++) {
    hash = ((hash << 5) - hash) + imageData.charCodeAt(i);
    hash = hash & hash;
  }
  
  // Generate 128-dimensional vector
  const embedding: number[] = [];
  for (let i = 0; i < 128; i++) {
    // Use hash to seed pseudo-random but deterministic values
    const seed = hash + i * 7919; // Prime number for better distribution
    embedding.push(Math.sin(seed) * 0.5 + 0.5); // Normalize to [0, 1]
  }
  
  // Normalize the vector
  return normalizeVector(embedding);
}

/**
 * Normalize a vector to unit length
 */
function normalizeVector(vector: number[]): number[] {
  const magnitude = Math.sqrt(vector.reduce((sum, val) => sum + val * val, 0));
  return vector.map(val => val / magnitude);
}

/**
 * Calculate cosine similarity between two embedding vectors
 * @returns Similarity score between 0 and 1
 */
export function calculateCosineSimilarity(embedding1: number[], embedding2: number[]): number {
  if (embedding1.length !== embedding2.length) {
    throw new Error('Embeddings must have the same dimension');
  }
  
  let dotProduct = 0;
  for (let i = 0; i < embedding1.length; i++) {
    dotProduct += embedding1[i] * embedding2[i];
  }
  
  // Since vectors are normalized, dot product equals cosine similarity
  return Math.max(0, Math.min(1, dotProduct));
}

/**
 * Merge front and side embeddings using a weighted strategy
 * @param frontEmbedding Front view embedding
 * @param sideEmbedding Side view embedding
 * @param frontWeight Weight for front view (default 0.7)
 * @returns Merged embedding vector
 */
export function mergeEmbeddings(
  frontEmbedding: number[],
  sideEmbedding: number[],
  frontWeight: number = 0.7
): number[] {
  const sideWeight = 1 - frontWeight;
  const merged = frontEmbedding.map((val, i) => 
    val * frontWeight + sideEmbedding[i] * sideWeight
  );
  return normalizeVector(merged);
}

/**
 * Verify a captured embedding against enrolled embeddings
 * @returns Verification result with similarity score
 */
export function verifyEmbedding(
  capturedFront: number[],
  capturedSide: number[],
  enrolledFront: number[],
  enrolledSide: number[]
): { verified: boolean; similarity: number; details: string } {
  // Calculate individual similarities
  const frontSimilarity = calculateCosineSimilarity(capturedFront, enrolledFront);
  const sideSimilarity = calculateCosineSimilarity(capturedSide, enrolledSide);
  
  // Merge captured embeddings
  const mergedCaptured = mergeEmbeddings(capturedFront, capturedSide);
  const mergedEnrolled = mergeEmbeddings(enrolledFront, enrolledSide);
  
  // Calculate merged similarity
  const mergedSimilarity = calculateCosineSimilarity(mergedCaptured, mergedEnrolled);
  
  // Use weighted average of all three similarities
  const finalSimilarity = (
    frontSimilarity * 0.4 +
    sideSimilarity * 0.3 +
    mergedSimilarity * 0.3
  );
  
  const verified = finalSimilarity >= SIMILARITY_THRESHOLD;
  
  const details = verified
    ? `Verified with ${(finalSimilarity * 100).toFixed(1)}% match (Front: ${(frontSimilarity * 100).toFixed(1)}%, Side: ${(sideSimilarity * 100).toFixed(1)}%)`
    : `Failed verification. Match score: ${(finalSimilarity * 100).toFixed(1)}% (threshold: ${(SIMILARITY_THRESHOLD * 100).toFixed(0)}%)`;
  
  return {
    verified,
    similarity: finalSimilarity,
    details,
  };
}

/**
 * Validate captured image quality (mock implementation)
 * In production, this should check for face detection, lighting, blur, etc.
 */
export function validateImageQuality(imageData: string): {
  valid: boolean;
  issues: string[];
} {
  const issues: string[] = [];
  
  // Mock validation - in production, use actual image analysis
  if (imageData.length < 1000) {
    issues.push('Image file too small');
  }
  
  // Simulate random quality checks
  const random = Math.random();
  if (random < 0.1) {
    issues.push('Face not clearly visible');
  } else if (random < 0.15) {
    issues.push('Insufficient lighting');
  } else if (random < 0.18) {
    issues.push('Image too blurry');
  }
  
  return {
    valid: issues.length === 0,
    issues,
  };
}
