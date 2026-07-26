"use client";

import React, { useState, useEffect, useMemo, useDeferredValue } from "react";
import { useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  Loader2,
  Lock,
  PlusCircle,
  Save,
  ShieldAlert,
  Trash2,
  Plus,
  Coins,
  ChevronDown,
  ChevronUp
} from "lucide-react";
import { GlassCard } from "./ui/GlassCard";
import {
  getNetHourlyWage,
  getHoursRequired,
  getDaysRequired,
  getVerdict,
  getVerdictState,
  getEmergencyBufferStatus,
  VerdictState
} from "@/lib/finance";
import { SweatEquitySlider } from "./SweatEquitySlider";
import { ThreeVisual } from "./ThreeVisual";
import { HeroResult } from "./HeroResult";
import { HabitEquivalents } from "./HabitEquivalents";
import { InvestmentChart } from "./InvestmentChart";

const calculatorSchema = z.object({
  itemName: z.string().min(1, { message: "Item name is required" }),
  itemPrice: z.coerce.number().min(1, { message: "Price must be at least 1" }),
  hasOngoingCost: z.boolean().default(false),
  ongoingMonthlyCost: z.coerce.number().min(0).default(0),
  monthlyIncome: z.coerce.number().min(1, { message: "Income must be at least 1" }),
  monthlyFixedExpenses: z.coerce.number().min(0, { message: "Expenses must be 0 or more" }),
  hoursWorkedPerWeek: z.coerce.number().min(1, { message: "Hours/week must be at least 1" }),
  currentSavings: z.coerce.number().min(0, { message: "Savings must be 0 or more" }),
  happinessScore: z.coerce.number().min(1).max(10).default(5),
});

type CalculatorFormValues = z.infer<typeof calculatorSchema>;

interface InteractiveCalculatorProps {
  profile: {
    monthlyIncome: number;
    monthlyFixedExpenses: number;
    currentSavings: number;
    hoursWorkedPerWeek?: number;
  };
  currencySymbol: string;
}

export function InteractiveCalculator({ profile, currencySymbol }: InteractiveCalculatorProps) {
  const saveCalculation = useMutation(api.calculations.saveCalculation);
  const upsertProfile = useMutation(api.profiles.upsertProfile);
  const lockItem = useMutation(api.vault.lockItem);
  const saveWishlistItem = useMutation(api.savedItems.saveItem);

  const [isSaving, setIsSaving] = useState(false);
  const [isLocking, setIsLocking] = useState(false);
  const [isWishlisting, setIsWishlisting] = useState(false);
  const [lockDuration, setLockDuration] = useState(3);
  const [showLockModal, setShowLockModal] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [justWishlisted, setJustWishlisted] = useState(false);

  // Toggle for financial profile inputs visibility
  const [showProfileInputs, setShowProfileInputs] = useState(false);

  // Trade-in items state
  const [tradeIns, setTradeIns] = useState<{ id: string; name: string; value: number }[]>([]);

  // Sweat Equity Slider value
  const [sweatAdjustment, setSweatAdjustment] = useState<number>(0);
  const [isDragging, setIsDragging] = useState(false);

  // Vault Impulse threshold loaded and saved to localStorage
  const [vaultThreshold, setVaultThreshold] = useState<number>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("vault_threshold");
      return saved ? Number(saved) : 100;
    }
    return 100;
  });

  useEffect(() => {
    localStorage.setItem("vault_threshold", String(vaultThreshold));
  }, [vaultThreshold]);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<CalculatorFormValues>({
    resolver: zodResolver(calculatorSchema),
    defaultValues: {
      itemName: "Premium Headphones",
      itemPrice: 350,
      hasOngoingCost: false,
      ongoingMonthlyCost: 0,
      monthlyIncome: profile.monthlyIncome,
      monthlyFixedExpenses: profile.monthlyFixedExpenses,
      hoursWorkedPerWeek: profile.hoursWorkedPerWeek || 40,
      currentSavings: profile.currentSavings,
      happinessScore: 7,
    },
  });

  // Sync profile details if changed externally
  useEffect(() => {
    if (profile) {
      setValue("monthlyIncome", profile.monthlyIncome);
      setValue("monthlyFixedExpenses", profile.monthlyFixedExpenses);
      setValue("hoursWorkedPerWeek", profile.hoursWorkedPerWeek || 40);
      setValue("currentSavings", profile.currentSavings);
    }
  }, [profile, setValue]);

  // Form watchers for live calculations
  const itemName = watch("itemName");
  const itemPrice = watch("itemPrice") || 0;
  const hasOngoingCost = watch("hasOngoingCost");
  const ongoingMonthlyCost = hasOngoingCost ? (watch("ongoingMonthlyCost") || 0) : 0;
  const monthlyIncome = watch("monthlyIncome") || 0;
  const monthlyFixedExpenses = watch("monthlyFixedExpenses") || 0;
  const hoursWorkedPerWeek = watch("hoursWorkedPerWeek") || 40;
  const currentSavings = watch("currentSavings") || 0;
  const happinessScore = watch("happinessScore") || 5;

  // Trade-in helpers
  const addTradeIn = () => {
    setTradeIns((prev) => [...prev, { id: crypto.randomUUID(), name: "", value: 0 }]);
  };

  const removeTradeIn = (id: string) => {
    setTradeIns((prev) => prev.filter((item) => item.id !== id));
  };

  const updateTradeIn = (id: string, name: string, value: number) => {
    setTradeIns((prev) =>
      prev.map((item) => (item.id === id ? { ...item, name, value } : item))
    );
  };

  const totalTradeInValue = useMemo(() => {
    return tradeIns.reduce((sum, item) => sum + (Number(item.value) || 0), 0);
  }, [tradeIns]);

  const netPrice = useMemo(() => {
    return Math.max(0, itemPrice - totalTradeInValue);
  }, [itemPrice, totalTradeInValue]);

  // Adjustments based on Sweat Equity Slider
  const adjustedExpenses = useMemo(() => {
    if (sweatAdjustment < 0) {
      const cutPercentage = Math.abs(sweatAdjustment) / 100;
      // Cut up to 50% of fixed expenses
      return Math.max(0, monthlyFixedExpenses - cutPercentage * 0.5 * monthlyFixedExpenses);
    }
    return monthlyFixedExpenses;
  }, [sweatAdjustment, monthlyFixedExpenses]);

  const adjustedHoursWorkedPerWeek = useMemo(() => {
    if (sweatAdjustment > 0) {
      const extraHours = (sweatAdjustment / 100) * 20; // up to 20 extra hours per week
      return hoursWorkedPerWeek + extraHours;
    }
    return hoursWorkedPerWeek;
  }, [sweatAdjustment, hoursWorkedPerWeek]);

  const baselineNetHourlyWage = useMemo(() => {
    return getNetHourlyWage(monthlyIncome, monthlyFixedExpenses, hoursWorkedPerWeek);
  }, [monthlyIncome, monthlyFixedExpenses, hoursWorkedPerWeek]);

  const adjustedIncome = useMemo(() => {
    if (sweatAdjustment > 0) {
      const extraHours = (sweatAdjustment / 100) * 20;
      const extraMonthlyHours = (extraHours * 52) / 12;
      const extraIncome = extraMonthlyHours * baselineNetHourlyWage;
      return monthlyIncome + extraIncome;
    }
    return monthlyIncome;
  }, [sweatAdjustment, monthlyIncome, baselineNetHourlyWage]);

  // Recalculate financial outcomes based on adjusted values
  const adjustedHourlyWage = useMemo(() => {
    return getNetHourlyWage(adjustedIncome, adjustedExpenses, adjustedHoursWorkedPerWeek);
  }, [adjustedIncome, adjustedExpenses, adjustedHoursWorkedPerWeek]);

  const adjustedHoursRequired = useMemo(() => {
    return getHoursRequired(netPrice, adjustedHourlyWage);
  }, [netPrice, adjustedHourlyWage]);

  const adjustedDaysRequired = useMemo(() => {
    return getDaysRequired(netPrice, adjustedHourlyWage, adjustedHoursWorkedPerWeek);
  }, [netPrice, adjustedHourlyWage, adjustedHoursWorkedPerWeek]);

  // We set standard weekly disposable time to 15 hours
  const weeklyDisposableHours = 15;

  const adjustedVerdictState = useMemo(() => {
    return getVerdictState(adjustedHoursRequired, weeklyDisposableHours, currentSavings, netPrice);
  }, [adjustedHoursRequired, weeklyDisposableHours, currentSavings, netPrice]);

  const adjustedVerdict = useMemo(() => {
    return adjustedVerdictState.status;
  }, [adjustedVerdictState]);

  const bufferStatus = useMemo(() => {
    return getEmergencyBufferStatus(currentSavings, monthlyFixedExpenses, netPrice);
  }, [currentSavings, monthlyFixedExpenses, netPrice]);

  // Deferred values to yield/split renders during drags
  const deferredVerdictState = useDeferredValue(adjustedVerdictState);
  const deferredNetPrice = useDeferredValue(netPrice);
  const deferredHoursRequired = useDeferredValue(adjustedHoursRequired);
  const deferredHoursWorkedPerWeek = useDeferredValue(adjustedHoursWorkedPerWeek);
  const deferredDaysRequired = useDeferredValue(adjustedDaysRequired);

  const handleSave = async (data: CalculatorFormValues) => {
    setIsSaving(true);
    setJustSaved(false);
    try {
      // 1. Sync updated financial inputs to profiles in database
      await upsertProfile({
        monthlyIncome: data.monthlyIncome,
        monthlyFixedExpenses: data.monthlyFixedExpenses,
        currentSavings: data.currentSavings,
        hoursWorkedPerWeek: data.hoursWorkedPerWeek,
      });

      // 2. Save the calculation
      await saveCalculation({
        itemName: data.itemName,
        itemPrice: data.itemPrice,
        ongoingMonthlyCost: data.hasOngoingCost ? data.ongoingMonthlyCost : 0,
        tradeInValue: totalTradeInValue,
        happinessScore: data.happinessScore,
      });
      setJustSaved(true);
      setTimeout(() => setJustSaved(false), 3000);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleWishlist = async () => {
    const name = itemName || "Unnamed Item";
    if (netPrice <= 0) return;
    setIsWishlisting(true);
    setJustWishlisted(false);
    try {
      await saveWishlistItem({
        name,
        price: netPrice,
        category: "Wishlist",
      });
      setJustWishlisted(true);
      setTimeout(() => setJustWishlisted(false), 3000);
    } catch (err) {
      console.error(err);
    } finally {
      setIsWishlisting(false);
    }
  };

  const handleVaultLock = async () => {
    setIsLocking(true);
    try {
      // 1. Sync profile settings
      await upsertProfile({
        monthlyIncome,
        monthlyFixedExpenses,
        currentSavings,
        hoursWorkedPerWeek,
      });

      // 2. Save calculation
      const saved = await saveCalculation({
        itemName: itemName || "Impulse Item",
        itemPrice,
        ongoingMonthlyCost,
        tradeInValue: totalTradeInValue,
        happinessScore: 5,
      });
      
      // 3. Lock calculation
      await lockItem({
        calculationId: saved.calculationId,
        durationDays: lockDuration,
      });
      
      setShowLockModal(false);
      alert(`Successfully locked "${itemName}" in the vault for ${lockDuration} days!`);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLocking(false);
    }
  };

  return (
    <div className="grid lg:grid-cols-12 gap-8">
      {/* Config Panel */}
      <div className="lg:col-span-5 space-y-6">
        <GlassCard glowColor="purple" hoverEffect={false}>
          <form onSubmit={handleSubmit(handleSave)} className="space-y-4">
            
            {/* Purchase Item Configuration */}
            <div>
              <label htmlFor="calc-itemName" className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                Item Name / Purchase Goal
              </label>
              <input
                id="calc-itemName"
                {...register("itemName")}
                type="text"
                placeholder="e.g. iPhone 16 Pro"
                className="w-full bg-black/45 border border-white/10 rounded-lg py-2 px-3 text-sm focus:outline-none focus:border-purple-500 text-white font-grotesk"
              />
              {errors.itemName && (
                <p className="text-xs text-rose-400 mt-1">{errors.itemName.message}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="calc-itemPrice" className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                  Retail Price
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm font-semibold">
                    {currencySymbol}
                  </span>
                  <input
                    id="calc-itemPrice"
                    {...register("itemPrice")}
                    type="number"
                    placeholder="999"
                    className="w-full bg-black/45 border border-white/10 rounded-lg py-2 pl-8 pr-3 text-sm focus:outline-none focus:border-purple-500 text-white font-mono"
                  />
                </div>
                {errors.itemPrice && (
                  <p className="text-xs text-rose-400 mt-1">{errors.itemPrice.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="calc-happinessScore" className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                  Happiness (1-10)
                </label>
                <input
                  id="calc-happinessScore"
                  {...register("happinessScore")}
                  type="range"
                  min="1"
                  max="10"
                  className="w-full h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-purple-500 mt-3"
                />
              </div>
            </div>

            {/* Toggleable Ongoing Costs */}
            <div className="border-t border-white/5 pt-3">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  {...register("hasOngoingCost")}
                  className="w-4 h-4 rounded border-white/10 bg-black/45 text-purple-600 focus:ring-0 focus:ring-offset-0 cursor-pointer"
                />
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Has Ongoing Monthly Subscription/Cost?
                </span>
              </label>

              {hasOngoingCost && (
                <div className="mt-3 space-y-3">
                  <label htmlFor="calc-ongoingMonthlyCost" className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                    Ongoing Monthly Cost
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm font-semibold">
                      {currencySymbol}
                    </span>
                    <input
                      id="calc-ongoingMonthlyCost"
                      {...register("ongoingMonthlyCost")}
                      type="number"
                      placeholder="15"
                      className="w-full bg-black/45 border border-white/10 rounded-lg py-2 pl-8 pr-3 text-sm focus:outline-none focus:border-purple-500 text-white font-mono"
                    />
                  </div>
                  {ongoingMonthlyCost > 0 && (
                    <div className="bg-rose-500/5 border border-rose-500/10 rounded-lg p-3 space-y-2 animate-pulse-glow" style={{ "--glow": "rgba(239,68,68,0.05)" } as React.CSSProperties}>
                      <span className="text-[10px] uppercase font-bold text-rose-400 tracking-wider block">
                        Subscription Trap Forecast
                      </span>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div>
                          <span className="text-muted-foreground block text-[10px]">1-Year True Cost:</span>
                          <span className="text-white font-bold font-mono">
                            {currencySymbol}{(itemPrice + (ongoingMonthlyCost * 12)).toLocaleString()}
                          </span>
                        </div>
                        <div>
                          <span className="text-muted-foreground block text-[10px]">3-Year True Cost:</span>
                          <span className="text-white font-bold font-mono">
                            {currencySymbol}{(itemPrice + (ongoingMonthlyCost * 36)).toLocaleString()}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Live Trade-In Items */}
            <div className="border-t border-white/5 pt-3">
              <div className="flex justify-between items-center mb-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Optional Trade-In Items
                </span>
                <button
                  type="button"
                  onClick={addTradeIn}
                  className="text-xs font-bold text-purple-400 hover:text-purple-300 flex items-center gap-1 transition"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Row
                </button>
              </div>

              {tradeIns.length > 0 && (
                <div className="space-y-2 mb-3">
                  {tradeIns.map((item) => (
                    <div key={item.id} className="flex gap-2 items-center">
                      <label htmlFor={`calc-tradein-name-${item.id}`} className="sr-only">
                        Trade-in Item Name
                      </label>
                      <input
                        id={`calc-tradein-name-${item.id}`}
                        type="text"
                        placeholder="Item name"
                        value={item.name}
                        onChange={(e) => updateTradeIn(item.id, e.target.value, item.value)}
                        className="flex-grow bg-black/45 border border-white/10 rounded-lg py-1.5 px-3 text-xs focus:outline-none focus:border-purple-500 text-white"
                      />
                      <div className="relative w-28">
                        <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground text-xs font-semibold">
                          {currencySymbol}
                        </span>
                        <label htmlFor={`calc-tradein-val-${item.id}`} className="sr-only">
                          Trade-in Item Value
                        </label>
                        <input
                          id={`calc-tradein-val-${item.id}`}
                          type="number"
                          placeholder="Value"
                          value={item.value || ""}
                          onChange={(e) => updateTradeIn(item.id, item.name, Number(e.target.value))}
                          className="w-full bg-black/45 border border-white/10 rounded-lg py-1.5 pl-6 pr-3 text-xs focus:outline-none focus:border-purple-500 text-white font-mono"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => removeTradeIn(item.id)}
                        className="p-1.5 bg-rose-500/10 border border-rose-500/20 hover:bg-rose-500/20 text-rose-400 rounded-lg transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}

                  <div className="flex justify-between items-center text-[10px] text-muted-foreground uppercase font-bold tracking-wider font-grotesk bg-white/[0.02] border border-white/5 rounded-lg p-2 mt-2">
                    <span>Total Discount: {currencySymbol}{totalTradeInValue}</span>
                    <span className="text-[#22E5A0]">Net Price: {currencySymbol}{netPrice}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Editable Profile Inputs (Collapsible) */}
            <div className="border-t border-white/5 pt-3">
              <button
                type="button"
                onClick={() => setShowProfileInputs(!showProfileInputs)}
                className="w-full flex justify-between items-center text-xs font-semibold uppercase tracking-wider text-muted-foreground hover:text-white transition"
              >
                <span>Edit Profile Parameters</span>
                {showProfileInputs ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>

              {showProfileInputs && (
                <div className="space-y-3 mt-3">
                  <div>
                    <label htmlFor="calc-monthlyIncome" className="block text-[10px] font-semibold text-muted-foreground mb-1">
                      Monthly Take-Home Pay
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-xs font-semibold">
                        {currencySymbol}
                      </span>
                      <input
                        id="calc-monthlyIncome"
                        {...register("monthlyIncome")}
                        type="number"
                        className="w-full bg-black/45 border border-white/10 rounded-lg py-1.5 pl-7 pr-3 text-xs focus:outline-none focus:border-purple-500 text-white font-mono"
                      />
                    </div>
                    {errors.monthlyIncome && (
                      <p className="text-[10px] text-rose-400 mt-1">{errors.monthlyIncome.message}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="calc-monthlyFixedExpenses" className="block text-[10px] font-semibold text-muted-foreground mb-1">
                      Monthly Fixed Expenses
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-xs font-semibold">
                        {currencySymbol}
                      </span>
                      <input
                        id="calc-monthlyFixedExpenses"
                        {...register("monthlyFixedExpenses")}
                        type="number"
                        className="w-full bg-black/45 border border-white/10 rounded-lg py-1.5 pl-7 pr-3 text-xs focus:outline-none focus:border-purple-500 text-white font-mono"
                      />
                    </div>
                    {errors.monthlyFixedExpenses && (
                      <p className="text-[10px] text-rose-400 mt-1">{errors.monthlyFixedExpenses.message}</p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label htmlFor="calc-hoursWorkedPerWeek" className="block text-[10px] font-semibold text-muted-foreground mb-1">
                        Work Hours / Week
                      </label>
                      <input
                        id="calc-hoursWorkedPerWeek"
                        {...register("hoursWorkedPerWeek")}
                        type="number"
                        className="w-full bg-black/45 border border-white/10 rounded-lg py-1.5 px-3 text-xs focus:outline-none focus:border-purple-500 text-white font-mono"
                      />
                      {errors.hoursWorkedPerWeek && (
                        <p className="text-[10px] text-rose-400 mt-1">{errors.hoursWorkedPerWeek.message}</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="calc-currentSavings" className="block text-[10px] font-semibold text-muted-foreground mb-1">
                        Liquid Savings
                      </label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-xs font-semibold">
                          {currencySymbol}
                        </span>
                        <input
                          id="calc-currentSavings"
                          {...register("currentSavings")}
                          type="number"
                          className="w-full bg-black/45 border border-white/10 rounded-lg py-1.5 pl-7 pr-3 text-xs focus:outline-none focus:border-purple-500 text-white font-mono"
                        />
                      </div>
                      {errors.currentSavings && (
                        <p className="text-[10px] text-rose-400 mt-1">{errors.currentSavings.message}</p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="calc-vaultThreshold" className="block text-[10px] font-semibold text-muted-foreground mb-1">
                        Vault Threshold
                      </label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-xs font-semibold">
                          {currencySymbol}
                        </span>
                        <input
                          id="calc-vaultThreshold"
                          type="number"
                          value={vaultThreshold}
                          onChange={(e) => setVaultThreshold(Number(e.target.value) || 0)}
                          className="w-full bg-black/45 border border-white/10 rounded-lg py-1.5 pl-7 pr-3 text-xs focus:outline-none focus:border-purple-500 text-white font-mono"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Quick Actions Row */}
            <div className="grid grid-cols-2 gap-3 pt-3 border-t border-white/5">
              <button
                type="button"
                onClick={handleWishlist}
                disabled={isWishlisting || isSaving || netPrice <= 0}
                className="bg-white/5 border border-white/10 hover:bg-white/10 disabled:bg-white/[0.02] disabled:cursor-not-allowed text-white rounded-lg py-2 text-xs font-semibold flex items-center justify-center gap-1.5 transition"
              >
                {isWishlisting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : justWishlisted ? (
                  "Wishlisted!"
                ) : (
                  <>
                    <Coins className="w-3.5 h-3.5" /> Wishlist
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setShowLockModal(true)}
                disabled={isSaving || netPrice <= 0}
                className="bg-rose-500/10 border border-rose-500/20 hover:bg-rose-500/20 disabled:bg-rose-500/[0.02] disabled:cursor-not-allowed text-rose-300 rounded-lg py-2 text-xs font-semibold flex items-center justify-center gap-1.5 transition"
              >
                <Lock className="w-3.5 h-3.5" /> Lock in Vault
              </button>
            </div>

            <button
              type="submit"
              disabled={isSaving || netPrice <= 0}
              className="w-full bg-purple-600 hover:bg-purple-700 disabled:bg-purple-800 disabled:cursor-not-allowed text-white rounded-lg py-2.5 text-sm font-semibold flex items-center justify-center gap-2 transition shadow-[0_4px_15px_rgba(139,92,246,0.3)] mt-2"
            >
              {isSaving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : justSaved ? (
                "Saved to History!"
              ) : (
                <>
                  <Save className="w-4 h-4" /> Save Calculation
                </>
              )}
            </button>
          </form>
        </GlassCard>

        {/* Sweat Equity Slider component */}
        {netPrice > 0 && (
          <SweatEquitySlider
            value={sweatAdjustment}
            onChange={setSweatAdjustment}
            onDragStart={() => setIsDragging(true)}
            onDragEnd={() => setIsDragging(false)}
            fixedExpenses={monthlyFixedExpenses}
            hoursWorkedPerWeek={hoursWorkedPerWeek}
            netHourlyWage={baselineNetHourlyWage}
            currencySymbol={currencySymbol}
          />
        )}
      </div>

      {/* Visualizers and Results Column */}
      <div className="lg:col-span-7 space-y-6">
        
        {/* R3F 3D Canvas */}
        {deferredNetPrice > 0 && (
          <ThreeVisual
            verdict={deferredVerdictState}
            price={deferredNetPrice}
            hoursRequired={deferredHoursRequired}
            hoursWorked={deferredHoursWorkedPerWeek}
            isDragging={isDragging}
          />
        )}

        {/* Emergency Buffer Warning Banner */}
        {netPrice > 0 && !bufferStatus.isSafe && (
          <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-4 flex gap-3 items-start animate-pulse-glow" style={{ "--glow": "rgba(245,158,11,0.15)" } as React.CSSProperties}>
            <ShieldAlert className="w-5 h-5 text-amber-400 mt-0.5 flex-shrink-0" />
            <div className="text-xs font-grotesk space-y-1">
              <h5 className="font-bold text-white uppercase tracking-wider">Emergency Buffer Alert</h5>
              <p className="text-muted-foreground leading-relaxed">
                {bufferStatus.message} Buying this item will compromise your recommended 3-month savings buffer.
              </p>
            </div>
          </div>
        )}

        {/* Cooling-Off Vault Trigger Recommendation Alert */}
        {netPrice > 0 && adjustedVerdict === "danger" && netPrice >= vaultThreshold && (
          <div
            className="bg-rose-500/10 border border-rose-500/20 rounded-xl p-4 flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center animate-pulse-glow"
            style={{ "--glow": "rgba(239,68,68,0.15)" } as React.CSSProperties}
          >
            <div className="space-y-1">
              <h5 className="font-bold text-white uppercase tracking-wider text-xs flex items-center gap-1.5 font-grotesk">
                <Lock className="w-4 h-4 text-rose-400" />
                Cooling-Off Cooldown Recommended
              </h5>
              <p className="text-xs text-muted-foreground max-w-md font-grotesk leading-relaxed">
                This item is in the **Danger Zone** and costs more than your impulse threshold ({currencySymbol}{vaultThreshold}). We highly recommend locking it in your vault to delay this purchase.
              </p>
            </div>
            <div className="flex gap-2 w-full sm:w-auto">
              <button
                type="button"
                onClick={async () => {
                  setIsLocking(true);
                  try {
                    await upsertProfile({
                      monthlyIncome,
                      monthlyFixedExpenses,
                      currentSavings,
                      hoursWorkedPerWeek,
                    });
                    const saved = await saveCalculation({
                      itemName: itemName || "Impulse Item",
                      itemPrice,
                      ongoingMonthlyCost,
                      tradeInValue: totalTradeInValue,
                      happinessScore,
                    });
                    await lockItem({
                      calculationId: saved.calculationId,
                      durationDays: 2, // 2 days = 48 hours
                    });
                    alert(`Successfully locked "${itemName || "Impulse Item"}" in the vault for a 48-hour cooldown!`);
                  } catch (err) {
                    console.error(err);
                  } finally {
                    setIsLocking(false);
                  }
                }}
                disabled={isLocking}
                className="flex-1 sm:flex-none bg-rose-600 hover:bg-rose-700 disabled:bg-rose-800 text-white rounded-lg py-2 px-3 text-xs font-bold transition whitespace-nowrap font-grotesk shadow-[0_2px_8px_rgba(239,68,68,0.3)]"
              >
                Lock for 48h
              </button>
              <button
                type="button"
                onClick={async () => {
                  setIsLocking(true);
                  try {
                    await upsertProfile({
                      monthlyIncome,
                      monthlyFixedExpenses,
                      currentSavings,
                      hoursWorkedPerWeek,
                    });
                    const saved = await saveCalculation({
                      itemName: itemName || "Impulse Item",
                      itemPrice,
                      ongoingMonthlyCost,
                      tradeInValue: totalTradeInValue,
                      happinessScore,
                    });
                    await lockItem({
                      calculationId: saved.calculationId,
                      durationDays: 7, // 7 days
                    });
                    alert(`Successfully locked "${itemName || "Impulse Item"}" in the vault for a 7-day cooldown!`);
                  } catch (err) {
                    console.error(err);
                  } finally {
                    setIsLocking(false);
                  }
                }}
                disabled={isLocking}
                className="flex-1 sm:flex-none bg-rose-950/40 border border-rose-500/30 hover:bg-rose-900/60 disabled:bg-rose-900/10 text-rose-300 rounded-lg py-2 px-3 text-xs font-bold transition whitespace-nowrap font-grotesk"
              >
                Lock for 7d
              </button>
            </div>
          </div>
        )}

        {/* Hero result displays */}
        {deferredNetPrice > 0 && (
          <HeroResult
            hoursRequired={deferredHoursRequired}
            daysRequired={deferredDaysRequired}
            verdict={deferredVerdictState}
            currencySymbol={currencySymbol}
          />
        )}

        {/* Investment opportunity cost */}
        {deferredNetPrice > 0 && (
          <InvestmentChart itemPrice={deferredNetPrice} currencySymbol={currencySymbol} />
        )}

        {/* Habit tradeoff equivalents */}
        {deferredNetPrice > 0 && (
          <HabitEquivalents itemPrice={deferredNetPrice} />
        )}
      </div>

      {/* Vault lock cooling off duration Modal */}
      {showLockModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 backdrop-blur-sm">
          <GlassCard className="w-full max-w-sm mx-auto" glowColor="rose" hoverEffect={false}>
            <h4 className="text-lg font-bold text-white mb-2 flex items-center gap-2">
              <Lock className="w-5 h-5 text-rose-400" />
              Lock Impulse Purchase
            </h4>
            <p className="text-xs text-muted-foreground mb-4">
              Pledge to delay this purchase. The item will be locked in your cooling-off vault.
            </p>

            <label className="block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">
              Vault Cooldown Period
            </label>
            <select
              value={lockDuration}
              onChange={(e) => setLockDuration(Number(e.target.value))}
              className="w-full bg-black border border-white/10 rounded-lg py-2 px-3 text-sm focus:outline-none focus:border-rose-500 text-white mb-4"
            >
              <option value={1}>1 Day (Minor impulse)</option>
              <option value={3}>3 Days (Recommended cooling-off)</option>
              <option value={7}>7 Days (Significant impulse)</option>
              <option value={14}>14 Days (Large splurge)</option>
              <option value={30}>30 Days (Complete financial detox)</option>
            </select>

            <div className="flex gap-3 justify-end">
              <button
                type="button"
                onClick={() => setShowLockModal(false)}
                className="bg-white/5 hover:bg-white/10 text-white rounded-lg py-2 px-4 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleVaultLock}
                disabled={isLocking}
                className="bg-rose-600 hover:bg-rose-700 text-white rounded-lg py-2 px-4 text-xs font-semibold flex items-center gap-1.5"
              >
                {isLocking && <Loader2 className="w-3 animate-spin" />}
                Confirm Lock
              </button>
            </div>
          </GlassCard>
        </div>
      )}
    </div>
  );
}

export default InteractiveCalculator;
