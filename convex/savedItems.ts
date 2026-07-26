import { getAuthUserId } from "@convex-dev/auth/server";
import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

/**
 * Retrieves the current user's saved items (wishlist/history).
 */
export const getItems = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      return [];
    }
    return await ctx.db
      .query("saved_items")
      .withIndex("by_userId", (q) => q.eq("userId", userId))
      .order("desc")
      .take(100);
  },
});

/**
 * Saves an item to the wishlist.
 */
export const saveItem = mutation({
  args: {
    name: v.string(),
    price: v.number(),
    category: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      throw new Error("Unauthorized: Please sign in.");
    }

    return await ctx.db.insert("saved_items", {
      userId,
      name: args.name,
      price: args.price,
      category: args.category,
      createdAt: Date.now(),
    });
  },
});

/**
 * Removes an item from the wishlist.
 */
export const deleteItem = mutation({
  args: {
    itemId: v.id("saved_items"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      throw new Error("Unauthorized: Please sign in.");
    }

    const item = await ctx.db.get(args.itemId);
    if (!item || item.userId !== userId) {
      throw new Error("Item not found or access denied.");
    }

    await ctx.db.delete(args.itemId);
    return args.itemId;
  },
});
