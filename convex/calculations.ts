import { getAuthUserId } from "@convex-dev/auth/server";
import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { calculateAffordability } from "../src/lib/finance";

/**
 * Retrieves calculations for the current user, limited to the most recent 100 entries.
 */
export const getCalculations = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      return [];
    }
    return await ctx.db
      .query("calculations")
      .withIndex("by_userId", (q) => q.eq("userId", userId))
      .order("desc")
      .take(100);
  },
});

/**
 * Validates and saves a new financial trade-off calculation.
 * Ensures the profile data is loaded and run through the canonical finance model.
 */
export const saveCalculation = mutation({
  args: {
    itemName: v.string(),
    itemPrice: v.number(),
    ongoingMonthlyCost: v.optional(v.number()),
    tradeInValue: v.optional(v.number()),
    happinessScore: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      throw new Error("Unauthorized: Please sign in.");
    }

    // Load the user's financial profile
    const profile = await ctx.db
      .query("profiles")
      .withIndex("by_userId", (q) => q.eq("userId", userId))
      .unique();

    if (!profile) {
      throw new Error("Please complete your financial profile first.");
    }

    // Perform calculations on the server side using the finance library
    const results = calculateAffordability({
      itemPrice: args.itemPrice,
      tradeInValue: args.tradeInValue ?? 0,
      ongoingMonthlyCost: args.ongoingMonthlyCost ?? 0,
      monthlyIncome: profile.monthlyIncome,
      monthlyFixedExpenses: profile.monthlyFixedExpenses,
      currentSavings: profile.currentSavings,
    });

    const calculationId = await ctx.db.insert("calculations", {
      userId,
      itemName: args.itemName,
      itemPrice: args.itemPrice,
      ongoingMonthlyCost: args.ongoingMonthlyCost,
      tradeInValue: args.tradeInValue,
      netHourlyWage: results.netHourlyWage,
      hoursRequired: results.hoursRequired,
      daysRequired: results.daysRequired,
      verdict: results.verdict,
      happinessScore: args.happinessScore,
      createdAt: Date.now(),
    });

    return {
      calculationId,
      ...results,
    };
  },
});
