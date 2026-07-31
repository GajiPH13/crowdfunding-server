import { Router } from "express";

import type { Auth } from "../lib/auth.js";
import { getDb } from "../lib/db.js";
import { ApiError } from "../middleware/errorHandler.js";
import { requireAuth } from "../middleware/requireAuth.js";
import { campaignsCollection } from "../models/campaign.js";
import { contributionsCollection } from "../models/contribution.js";

const DAY_MS = 24 * 60 * 60 * 1000;

export function createAnalyticsRouter(auth: Auth) {
  const router = Router();
  const authGuard = requireAuth(auth);

  router.get("/", authGuard, async (req, res) => {
    if (req.user!.role !== "admin") {
      throw new ApiError(403, "Admin access required");
    }

    const db = await getDb();
    const campaigns = campaignsCollection(db);
    const contributions = contributionsCollection(db);
    const now = new Date();
    const endingSoonCutoff = new Date(now.getTime() + 7 * DAY_MS);
    const thirtyDaysAgo = new Date(now.getTime() - 30 * DAY_MS);

    const allCampaigns = await campaigns.find({}).toArray();

    const totalCampaigns = allCampaigns.length;
    const activeCampaigns = allCampaigns.filter((c) => c.deadline >= now).length;
    const endingSoonCount = allCampaigns.filter(
      (c) => c.deadline >= now && c.deadline <= endingSoonCutoff,
    ).length;
    const fullyFundedCount = allCampaigns.filter((c) => c.raisedAmount >= c.goal).length;
    const totalRaised = allCampaigns.reduce((sum, c) => sum + c.raisedAmount, 0);
    const totalGoal = allCampaigns.reduce((sum, c) => sum + c.goal, 0);
    const avgCompletionPct =
      totalCampaigns > 0
        ? Math.round(
            (allCampaigns.reduce((sum, c) => sum + Math.min(1, c.raisedAmount / c.goal), 0) /
              totalCampaigns) *
              100,
          )
        : 0;

    const donorTotals = await contributions
      .aggregate<{ _id: string; total: number }>([
        { $group: { _id: "$supporterId", total: { $sum: "$amount" } } },
      ])
      .toArray();
    const totalDonors = donorTotals.length;
    const totalContributionsCount = await contributions.countDocuments();
    const totalContributionAmount = donorTotals.reduce((sum, d) => sum + d.total, 0);
    const avgGift =
      totalContributionsCount > 0
        ? Math.round(totalContributionAmount / totalContributionsCount)
        : 0;

    const raisedByCategoryAgg = await campaigns
      .aggregate<{ _id: string; raised: number; goal: number; count: number }>([
        {
          $group: {
            _id: "$category",
            raised: { $sum: "$raisedAmount" },
            goal: { $sum: "$goal" },
            count: { $sum: 1 },
          },
        },
        { $sort: { raised: -1 } },
      ])
      .toArray();

    const raisedOverTimeAgg = await contributions
      .aggregate<{ _id: string; amount: number }>([
        { $match: { createdAt: { $gte: thirtyDaysAgo } } },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
            amount: { $sum: "$amount" },
          },
        },
        { $sort: { _id: 1 } },
      ])
      .toArray();

    const topCampaigns = [...allCampaigns]
      .sort((a, b) => b.raisedAmount - a.raisedAmount)
      .slice(0, 6);

    res.json({
      success: true,
      data: {
        summary: {
          totalCampaigns,
          activeCampaigns,
          endingSoonCount,
          fullyFundedCount,
          totalRaised,
          totalGoal,
          avgCompletionPct,
          totalDonors,
          totalContributionsCount,
          avgGift,
        },
        raisedByCategory: raisedByCategoryAgg.map((r) => ({
          category: r._id,
          raised: r.raised,
          goal: r.goal,
          count: r.count,
        })),
        raisedOverTime: raisedOverTimeAgg.map((r) => ({ date: r._id, amount: r.amount })),
        topCampaigns,
      },
    });
  });

  return router;
}
