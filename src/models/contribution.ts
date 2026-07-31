import type { Db, ObjectId } from "mongodb";

export interface Contribution {
  _id?: ObjectId;
  campaignId: ObjectId;
  supporterId: string;
  amount: number;
  createdAt: Date;
}

export function contributionsCollection(db: Db) {
  return db.collection<Contribution>("contributions");
}
