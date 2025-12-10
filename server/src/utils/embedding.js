import { generateGeminiEmbedding } from "../services/geminiEmbeddingService.js";

export async function generateEmbedding(imageData) {
  try {
    const values = await generateGeminiEmbedding(imageData);
    return normalizeVector(values);
  } catch (error) {
    console.error(
      "[embedding] Gemini embedding failed, falling back to mock:",
      error?.message || error
    );
    return generateMockEmbedding(imageData);
  }
}

export function generateMockEmbedding(imageData) {
  let hash = 0;
  const source = imageData || "";
  for (let i = 0; i < source.length; i += 1) {
    hash = (hash << 5) - hash + source.charCodeAt(i);
    hash |= 0;
  }

  const embedding = [];
  for (let i = 0; i < 128; i += 1) {
    const seed = hash + i * 7919;
    embedding.push(Math.sin(seed) * 0.5 + 0.5);
  }

  return normalizeVector(embedding);
}

export function calculateCosineSimilarity(embedding1, embedding2) {
  if (!embedding1 || !embedding2 || embedding1.length !== embedding2.length) {
    throw new Error("Embeddings must have the same dimension");
  }

  let dotProduct = 0;
  for (let i = 0; i < embedding1.length; i += 1) {
    dotProduct += embedding1[i] * embedding2[i];
  }

  return clamp(dotProduct, 0, 1);
}

export function mergeEmbeddings(
  frontEmbedding,
  sideEmbedding,
  frontWeight = 0.7
) {
  const sideWeight = 1 - frontWeight;
  const merged = frontEmbedding.map(
    (val, index) => val * frontWeight + sideEmbedding[index] * sideWeight
  );
  return normalizeVector(merged);
}

export function verifyEmbeddings({
  capturedFront,
  capturedSide,
  enrolledFront,
  enrolledSide,
  threshold = 0.6,
}) {
  const frontSimilarity = calculateCosineSimilarity(
    capturedFront,
    enrolledFront
  );
  const sideSimilarity = calculateCosineSimilarity(capturedSide, enrolledSide);

  const mergedCaptured = mergeEmbeddings(capturedFront, capturedSide);
  const mergedEnrolled = mergeEmbeddings(enrolledFront, enrolledSide);
  const mergedSimilarity = calculateCosineSimilarity(
    mergedCaptured,
    mergedEnrolled
  );

  const similarity =
    frontSimilarity * 0.4 + sideSimilarity * 0.3 + mergedSimilarity * 0.3;

  return {
    verified: similarity >= threshold,
    similarity,
    details: `Front ${(frontSimilarity * 100).toFixed(1)}%, Side ${(
      sideSimilarity * 100
    ).toFixed(1)}%, Combined ${(mergedSimilarity * 100).toFixed(1)}%`,
  };
}

function normalizeVector(vector) {
  const magnitude = Math.sqrt(
    vector.reduce((sum, value) => sum + value * value, 0)
  );
  if (magnitude === 0) {
    return vector;
  }
  return vector.map((value) => value / magnitude);
}

function clamp(value, min, max) {
  if (value < min) return min;
  if (value > max) return max;
  return value;
}
