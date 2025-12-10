import mongoose from 'mongoose';

export async function connectDatabase(mongoUri) {
  try {
    mongoose.set('strictQuery', true);
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log(`[database] Connected to MongoDB at ${mongoUri}`);
  } catch (error) {
    console.error('[database] MongoDB connection error:', error.message);
    throw error;
  }
}

