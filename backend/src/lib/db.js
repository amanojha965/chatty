import mongoose from "mongoose";

/**
 * Connects to MongoDB using the MONGODB_URI environment variable.
 * @returns {Promise<import("mongoose").Mongoose>} Active Mongoose connection instance.
 */
export const connectDB = async () => {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error("MONGODB_URI environment variable is not defined");
    }
    const conn = await mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 10000,
    });
    console.log(`MongoDB connected: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    console.error("MongoDB connection error:", error.message);
    throw error;
  }
};
