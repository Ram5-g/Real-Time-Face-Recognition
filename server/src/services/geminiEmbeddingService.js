import { GoogleGenerativeAI } from "@google/generative-ai";

const DATA_URL_REGEX = /^data:(?<contentType>.+);base64,(?<data>.+)$/;
const DEFAULT_MODEL = "embedding-vision-1.0";

let cachedClient;
let cachedModelId;

function getClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured");
  }
  if (!cachedClient) {
    cachedClient = new GoogleGenerativeAI(apiKey);
  }
  return cachedClient;
}

function parseImageDataUrl(dataUrl) {
  if (typeof dataUrl !== "string") {
    throw new Error("Image must be a base64 data URL string");
  }

  const match = dataUrl.match(DATA_URL_REGEX);
  if (!match || !match.groups) {
    throw new Error("Invalid image data URL");
  }

  const { contentType, data } = match.groups;
  return {
    contentType,
    base64Data: data,
  };
}

export async function generateGeminiEmbedding(imageDataUrl) {
  const { contentType, base64Data } = parseImageDataUrl(imageDataUrl);

  const modelId = process.env.GEMINI_EMBEDDING_MODEL || DEFAULT_MODEL;
  const genAI = getClient();

  if (cachedModelId !== modelId) {
    cachedModelId = modelId;
  }

  const model = genAI.getGenerativeModel({ model: modelId });

  const result = await model.embedContent({
    content: {
      parts: [
        {
          inlineData: {
            data: base64Data,
            mimeType: contentType,
          },
        },
      ],
    },
  });

  if (!result?.embedding?.values || !Array.isArray(result.embedding.values)) {
    throw new Error("Gemini did not return embedding values");
  }

  return result.embedding.values.map((value) => Number(value));
}






