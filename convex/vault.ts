import { getAuthUserId } from "@convex-dev/auth/server";
import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

/**
 * Retrieves the current user's vault locks, hydrated with calculations details.
 */
export const getLocks = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      return [];
    }
    const locks = await ctx.db
      .query("vault_locks")
      .withIndex("by_userId", (q) => q.eq("userId", userId))
      .order("desc")
      .take(100);

    const hydrated = [];
    for (const lock of locks) {
      const calc = await ctx.db.get(lock.calculationId);
      hydrated.push({
        ...lock,
        itemName: calc?.itemName ?? "Unknown Item",
        itemPrice: calc?.itemPrice ?? 0,
        verdict: calc?.verdict ?? "danger",
      });
    }
    return hydrated;
  },
});

/**
 * Creates a lock on a calculated item, indicating a commitment to delay the purchase.
 */
export const lockItem = mutation({
  args: {
    calculationId: v.id("calculations"),
    durationDays: v.number(), // cooldown period in days
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      throw new Error("Unauthorized: Please sign in.");
    }

    const calc = await ctx.db.get(args.calculationId);
    if (!calc || calc.userId !== userId) {
      throw new Error("Calculation not found or access denied.");
    }

    const durationChosen = args.durationDays * 24 * 60 * 60 * 1000; // to milliseconds
    const unlocksAt = Date.now() + durationChosen;

    return await ctx.db.insert("vault_locks", {
      userId,
      calculationId: args.calculationId,
      unlocksAt,
      durationChosen,
      resolved: false,
    });
  },
});

/**
 * Marks a lock-up period as resolved.
 */
export const resolveLock = mutation({
  args: {
    lockId: v.id("vault_locks"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      throw new Error("Unauthorized: Please sign in.");
    }

    const lock = await ctx.db.get(args.lockId);
    if (!lock || lock.userId !== userId) {
      throw new Error("Lock not found or access denied.");
    }

    await ctx.db.patch(args.lockId, {
      resolved: true,
    });

    return await ctx.db.get(args.lockId);
  },
});
