// ============================================
// Vercel Serverless Function Entry Point
// ============================================
// Wraps the existing Express app as a Vercel
// serverless function. Handles lazy MongoDB
// connection on first request.
// ============================================

import "dotenv/config";
import mongoose from "mongoose";
import app from "../server/src/app.js";

// Track DB connection state to avoid reconnecting on every invocation
let isConnected = false;

const connectDB = async () => {
  if (isConnected) return;

  const mongoURI = process.env.MONGODB_URI;
  if (!mongoURI) {
    throw new Error("MONGODB_URI is not defined in environment variables");
  }

  // Optimize for serverless: reuse connections
  mongoose.set("bufferCommands", false);

  try {
    const conn = await mongoose.connect(mongoURI);
    isConnected = conn.connections[0].readyState === 1;
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`MongoDB Connection Error: ${error.message}`);
    throw error;
  }
};

// Export the handler that Vercel will invoke
export default async function handler(req, res) {
  try {
    await connectDB();
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Database connection failed",
    });
  }

  // Let Express handle the request
  return app(req, res);
}
