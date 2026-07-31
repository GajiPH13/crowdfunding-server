import { ObjectId } from "mongodb";
import { Router } from "express";
import { z } from "zod";

import type { Auth } from "../lib/auth.js";
import { getDb } from "../lib/db.js";
import { ApiError } from "../middleware/errorHandler.js";
import { requireAuth } from "../middleware/requireAuth.js";
import { campaignsCollection } from "../models/campaign.js";

const campaignInput = z.object({
  title: z.string().min(3).max(200),
  description: z.string().min(10),
  category: z.string().min(1),
  goal: z.coerce.number().positive(),
  image: z.string().url().optional().nullable(),
  deadline: z.coerce.date(),
});

function parseObjectId(id: string | string[]): ObjectId {
  if (typeof id !== "string" || !ObjectId.isValid(id)) {
    throw new ApiError(404, "Campaign not found");
  }
  return new ObjectId(id);
}

export function createCampaignsRouter(auth: Auth) {
  const router = Router();
  const authGuard = requireAuth(auth);

  router.get("/", async (req, res) => {
    const db = await getDb();
    const filter = typeof req.query.creator === "string" ? { creator: req.query.creator } : {};
    const campaigns = await campaignsCollection(db).find(filter).sort({ createdAt: -1 }).toArray();

    res.json({ success: true, data: campaigns });
  });

  router.get("/:id", async (req, res) => {
    const _id = parseObjectId(req.params.id);
    const db = await getDb();
    const campaign = await campaignsCollection(db).findOne({ _id });

    if (!campaign) {
      throw new ApiError(404, "Campaign not found");
    }

    res.json({ success: true, data: campaign });
  });

  router.post("/", authGuard, async (req, res) => {
    const input = campaignInput.parse(req.body);
    const db = await getDb();
    const now = new Date();

    const campaign = {
      ...input,
      image: input.image ?? null,
      creator: req.user!.id,
      raisedAmount: 0,
      createdAt: now,
      updatedAt: now,
    };

    const result = await campaignsCollection(db).insertOne(campaign);

    res.status(201).json({ success: true, data: { ...campaign, _id: result.insertedId } });
  });

  router.patch("/:id", authGuard, async (req, res) => {
    const _id = parseObjectId(req.params.id);
    const db = await getDb();
    const campaigns = campaignsCollection(db);
    const existing = await campaigns.findOne({ _id });

    if (!existing) {
      throw new ApiError(404, "Campaign not found");
    }
    if (existing.creator !== req.user!.id && req.user!.role !== "admin") {
      throw new ApiError(403, "Not allowed to edit this campaign");
    }

    const input = campaignInput.partial().parse(req.body);
    await campaigns.updateOne({ _id }, { $set: { ...input, updatedAt: new Date() } });
    const updated = await campaigns.findOne({ _id });

    res.json({ success: true, data: updated });
  });

  router.delete("/:id", authGuard, async (req, res) => {
    const _id = parseObjectId(req.params.id);
    const db = await getDb();
    const campaigns = campaignsCollection(db);
    const existing = await campaigns.findOne({ _id });

    if (!existing) {
      throw new ApiError(404, "Campaign not found");
    }
    if (existing.creator !== req.user!.id && req.user!.role !== "admin") {
      throw new ApiError(403, "Not allowed to delete this campaign");
    }

    await campaigns.deleteOne({ _id });

    res.status(204).send();
  });

  return router;
}
