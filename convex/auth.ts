import Google from "@auth/core/providers/google";
import { Password } from "@convex-dev/auth/providers/Password";
import { convexAuth } from "@convex-dev/auth/server";

export const { auth, signIn, signOut, store } = convexAuth({
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    }),
    Password,
  ],
  callbacks: {
    async afterUserCreatedOrUpdated(ctx, args) {
      if (args.existingUserId) return;
      
      // Initialize profiles row with sensible defaults on first signup/login
      await ctx.db.insert("profiles", {
        userId: args.userId,
        monthlyIncome: 5000,
        monthlyFixedExpenses: 2500,
        currentSavings: 10000,
        updatedAt: Date.now(),
      });
    },
  },
});
