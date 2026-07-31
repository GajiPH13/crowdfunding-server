import type { Db, ObjectId } from "mongodb";

export interface Campaign {
  _id?: ObjectId;
  title: string;
  description: string;
  category: string;
  goal: number;
  image: string | null;
  creator: string;
  raisedAmount: number;
  deadline: Date;
  createdAt: Date;
  updatedAt: Date;
}

export function campaignsCollection(db: Db) {
  return db.collection<Campaign>("campaigns");
}
