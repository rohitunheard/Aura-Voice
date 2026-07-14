import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

const connectDB = async (): Promise<void> => {
  try {
    const connStr = process.env.MONGO_URI || 'mongodb://localhost:27017/ai_voice_assistant';
    await mongoose.connect(connStr);
    console.log(`MongoDB Connected successfully`);
  } catch (error) {
    console.error(`MongoDB connection error:`, error);
    process.exit(1);
  }
};

export default connectDB;
