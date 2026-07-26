"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useMutation } from "convex/react";
import { useAuthActions } from "@convex-dev/auth/react";
import { api } from "../../../convex/_generated/api";
import { Id } from "../../../convex/_generated/dataModel";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  Loader2,
  LogOut,
  TrendingUp,
  Coins,
  DollarSign,
  Briefcase,
  History,
  Lock,
  PlusCircle,
  PiggyBank,
  CheckCircle,
  RefreshCw,
  Wallet,
  Settings,
  X,
  Trash2,
  Calendar
} from "lucide-react";
import { GlassCard } from "@/components/ui/GlassCard";
import { InteractiveCalculator } from "@/components/InteractiveCalculator";
import { AnimatedNumber } from "@/components/AnimatedNumber";
import { getNetHourlyWage } from "@/lib/finance";

// Sub-component for individual vault lock counts
function LockCard({
  lock,
  currencySymbol,
  onResolve,
}: {
  lock: {
    _id: Id<"vault_locks">;
    unlocksAt: number;
    itemName: string;
    itemPrice: number;
  };
  currencySymbol: string;
  onResolve: (lockId: Id<"vault_locks">) => Promise<void>;
}) {
  const [timeLeft, setTimeLeft] = useState(lock.unlocksAt - Date.now());
  const [isResolving, setIsResolving] = useState(false);

  useEffect(() => {
    // Immediate tick
    setTimeLeft(lock.unlocksAt - Date.now());
    
    const timer = setInterval(() => {
      const remaining = lock.unlocksAt - Date.now();
      setTimeLeft(remaining);
      if (remaining <= 0) {
        clearInterval(timer);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [lock.unlocksAt]);

  const isUnlocked = timeLeft <= 0;

  const formatTime = (ms: number) => {
    if (ms <= 0) return "Ready";
    const sec = Math.floor(ms / 1000);
    const d = Math.floor(sec / (24 * 3600));
    const h = Math.floor((sec % (24 * 3600)) / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;

    if (d > 0) return `${d}d ${h}h ${m}m`;
    return `${h}h ${m}m ${s}s`;
  };

  const handleConfirm = async () => {
    setIsResolving(true);
    try {
      await onResolve(lock._id);
    } catch (e) {
      console.error(e);
    } finally {
      setIsResolving(false);
    }
  };

  return (
    <GlassCard className="p-4 border-white/8 relative overflow-hidden bg-white/[0.01]" glowColor={isUnlocked ? "emerald" : "rose"} hoverEffect={false}>
      {isUnlocked && (
        <div className="absolute inset-0 bg-emerald-500/[0.02] pointer-events-none" />
      )}
      <div className="flex justify-between items-start gap-4">
        <div>
          <h4 className="font-bold text-base text-white font-grotesk">{lock.itemName}</h4>
          <span className="text-xs text-muted-foreground font-mono mt-0.5 block">
            Original price: {currencySymbol}{lock.itemPrice}
          </span>
        </div>
        <span className={`text-[9px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full ${
          isUnlocked ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" : "bg-rose-500/10 text-rose-400 border border-rose-500/20 animate-pulse"
        }`}>
          {isUnlocked ? "Unlocked" : "Cooldown Active"}
        </span>
      </div>

      <div className="mt-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pt-3 border-t border-white/5">
        <div>
          <span className="text-[9px] uppercase font-bold text-muted-foreground tracking-wider block font-grotesk">
            Time Left
          </span>
          <span className={`text-lg font-black font-mono tracking-tighter ${isUnlocked ? "text-emerald-400" : "text-rose-400"}`}>
            {formatTime(timeLeft)}
          </span>
        </div>

        {isUnlocked ? (
          <button
            onClick={handleConfirm}
            disabled={isResolving}
            className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-800 text-white rounded-lg py-1.5 px-3 text-xs font-bold transition font-grotesk flex items-center justify-center gap-1 shadow-[0_2px_8px_rgba(16,185,129,0.3)]"
          >
            {isResolving ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <>
                <CheckCircle className="w-3.5 h-3.5" /> Affirm Purchase
              </>
            )}
          </button>
        ) : (
          <div className="text-[10px] text-muted-foreground text-right leading-tight max-w-[170px] font-grotesk">
            Unlock date: {new Date(lock.unlocksAt).toLocaleDateString()} at {new Date(lock.unlocksAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </div>
        )}
      </div>
    </GlassCard>
  );
}

const profileSchema = z.object({
  monthlyIncome: z.coerce.number().min(1, { message: "Income must be at least 1" }),
  monthlyFixedExpenses: z.coerce.number().min(0, { message: "Expenses must be 0 or more" }),
  currentSavings: z.coerce.number().min(0, { message: "Savings must be 0 or more" }),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: "$",
  EUR: "€",
  GBP: "£",
  INR: "₹",
  CAD: "CA$",
  AUD: "A$",
};

export default function Dashboard() {
  const profile = useQuery(api.profiles.getProfile);
  const user = useQuery(api.users.currentUser);
  const upsertProfile = useMutation(api.profiles.upsertProfile);
  const updateCurrency = useMutation(api.users.updateCurrency);
  const { signOut } = useAuthActions();
  const router = useRouter();

  // Queries for Phase 7 features
  const locks = useQuery(api.vault.getLocks);
  const wishlist = useQuery(api.savedItems.getItems);
  const calculations = useQuery(api.calculations.getCalculations);

  // Mutations for Phase 7 features
  const resolveLock = useMutation(api.vault.resolveLock);
  const deleteWishlistItem = useMutation(api.savedItems.deleteItem);

  const [isOnboardingLoading, setIsOnboardingLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<"calculator" | "vault" | "wishlist">("calculator");
  const [showEditProfileModal, setShowEditProfileModal] = useState(false);

  useEffect(() => {
    if (user === null) {
      router.push("/login");
    }
  }, [user, router]);

  // Onboarding / Profile Form
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      monthlyIncome: 5000,
      monthlyFixedExpenses: 2500,
      currentSavings: 10000,
    },
  });

  // Sync profile data to form when retrieved
  useEffect(() => {
    if (profile) {
      reset({
        monthlyIncome: profile.monthlyIncome,
        monthlyFixedExpenses: profile.monthlyFixedExpenses,
        currentSavings: profile.currentSavings,
      });
    }
  }, [profile, reset]);

  const handleOnboarding = async (data: ProfileFormValues) => {
    setIsOnboardingLoading(true);
    try {
      await upsertProfile({
        monthlyIncome: data.monthlyIncome,
        monthlyFixedExpenses: data.monthlyFixedExpenses,
        currentSavings: data.currentSavings,
      });
      // Set default currency if not set
      if (user && !user.currency) {
        await updateCurrency({ currency: "USD" });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsOnboardingLoading(false);
    }
  };

  if (profile === undefined || user === undefined) {
    return (
      <div className="min-h-screen bg-[#0B0D12] text-white flex flex-col relative bg-noise">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-purple-900/5 blur-[120px] pointer-events-none" />
        
        {/* Nav Skeleton */}
        <nav className="glass-panel border-b border-white/5 px-6 py-4 sticky top-0 z-50">
          <div className="max-w-7xl mx-auto flex items-center justify-between animate-pulse">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-white/5" />
              <div className="h-4 bg-white/5 rounded w-32" />
            </div>
            <div className="flex items-center gap-3">
              <div className="w-16 h-6 rounded bg-white/5" />
              <div className="w-8 h-8 rounded-lg bg-white/5" />
            </div>
          </div>
        </nav>

        {/* Dashboard Skeleton Grid */}
        <div className="max-w-7xl mx-auto w-full px-6 py-8 flex-grow space-y-8 z-10">
          <div className="grid md:grid-cols-4 gap-4 animate-pulse">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="p-5 border border-white/5 bg-white/[0.01] rounded-2xl flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-white/5" />
                <div className="space-y-2 flex-grow">
                  <div className="h-3 bg-white/5 rounded w-16" />
                  <div className="h-5 bg-white/5 rounded w-24" />
                </div>
              </div>
            ))}
          </div>

          <div className="grid lg:grid-cols-12 gap-8">
            <div className="lg:col-span-5 space-y-6">
              <div className="p-6 border border-white/5 bg-white/[0.01] rounded-2xl h-[400px] animate-pulse" />
            </div>
            <div className="lg:col-span-7 space-y-6">
              <div className="p-6 border border-white/5 bg-white/[0.01] rounded-2xl h-[400px] animate-pulse" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  const currencySymbol = CURRENCY_SYMBOLS[user?.currency || "USD"] || "$";

  // RENDER ONBOARDING
  if (profile === null) {
    return (
      <main className="min-h-screen bg-black text-white flex items-center justify-center p-6 relative overflow-hidden">
        <div className="absolute top-[-20%] left-[-10%] w-[55%] h-[55%] rounded-full bg-purple-900/10 blur-[130px] pointer-events-none" />
        
        <GlassCard className="w-full max-w-xl mx-auto" glowColor="purple" hoverEffect={false}>
          <div className="text-center mb-8">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-purple-600 to-amber-500 flex items-center justify-center font-bold text-2xl mx-auto mb-4 shadow-[0_0_20px_rgba(139,92,246,0.4)]">
              $
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-white">
              Initialize Your Financial Profile
            </h1>
            <p className="text-sm text-muted-foreground mt-2 max-w-md mx-auto">
              We need a few baseline figures to convert purchase prices into the hours of life they cost.
            </p>
          </div>

          <form onSubmit={handleSubmit(handleOnboarding)} className="space-y-5">
            <div>
              <label htmlFor="onboard-monthlyIncome" className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                Net Monthly Take-Home Pay
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground font-semibold text-sm">
                  {currencySymbol}
                </span>
                <input
                  id="onboard-monthlyIncome"
                  {...register("monthlyIncome")}
                  type="number"
                  placeholder="5000"
                  className="w-full bg-black/40 border border-white/10 rounded-lg py-2.5 pl-8 pr-4 text-sm focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition"
                />
              </div>
              {errors.monthlyIncome && (
                <p className="text-xs text-rose-400 mt-1">{errors.monthlyIncome.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="onboard-monthlyFixedExpenses" className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                Monthly Fixed Expenses (Rent, Bills, Food)
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground font-semibold text-sm">
                  {currencySymbol}
                </span>
                <input
                  id="onboard-monthlyFixedExpenses"
                  {...register("monthlyFixedExpenses")}
                  type="number"
                  placeholder="2500"
                  className="w-full bg-black/40 border border-white/10 rounded-lg py-2.5 pl-8 pr-4 text-sm focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition"
                />
              </div>
              {errors.monthlyFixedExpenses && (
                <p className="text-xs text-rose-400 mt-1">{errors.monthlyFixedExpenses.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="onboard-currentSavings" className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                Total Current Savings (Cash & Liquid Assets)
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground font-semibold text-sm">
                  {currencySymbol}
                </span>
                <input
                  id="onboard-currentSavings"
                  {...register("currentSavings")}
                  type="number"
                  placeholder="10000"
                  className="w-full bg-black/40 border border-white/10 rounded-lg py-2.5 pl-8 pr-4 text-sm focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition"
                />
              </div>
              {errors.currentSavings && (
                <p className="text-xs text-rose-400 mt-1">{errors.currentSavings.message}</p>
              )}
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={isOnboardingLoading}
                className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 disabled:from-purple-800 disabled:to-indigo-800 text-white rounded-lg py-3 text-sm font-semibold flex items-center justify-center gap-2 transition-all shadow-[0_4px_20px_0_rgba(139,92,246,0.3)]"
              >
                {isOnboardingLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  "Create Financial Profile"
                )}
              </button>
            </div>
          </form>
        </GlassCard>
      </main>
    );
  }

  const hourlyWage = getNetHourlyWage(
    profile.monthlyIncome,
    profile.monthlyFixedExpenses,
    profile.hoursWorkedPerWeek || 40
  );

  // MAIN DASHBOARD RENDERING
  return (
    <main className="min-h-screen animated-bg text-white flex flex-col justify-between relative bg-noise">
      {/* Background blobs */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-purple-900/5 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-amber-900/5 blur-[120px] pointer-events-none" />

      {/* Nav */}
      <nav className="glass-panel border-b border-white/5 px-6 py-4 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-purple-600 to-amber-500 flex items-center justify-center font-bold text-sm">
              $
            </div>
            <span className="font-extrabold text-md tracking-tight">Can I Afford This?</span>
          </div>

          <div className="flex items-center gap-6">
            <div className="hidden sm:flex gap-6 text-sm">
              <button
                onClick={() => setActiveTab("calculator")}
                className={`font-semibold transition ${activeTab === "calculator" ? "text-purple-400" : "text-muted-foreground hover:text-white"}`}
              >
                Calculator
              </button>
              <button
                onClick={() => setActiveTab("vault")}
                className={`font-semibold transition ${activeTab === "vault" ? "text-purple-400" : "text-muted-foreground hover:text-white"}`}
              >
                Cooling-Off Vault
              </button>
              <button
                onClick={() => setActiveTab("wishlist")}
                className={`font-semibold transition ${activeTab === "wishlist" ? "text-purple-400" : "text-muted-foreground hover:text-white"}`}
              >
                Wishlist
              </button>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-muted-foreground">
                Hi, {user?.name || "User"}
              </span>
              <button
                onClick={() => setShowEditProfileModal(true)}
                className="p-2 rounded-lg bg-white/5 border border-white/10 text-muted-foreground hover:text-white hover:bg-white/10 transition"
                title="Edit Financial Profile"
              >
                <Settings className="w-4 h-4" />
              </button>
              <button
                onClick={() => signOut()}
                className="p-2 rounded-lg bg-white/5 border border-white/10 text-muted-foreground hover:text-white hover:bg-white/10 transition"
                title="Sign Out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content Grid */}
      <div className="max-w-7xl mx-auto w-full px-6 py-8 flex-grow space-y-8 z-10">
        {/* Profile Statistics Header Card */}
        <div className="grid md:grid-cols-4 gap-4">
          <GlassCard className="p-5 flex items-center gap-4 border-white/8 bg-white/[0.01]" hoverEffect={false}>
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
              <Wallet className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-muted-foreground font-semibold font-grotesk">Total Savings</p>
              <h4 className="text-xl font-bold font-grotesk">
                {currencySymbol}
                <AnimatedNumber value={profile.currentSavings} format={true} />
              </h4>
            </div>
          </GlassCard>

          <GlassCard className="p-5 flex items-center gap-4 border-white/8 bg-white/[0.01]" hoverEffect={false}>
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <Briefcase className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-muted-foreground font-semibold font-grotesk">Monthly Income</p>
              <h4 className="text-xl font-bold font-grotesk">
                {currencySymbol}
                <AnimatedNumber value={profile.monthlyIncome} format={true} />
              </h4>
            </div>
          </GlassCard>

          <GlassCard className="p-5 flex items-center gap-4 border-white/8 bg-white/[0.01]" hoverEffect={false}>
            <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400">
              <Coins className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-muted-foreground font-semibold font-grotesk">Fixed Expenses</p>
              <h4 className="text-xl font-bold font-grotesk">
                {currencySymbol}
                <AnimatedNumber value={profile.monthlyFixedExpenses} format={true} />
              </h4>
            </div>
          </GlassCard>

          <GlassCard className="p-5 flex items-center gap-4 border-white/8 bg-white/[0.01] animate-pulse-glow" hoverEffect={false} style={{ "--glow": "rgba(108,92,231,0.2)" } as React.CSSProperties}>
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-muted-foreground font-semibold font-grotesk">Net Hourly Wage</p>
              <h4 className="text-xl font-bold text-gradient-neutral font-grotesk">
                {currencySymbol}
                <AnimatedNumber value={hourlyWage} precision={2} />
                <span className="text-xs text-muted-foreground font-normal">/hr</span>
              </h4>
            </div>
          </GlassCard>
        </div>

        {/* Tab navigation for mobile */}
        <div className="flex sm:hidden border border-white/10 rounded-lg p-1 bg-white/5">
          <button
            onClick={() => setActiveTab("calculator")}
            className={`flex-1 text-center py-2 text-xs font-semibold rounded-md transition ${activeTab === "calculator" ? "bg-purple-600 text-white" : "text-muted-foreground"}`}
          >
            Calculator
          </button>
          <button
            onClick={() => setActiveTab("vault")}
            className={`flex-1 text-center py-2 text-xs font-semibold rounded-md transition ${activeTab === "vault" ? "bg-purple-600 text-white" : "text-muted-foreground"}`}
          >
            Vault
          </button>
          <button
            onClick={() => setActiveTab("wishlist")}
            className={`flex-1 text-center py-2 text-xs font-semibold rounded-md transition ${activeTab === "wishlist" ? "bg-purple-600 text-white" : "text-muted-foreground"}`}
          >
            Wishlist
          </button>
        </div>

        {/* Active Tab Screen */}
        <div className="transition-all duration-300">
          {activeTab === "calculator" && (
            <InteractiveCalculator
              profile={profile}
              currencySymbol={currencySymbol}
            />
          )}

          {activeTab === "vault" && (
            <GlassCard glowColor="rose" hoverEffect={false}>
              <div className="flex items-center gap-2 mb-6">
                <Lock className="w-5 h-5 text-rose-400" />
                <h3 className="text-xl font-bold text-white">Cooling-Off Vault Locks</h3>
              </div>
              <p className="text-sm text-muted-foreground mb-6 font-grotesk leading-relaxed">
                Locks represent impulse items that you have committed to delay purchasing for a cooling-off duration.
              </p>

              {locks === undefined ? (
                <div className="grid md:grid-cols-2 gap-4">
                  {Array.from({ length: 2 }).map((_, idx) => (
                    <div key={idx} className="p-4 border border-white/5 bg-white/[0.01] rounded-xl h-24 animate-pulse flex flex-col justify-between">
                      <div className="h-4 bg-white/5 rounded w-1/3" />
                      <div className="h-3 bg-white/5 rounded w-1/2" />
                    </div>
                  ))}
                </div>
              ) : locks.filter((l) => !l.resolved).length === 0 ? (
                <div className="text-center py-12 border border-dashed border-white/10 rounded-xl bg-white/[0.01]">
                  <Lock className="w-8 h-8 text-muted-foreground mx-auto mb-2 opacity-40 animate-pulse" />
                  <p className="text-sm text-muted-foreground font-semibold">Your Vault is empty.</p>
                  <p className="text-xs text-muted-foreground mt-1 max-w-xs mx-auto font-grotesk">
                    Impulse items above your vault threshold will recommend cooling-off locks here.
                  </p>
                </div>
              ) : (
                <div className="grid md:grid-cols-2 gap-4">
                  {locks
                    .filter((l) => !l.resolved)
                    .map((lock) => (
                      <LockCard
                        key={lock._id}
                        lock={lock}
                        currencySymbol={currencySymbol}
                        onResolve={async (lockId) => {
                          await resolveLock({ lockId });
                        }}
                      />
                    ))}
                </div>
              )}

              {locks && locks.filter((l) => l.resolved).length > 0 && (
                <div className="mt-8 pt-8 border-t border-white/5">
                  <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-4 font-grotesk">
                    Completed Cooldowns (Affirmed)
                  </h4>
                  <div className="grid md:grid-cols-2 gap-4">
                    {locks
                      .filter((l) => l.resolved)
                      .map((lock) => (
                        <GlassCard
                          key={lock._id}
                          className="p-4 border-white/5 bg-white/[0.01] opacity-75"
                          glowColor="emerald"
                          hoverEffect={false}
                        >
                          <div className="flex justify-between items-start gap-4">
                            <div>
                              <h5 className="font-bold text-sm text-white/90 font-grotesk">{lock.itemName}</h5>
                              <span className="text-xs text-muted-foreground font-mono">
                                Price: {currencySymbol}{lock.itemPrice}
                              </span>
                            </div>
                            <span className="text-[9px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                              Affirmed
                            </span>
                          </div>
                        </GlassCard>
                      ))}
                  </div>
                </div>
              )}
            </GlassCard>
          )}

          {activeTab === "wishlist" && (
            <div className="grid lg:grid-cols-12 gap-8">
              {/* Column 1: Active Wishlist */}
              <div className="lg:col-span-5 space-y-6">
                <GlassCard glowColor="emerald" hoverEffect={false}>
                  <div className="flex items-center gap-2 mb-6">
                    <PiggyBank className="w-5 h-5 text-emerald-400" />
                    <h3 className="text-xl font-bold text-white">Active Wishlist</h3>
                  </div>

                  {wishlist === undefined ? (
                    <div className="space-y-3">
                      {Array.from({ length: 3 }).map((_, idx) => (
                        <div key={idx} className="p-3 border border-white/5 bg-white/[0.01] rounded-xl h-12 animate-pulse flex items-center justify-between">
                          <div className="h-3 bg-white/5 rounded w-1/3" />
                          <div className="h-3 bg-white/5 rounded w-8" />
                        </div>
                      ))}
                    </div>
                  ) : wishlist.length === 0 ? (
                    <div className="text-center py-12 border border-dashed border-white/10 rounded-xl bg-white/[0.01]">
                      <PiggyBank className="w-8 h-8 text-muted-foreground mx-auto mb-2 opacity-40" />
                      <p className="text-sm text-muted-foreground font-semibold">Your Wishlist is empty.</p>
                      <p className="text-xs text-muted-foreground mt-1 max-w-xs mx-auto font-grotesk">
                        Save items from the calculator to track them on your wishlist here.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {wishlist.map((item) => (
                        <div
                          key={item._id}
                          className="p-3 bg-white/[0.02] border border-white/5 hover:border-white/10 rounded-xl flex items-center justify-between transition"
                        >
                          <div>
                            <span className="font-semibold text-white font-grotesk text-sm">{item.name}</span>
                            <span className="text-xs text-emerald-400 font-mono font-bold block">
                              {currencySymbol}{item.price}
                            </span>
                          </div>
                          <button
                            onClick={async () => {
                              await deleteWishlistItem({ itemId: item._id });
                            }}
                            className="p-1.5 bg-rose-500/10 border border-rose-500/20 hover:bg-rose-500/20 text-rose-400 rounded-lg transition"
                            title="Remove from Wishlist"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </GlassCard>
              </div>

              {/* Column 2: Verdict History Audit Trail */}
              <div className="lg:col-span-7 space-y-6">
                <GlassCard glowColor="purple" hoverEffect={false}>
                  <div className="flex items-center gap-2 mb-6">
                    <History className="w-5 h-5 text-purple-400" />
                    <h3 className="text-xl font-bold text-white">Calculation History</h3>
                  </div>

                  {calculations === undefined ? (
                    <div className="space-y-4">
                      {Array.from({ length: 3 }).map((_, idx) => (
                        <div key={idx} className="p-3.5 border border-white/5 bg-white/[0.01] rounded-xl h-14 animate-pulse flex items-center justify-between">
                          <div className="space-y-2 flex-grow">
                            <div className="h-3.5 bg-white/5 rounded w-1/4" />
                            <div className="h-2.5 bg-white/5 rounded w-1/3" />
                          </div>
                          <div className="h-5 bg-white/5 rounded w-12" />
                        </div>
                      ))}
                    </div>
                  ) : calculations.length === 0 ? (
                    <div className="text-center py-12 border border-dashed border-white/10 rounded-xl bg-white/[0.01]">
                      <History className="w-8 h-8 text-muted-foreground mx-auto mb-2 opacity-40" />
                      <p className="text-sm text-muted-foreground font-semibold">No history items.</p>
                      <p className="text-xs text-muted-foreground mt-1 max-w-xs mx-auto font-grotesk">
                        Complete calculations to see your audit history trail here.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4 max-h-[500px] overflow-y-auto pr-1 no-scrollbar">
                      {calculations.map((calc) => (
                        <div
                          key={calc._id}
                          className="p-3.5 bg-white/[0.02] border border-white/5 hover:border-white/10 rounded-xl transition flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-sm text-white font-grotesk">{calc.itemName}</span>
                              <span className={`text-[9px] uppercase font-black tracking-wider px-2 py-0.5 rounded ${
                                calc.verdict === "guilt-free"
                                  ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                                  : calc.verdict === "save-up"
                                    ? "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                                    : "bg-rose-500/10 text-rose-400 border border-rose-500/20"
                              }`}>
                                {calc.verdict === "save-up" ? "caution" : calc.verdict}
                              </span>
                            </div>
                            <div className="text-[10px] text-muted-foreground flex items-center gap-3 font-grotesk">
                              <span className="flex items-center gap-1 font-mono">
                                Price: {currencySymbol}{calc.itemPrice}
                              </span>
                              <span>•</span>
                              <span className="flex items-center gap-1">
                                {calc.hoursRequired.toFixed(1)} hours required
                              </span>
                            </div>
                          </div>
                          <div className="text-right text-[10px] text-muted-foreground font-mono flex sm:flex-col items-center sm:items-end justify-between sm:justify-start gap-1">
                            <span className="sm:hidden text-muted-foreground">Checked:</span>
                            <span className="flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              {new Date(calc.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </GlassCard>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Edit Profile Modal */}
      {showEditProfileModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <GlassCard className="w-full max-w-md border-white/10 relative overflow-hidden" glowColor="purple" hoverEffect={false}>
            <button
              onClick={() => setShowEditProfileModal(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg bg-white/5 border border-white/10 text-muted-foreground hover:text-white transition"
            >
              <X className="w-4 h-4" />
            </button>
            
            <div className="text-center mb-6">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-purple-600 to-amber-500 flex items-center justify-center font-bold text-xl mx-auto mb-3 shadow-[0_0_15px_rgba(139,92,246,0.3)]">
                $
              </div>
              <h2 className="text-2xl font-extrabold tracking-tight text-white">
                Update Profile
              </h2>
              <p className="text-xs text-muted-foreground mt-1 max-w-xs mx-auto">
                Adjust your baseline finances to recalculate worked hours and opportunity costs.
              </p>
            </div>

            <form onSubmit={handleSubmit(async (data) => {
              setIsOnboardingLoading(true);
              try {
                await upsertProfile({
                  monthlyIncome: data.monthlyIncome,
                  monthlyFixedExpenses: data.monthlyFixedExpenses,
                  currentSavings: data.currentSavings,
                });
                setShowEditProfileModal(false);
              } catch (err) {
                console.error(err);
              } finally {
                setIsOnboardingLoading(false);
              }
            })} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
                  Net Monthly Take-Home Pay
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground font-semibold text-sm">
                    {currencySymbol}
                  </span>
                  <input
                    {...register("monthlyIncome")}
                    type="number"
                    placeholder="5000"
                    className="w-full bg-black/40 border border-white/10 rounded-lg py-2 pl-8 pr-4 text-sm focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition"
                  />
                </div>
                {errors.monthlyIncome && (
                  <p className="text-[11px] text-rose-400 mt-1">{errors.monthlyIncome.message}</p>
                )}
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
                  Monthly Fixed Expenses
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground font-semibold text-sm">
                    {currencySymbol}
                  </span>
                  <input
                    {...register("monthlyFixedExpenses")}
                    type="number"
                    placeholder="2500"
                    className="w-full bg-black/40 border border-white/10 rounded-lg py-2 pl-8 pr-4 text-sm focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition"
                  />
                </div>
                {errors.monthlyFixedExpenses && (
                  <p className="text-[11px] text-rose-400 mt-1">{errors.monthlyFixedExpenses.message}</p>
                )}
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
                  Total Current Savings
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground font-semibold text-sm">
                    {currencySymbol}
                  </span>
                  <input
                    {...register("currentSavings")}
                    type="number"
                    placeholder="10000"
                    className="w-full bg-black/40 border border-white/10 rounded-lg py-2 pl-8 pr-4 text-sm focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition"
                  />
                </div>
                {errors.currentSavings && (
                  <p className="text-[11px] text-rose-400 mt-1">{errors.currentSavings.message}</p>
                )}
              </div>

              <div className="pt-2 flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowEditProfileModal(false)}
                  className="flex-1 bg-white/5 hover:bg-white/10 border border-white/10 text-white rounded-lg py-2.5 text-sm font-semibold transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isOnboardingLoading}
                  className="flex-1 bg-purple-600 hover:bg-purple-700 disabled:bg-purple-800 disabled:cursor-not-allowed text-white rounded-lg py-2.5 text-sm font-semibold flex items-center justify-center gap-2 transition-all shadow-[0_4px_20px_0_rgba(139,92,246,0.3)]"
                >
                  {isOnboardingLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    "Save Changes"
                  )}
                </button>
              </div>
            </form>
          </GlassCard>
        </div>
      )}

      {/* Footer */}
      <footer className="max-w-7xl mx-auto w-full px-6 py-6 border-t border-white/5 text-center text-xs text-muted-foreground z-10">
        <p>© {new Date().getFullYear()} Can I Afford This? — Build with emotional clarity.</p>
      </footer>
    </main>
  );
}
