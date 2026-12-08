import fs from "node:fs";
import path from "node:path";
import mongoose from "mongoose";

let memoryServer = null;

export async function connectDB() {
  const configuredUri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/kosh";

  try {
    await mongoose.connect(configuredUri, {
      serverSelectionTimeoutMS: 3000,
    });
    console.log(`MongoDB connected: ${configuredUri}`);
    return { mode: "external", uri: configuredUri };
  } catch (err) {
    console.warn(`Local/configured MongoDB unreachable (${err.message}). Checking embedded MongoDB fallback...`);
  }

  try {
    const { MongoMemoryServer } = await import("mongodb-memory-server");
    const dbPath = path.resolve(process.cwd(), ".data", "mongodb");
    fs.mkdirSync(dbPath, { recursive: true });
    memoryServer = await MongoMemoryServer.create({
      instance: {
        dbPath,
        storageEngine: "wiredTiger",
      },
    });
    const memUri = memoryServer.getUri("kosh");
    await mongoose.connect(memUri);
    console.log(`Embedded MongoDB started with persistent storage at ${dbPath}`);
    return { mode: "embedded", uri: memUri };
  } catch (fallbackErr) {
    console.error("Failed to connect to MongoDB or start embedded fallback:", fallbackErr.message);
    throw fallbackErr;
  }
}

export async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
