import mongoose from "mongoose";
import { env } from "../config/env.js";

const globalForMongoose = globalThis;

export async function connectDb() {
  mongoose.set("strictQuery", true);

  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (!env.mongoUri) {
    throw new Error("Missing required env vars: MONGODB_URI");
  }

  if (!globalForMongoose.__ecotrackMongoPromise) {
    globalForMongoose.__ecotrackMongoPromise = mongoose
      .connect(env.mongoUri, {
        serverSelectionTimeoutMS: 8000,
        maxPoolSize: 10,
      })
      .then((m) => m.connection)
      .catch((err) => {
        globalForMongoose.__ecotrackMongoPromise = null;
        throw err;
      });
  }

  try {
    return await globalForMongoose.__ecotrackMongoPromise;
  } catch (err) {
    globalForMongoose.__ecotrackMongoPromise = null;
    throw err;
  }
}
