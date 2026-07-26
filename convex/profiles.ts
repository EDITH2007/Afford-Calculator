import { getAuthUserId } from "@convex-dev/auth/server";
import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

/**
 * Retrieves the current user's financial profile.
 */
export const getProfile = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      return null;
    }
    return await ctx.db
      .query("profiles")
      .withIndex("by_userId", (q) => q.eq("userId", userId))
      .unique();
  },
});

/**
 * Creates or updates the user's financial profile.
 */
export const upsertProfile = mutation({
  args: {
    monthlyIncome: v.number(),
    monthlyFixedExpenses: v.number(),
    currentSavings: v.number(),
    hoursWorkedPerWeek: v.optional(v.number()),
    monthlyExpensesBreakdown: v.optional(
      v.array(
        v.object({
          category: v.string(),
          amount: v.number(),
        })
      )
    ),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      throw new Error("Unauthorized: Please sign in.");
    }

    const existing = await ctx.db
      .query("profiles")
      .withIndex("by_userId", (q) => q.eq("userId", userId))
      .unique();

    const profileData = {
      userId,
      monthlyIncome: args.monthlyIncome,
      monthlyFixedExpenses: args.monthlyFixedExpenses,
      currentSavings: args.currentSavings,
      hoursWorkedPerWeek: args.hoursWorkedPerWeek,
      monthlyExpensesBreakdown: args.monthlyExpensesBreakdown,
      updatedAt: Date.now(),
    };

    if (existing) {
      await ctx.db.replace(existing._id, profileData);
      return existing._id;
    } else {
      return await ctx.db.insert("profiles", profileData);
    }
  },
});
