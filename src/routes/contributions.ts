import { ObjectId } from "mongodb";
import { Router } from "express";
import { z } from "zod";

import type { Auth } from "../lib/auth.js";
import { getDb, getMongoClient } from "../lib/db.js";
import { ApiError } from "../middleware/errorHandler.js";
import { requireAuth } from "../middleware/requireAuth.js";
import { campaignsCollection } from "../models/campaign.js";
import { contributionsCollection } from "../models/contribution.js";

const contributionInput = z.object({
  campaignId: z.string(),
  amount: z.coerce.number().positive(),
});

export function createContributionsRouter(auth: Auth) {
  const router = Router();
  const authGuard = requireAuth(auth);

  router.post("/", authGuard, async (req, res) => {
    const input = contributionInput.parse(req.body);

    if (!ObjectId.isValid(input.campaignId)) {
      throw new ApiError(404, "Campaign not found");
    }
    const campaignId = new ObjectId(input.campaignId);

    const db = await getDb();
    const campaigns = campaignsCollection(db);
    const contributions = contributionsCollection(db);

    const campaign = await campaigns.findOne({ _id: campaignId });
    if (!campaign) {
      throw new ApiError(404, "Campaign not found");
    }

    const contribution = {
      campaignId,
      supporterId: req.user!.id,
      amount: input.amount,
      createdAt: new Date(),
    };

    const client = await getMongoClient();
    const session = client.startSession();

    try {
      await session.withTransaction(async () => {
        await contributions.insertOne(contribution, { session });
        await campaigns.updateOne(
          { _id: campaignId },
          { $inc: { raisedAmount: input.amount } },
          { session },
        );
      });
    } finally {
      await session.endSession();
    }

    res.status(201).json({ success: true, data: contribution });
  });

  router.get("/me", authGuard, async (req, res) => {
    const db = await getDb();

    const contributions = await contributionsCollection(db)
      .aggregate([
        { $match: { supporterId: req.user!.id } },
        { $sort: { createdAt: -1 } },
        {
          $lookup: {
            from: "campaigns",
            localField: "campaignId",
            foreignField: "_id",
            as: "campaign",
          },
        },
        { $unwind: { path: "$campaign", preserveNullAndEmptyArrays: true } },
      ])
      .toArray();

    res.json({ success: true, data: contributions });
  });

  return router;
}
