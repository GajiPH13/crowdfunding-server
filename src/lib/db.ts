import { MongoClient, type Db } from "mongodb";

import { env } from "./env.js";
import { ApiError } from "../middleware/errorHandler.js";

let client: MongoClient | null = null;

export async function getMongoClient(): Promise<MongoClient> {
  if (client) return client;

  if (!env.mongoUri) {
    throw new ApiError(500, "MONGODB_URI is not configured");
  }

  client = new MongoClient(env.mongoUri, { serverSelectionTimeoutMS: 5000 });
  await client.connect();

  return client;
}

export async function getDb(): Promise<Db> {
  const mongoClient = await getMongoClient();
  return mongoClient.db();
}

export async function closeMongoConnection(): Promise<void> {
  if (!client) return;
  await client.close();
  client = null;
}
