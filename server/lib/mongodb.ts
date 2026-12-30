import mongoose from "mongoose";

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

const g = globalThis as typeof globalThis & { mongooseCache?: MongooseCache };
const cache: MongooseCache = (g.mongooseCache ??= {
  conn: null,
  promise: null,
});

export function connectDB(): Promise<typeof mongoose> {
  const uri = process.env.MONGODB_URI;
  if (!uri)
    return Promise.reject(new Error("MONGODB_URI is not defined in .env"));

  if (cache.conn) return Promise.resolve(cache.conn);

  cache.promise ??= mongoose.connect(uri, { bufferCommands: false });

  return cache.promise
    .then((conn) => (cache.conn = conn))
    .catch((err) => {
      cache.promise = null;
      throw err;
    });
}

export async function pingDB(timeoutMs = 2000): Promise<void> {
  const db = mongoose.connection.db;
  if (mongoose.connection.readyState !== 1 || !db) {
    throw new Error("MongoDB is not connected");
  }

  let timer: ReturnType<typeof setTimeout> | undefined;
  const pingPromise = db.admin().ping();
  pingPromise.catch(() => {});

  try {
    await Promise.race([
      pingPromise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () => reject(new Error("MongoDB ping timeout")),
          timeoutMs,
        );
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function closeDB(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
