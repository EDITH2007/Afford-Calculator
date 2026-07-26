import { authTables } from "@convex-dev/auth/server";
import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  ...authTables,
  users: defineTable({
    name: v.optional(v.string()),
    image: v.optional(v.string()),
    email: v.optional(v.string()),
    emailVerificationTime: v.optional(v.number()),
    phone: v.optional(v.string()),
    phoneVerificationTime: v.optional(v.number()),
    isAnonymous: v.optional(v.boolean()),
    currency: v.optional(v.string()), // "USD", "INR", "EUR", etc.
    createdAt: v.optional(v.number()), // timestamp
  }),
  profiles: defineTable({
    userId: v.id("users"),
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
    updatedAt: v.number(),
  }).index("by_userId", ["userId"]),

  calculations: defineTable({
    userId: v.id("users"),
    itemName: v.string(),
    itemPrice: v.number(),
    ongoingMonthlyCost: v.optional(v.number()),
    tradeInValue: v.optional(v.number()),
    netHourlyWage: v.number(),
    hoursRequired: v.number(),
    daysRequired: v.number(),
    verdict: v.union(v.literal("guilt-free"), v.literal("save-up"), v.literal("danger")),
    happinessScore: v.optional(v.number()),
    createdAt: v.number(),
  }).index("by_userId", ["userId"]),

  vault_locks: defineTable({
    userId: v.id("users"),
    calculationId: v.id("calculations"),
    unlocksAt: v.number(), // timestamp when lock resolves
    durationChosen: v.number(), // duration in seconds/ms
    resolved: v.boolean(), // whether lock resolved or bypassed
  }).index("by_userId", ["userId"]),

  saved_items: defineTable({
    userId: v.id("users"),
    name: v.string(),
    price: v.number(),
    category: v.string(),
    createdAt: v.number(),
  }).index("by_userId", ["userId"]),
});
