/**
 * Core financial calculation helper functions for "Can I Afford This?"
 */

export interface AffordabilityInput {
  itemPrice: number;
  tradeInValue?: number;
  ongoingMonthlyCost?: number;
  monthlyIncome: number;
  monthlyFixedExpenses: number;
  currentSavings: number;
}

export type VerdictStatus = "guilt-free" | "save-up" | "danger";

export interface GuiltFreeVerdict {
  status: "guilt-free";
  color: string;
  badgeClass: string;
  recommendation: string;
}

export interface SaveUpVerdict {
  status: "save-up";
  color: string;
  badgeClass: string;
  recommendation: string;
  weeksToSave: number;
}

export interface DangerVerdict {
  status: "danger";
  color: string;
  badgeClass: string;
  recommendation: string;
  shortfall: number;
  reason: "insufficient-income" | "price-exceeds-savings" | "savings-depleted";
}

export type VerdictState = GuiltFreeVerdict | SaveUpVerdict | DangerVerdict;

export interface AffordabilityResult {
  netPrice: number;
  disposableMonthlyIncome: number;
  netHourlyWage: number;
  hoursRequired: number;
  daysRequired: number;
  verdict: VerdictStatus;
  verdictState: VerdictState;
  monthlyInvestmentLoss: number; // monthly ongoing cost if any
  opportunityCost5Years: number;
  opportunityCost10Years: number;
  opportunityCost30Years: number;
}

const WORK_HOURS_PER_MONTH = 160; // 8 hours/day * 5 days/week * 4 weeks
const ANNUAL_INVESTMENT_RETURN = 0.08; // 8% annual return (historical stock market average)

/**
 * Calculates net hourly wage based on disposable monthly income
 */
export function calculateNetHourlyWage(monthlyIncome: number, monthlyFixedExpenses: number): number {
  const disposable = monthlyIncome - monthlyFixedExpenses;
  if (disposable <= 0) return 0;
  return disposable / WORK_HOURS_PER_MONTH;
}

/**
 * Calculates compound interest opportunity cost
 */
export function calculateOpportunityCost(
  principal: number,
  monthlyContribution: number,
  years: number,
  annualRate: number = ANNUAL_INVESTMENT_RETURN
): number {
  const months = years * 12;
  const monthlyRate = annualRate / 12;
  
  // Future value of principal: P * (1 + r)^n
  const fvPrincipal = principal * Math.pow(1 + monthlyRate, months);
  
  // Future value of annuity (monthly contributions): PMT * [((1 + r)^n - 1) / r]
  let fvAnnuity = 0;
  if (monthlyContribution > 0 && monthlyRate > 0) {
    fvAnnuity = monthlyContribution * ((Math.pow(1 + monthlyRate, months) - 1) / monthlyRate);
  }
  
  return fvPrincipal + fvAnnuity;
}

/**
 * Computes complete affordability results based on profile and item pricing
 */
export function calculateAffordability(input: AffordabilityInput): AffordabilityResult {
  const {
    itemPrice,
    tradeInValue = 0,
    ongoingMonthlyCost = 0,
    monthlyIncome,
    monthlyFixedExpenses,
    currentSavings,
  } = input;

  const netPrice = Math.max(0, itemPrice - tradeInValue);
  const disposableMonthlyIncome = Math.max(0, monthlyIncome - monthlyFixedExpenses);
  const netHourlyWage = calculateNetHourlyWage(monthlyIncome, monthlyFixedExpenses);

  // If there's no net hourly wage, they can't afford anything (income <= fixed expenses)
  const hoursRequired = netHourlyWage > 0 ? netPrice / netHourlyWage : Infinity;
  
  // Days required to save up the net price (using full disposable income)
  const dailyDisposable = disposableMonthlyIncome / 30;
  const daysRequired = dailyDisposable > 0 ? netPrice / dailyDisposable : Infinity;

  // Let's determine the verdict
  let verdict: "guilt-free" | "save-up" | "danger" = "danger";

  if (disposableMonthlyIncome <= 0 || netPrice > currentSavings) {
    // If no savings left or expense is larger than total savings, it's immediately DANGER
    verdict = "danger";
  } else {
    // Check for guilt-free
    // 1. Net price is <= 10% of current savings
    // 2. Net hours worked required is less than or equal to 8 hours (1 workday)
    // 3. Ongoing monthly cost is <= 5% of monthly disposable income
    const isPriceTiny = netPrice <= currentSavings * 0.1;
    const isHoursTiny = hoursRequired <= 8;
    const isOngoingTiny = ongoingMonthlyCost <= disposableMonthlyIncome * 0.05;

    if (isPriceTiny && isHoursTiny && isOngoingTiny) {
      verdict = "guilt-free";
    } else {
      // Check for save-up
      // 1. Net price is <= 40% of current savings
      // 2. Ongoing monthly cost is <= 15% of monthly disposable income
      // 3. Days required to save up is <= 90 days (3 months)
      const isPriceReasonable = netPrice <= currentSavings * 0.4;
      const isOngoingReasonable = ongoingMonthlyCost <= disposableMonthlyIncome * 0.15;
      const isDaysReasonable = daysRequired <= 90;

      if (isPriceReasonable && isOngoingReasonable && isDaysReasonable) {
        verdict = "save-up";
      } else {
        verdict = "danger";
      }
    }
  }

  // Opportunity cost projections (5, 10, 30 years)
  const opportunityCost5Years = calculateOpportunityCost(netPrice, ongoingMonthlyCost, 5);
  const opportunityCost10Years = calculateOpportunityCost(netPrice, ongoingMonthlyCost, 10);
  const opportunityCost30Years = calculateOpportunityCost(netPrice, ongoingMonthlyCost, 30);

  // We use standard weekly disposable time to 15 hours for getVerdictState
  const weeklyDisposableHours = 15;
  const verdictState = getVerdictState(hoursRequired, weeklyDisposableHours, currentSavings, netPrice);

  return {
    netPrice,
    disposableMonthlyIncome,
    netHourlyWage,
    hoursRequired: isFinite(hoursRequired) ? Number(hoursRequired.toFixed(1)) : 9999,
    daysRequired: isFinite(daysRequired) ? Math.ceil(daysRequired) : 9999,
    verdict,
    verdictState,
    monthlyInvestmentLoss: ongoingMonthlyCost,
    opportunityCost5Years: Math.round(opportunityCost5Years),
    opportunityCost10Years: Math.round(opportunityCost10Years),
    opportunityCost30Years: Math.round(opportunityCost30Years),
  };
}

/**
 * Projects year-by-year investment values for chart plotting
 */
export function getInvestmentProjectionData(
  principal: number,
  monthlyContribution: number,
  maxYears: number = 20,
  annualRate: number = ANNUAL_INVESTMENT_RETURN
) {
  const data = [];
  for (let year = 0; year <= maxYears; year++) {
    const projectedValue = calculateOpportunityCost(principal, monthlyContribution, year, annualRate);
    const totalInvested = principal + (monthlyContribution * year * 12);
    
    data.push({
      year,
      "Future Value": Math.round(projectedValue),
      "Total Cash Invested": Math.round(totalInvested),
      "Interest Earned": Math.round(Math.max(0, projectedValue - totalInvested)),
    });
  }
  return data;
}

export interface HabitCostItem {
  name: string;
  cost: number;
  frequency: "daily" | "weekly" | "monthly" | "yearly";
}

export const DEFAULT_HABIT_COSTS: HabitCostItem[] = [
  { name: "coffees", cost: 5, frequency: "daily" },
  { name: "streaming subscriptions", cost: 15, frequency: "monthly" },
  { name: "gym memberships", cost: 50, frequency: "monthly" },
  { name: "weekly takeout meals", cost: 60, frequency: "weekly" },
  { name: "annual tech upgrades", cost: 1000, frequency: "yearly" },
];

export interface EmergencyBufferStatus {
  isSafe: boolean;
  postPurchaseSavings: number;
  requiredBuffer: number;
  message: string;
}

export interface TrueCostOfOwnershipResult {
  totalCostForYears: number;
  oneYearTotal: number;
  threeYearTotal: number;
}

export interface InvestmentProjectionItem {
  year: number;
  futureValue: number;
  totalInvested: number;
  interestEarned: number;
}

/**
 * Calculates net hourly wage based on disposable monthly income and weekly work hours.
 * Formula: monthlyHours = (hoursWorkedPerWeek * 52) / 12
 * Guarded against division by zero (hours worked <= 0) and negative disposable income.
 */
export function getNetHourlyWage(
  monthlyIncome: number,
  monthlyFixedExpenses: number,
  hoursWorkedPerWeek: number
): number {
  if (hoursWorkedPerWeek <= 0 || monthlyIncome <= 0) {
    return 0;
  }
  const monthlyDisposable = monthlyIncome - monthlyFixedExpenses;
  if (monthlyDisposable <= 0) {
    return 0;
  }
  const monthlyHoursWorked = (hoursWorkedPerWeek * 52) / 12;
  if (monthlyHoursWorked <= 0) {
    return 0;
  }
  return monthlyDisposable / monthlyHoursWorked;
}

/**
 * Calculates hours required to afford an item based on price and net hourly wage.
 * Guarded against divide-by-zero (wage <= 0 returns Infinity).
 */
export function getHoursRequired(itemPrice: number, netHourlyWage: number): number {
  if (itemPrice <= 0) {
    return 0;
  }
  if (netHourlyWage <= 0) {
    return Infinity;
  }
  return itemPrice / netHourlyWage;
}

/**
 * Calculates calendar days required to save up for an item.
 * Guarded against divide-by-zero (wage or hours worked <= 0 returns Infinity).
 */
export function getDaysRequired(
  itemPrice: number,
  netHourlyWage: number,
  hoursWorkedPerWeek: number
): number {
  if (itemPrice <= 0) {
    return 0;
  }
  if (netHourlyWage <= 0 || hoursWorkedPerWeek <= 0) {
    return Infinity;
  }
  const hoursRequired = getHoursRequired(itemPrice, netHourlyWage);
  return (hoursRequired / hoursWorkedPerWeek) * 7;
}

/**
 * Evaluates affordability category: "guilt-free" | "save-up" | "danger"
 */
export function getVerdict(
  hoursRequired: number,
  weeklyDisposableHours: number,
  currentSavings: number,
  itemPrice: number
): "guilt-free" | "save-up" | "danger" {
  if (itemPrice > currentSavings) {
    return "danger";
  }
  if (hoursRequired === Infinity) {
    return "danger";
  }
  if (weeklyDisposableHours <= 0) {
    return "danger";
  }

  // Guilt-free: item is <= 10% of savings AND takes <= 1 week of disposable hours
  if (itemPrice <= currentSavings * 0.1 && hoursRequired <= weeklyDisposableHours) {
    return "guilt-free";
  }

  // Danger: if it requires more than 12 weeks of disposable hours (approx. 3 months)
  if (hoursRequired > weeklyDisposableHours * 12) {
    return "danger";
  }

  return "save-up";
}

/**
 * Computes a detailed, type-safe VerdictState discriminated union.
 */
export function getVerdictState(
  hoursRequired: number,
  weeklyDisposableHours: number,
  currentSavings: number,
  itemPrice: number
): VerdictState {
  const status = getVerdict(hoursRequired, weeklyDisposableHours, currentSavings, itemPrice);

  if (status === "guilt-free") {
    return {
      status: "guilt-free",
      color: "#22E5A0",
      badgeClass: "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20",
      recommendation: "Go ahead! This purchase has minimal impact on your savings and time.",
    };
  } else if (status === "save-up") {
    const weeksToSave = weeklyDisposableHours > 0 ? Math.ceil(hoursRequired / weeklyDisposableHours) : 0;
    return {
      status: "save-up",
      color: "#FFB020",
      badgeClass: "bg-amber-500/10 text-amber-400 border border-amber-500/20",
      recommendation: `Exercise caution. You need to save your disposable hours for about ${weeksToSave} week(s) before making this purchase.`,
      weeksToSave,
    };
  } else {
    let reason: "insufficient-income" | "price-exceeds-savings" | "savings-depleted" = "savings-depleted";
    let shortfall = 0;
    let recommendation = "Warning: This purchase is discouraged as it depletes your financial buffers.";

    if (itemPrice > currentSavings) {
      reason = "price-exceeds-savings";
      shortfall = itemPrice - currentSavings;
      recommendation = `Warning: This item costs more than your total savings by $${shortfall.toLocaleString()}. Do not purchase!`;
    } else if (weeklyDisposableHours <= 0 || hoursRequired === Infinity) {
      reason = "insufficient-income";
      recommendation = "Warning: You have no disposable income left after fixed expenses. Work on growing income first!";
    }

    return {
      status: "danger",
      color: "#FF4D5E",
      badgeClass: "bg-rose-500/10 text-rose-400 border border-rose-500/20",
      recommendation,
      shortfall,
      reason,
    };
  }
}

/**
 * Projects year-by-year investment values for chart plotting for specific years (compound interest).
 */
export function getInvestmentProjection(
  itemPrice: number,
  years: number[],
  annualReturn: number = 0.08
): InvestmentProjectionItem[] {
  if (itemPrice <= 0) {
    return years.map((year) => ({
      year,
      futureValue: 0,
      totalInvested: 0,
      interestEarned: 0,
    }));
  }

  return years.map((year) => {
    const monthlyRate = annualReturn / 12;
    const months = year * 12;
    const futureValue = itemPrice * Math.pow(1 + monthlyRate, months);
    const interestEarned = futureValue - itemPrice;

    return {
      year,
      futureValue: Math.round(futureValue),
      totalInvested: Math.round(itemPrice),
      interestEarned: Math.round(Math.max(0, interestEarned)),
    };
  });
}

/**
 * Computes habit equivalent quantities.
 */
export function getHabitEquivalents(
  itemPrice: number,
  habitCostTable: HabitCostItem[] = DEFAULT_HABIT_COSTS
): string[] {
  if (itemPrice <= 0) {
    return [];
  }

  return habitCostTable
    .filter((habit) => habit.cost > 0)
    .map((habit) => {
      const rawCount = itemPrice / habit.cost;
      const count = rawCount % 1 === 0 ? rawCount : Math.round(rawCount * 10) / 10;
      
      let frequencyText = "";
      if (habit.frequency === "daily") frequencyText = "daily ";
      if (habit.frequency === "weekly") frequencyText = "weekly ";
      if (habit.frequency === "monthly") frequencyText = "monthly ";
      if (habit.frequency === "yearly") frequencyText = "yearly ";

      return `≈ ${count} ${frequencyText}${habit.name}`;
    });
}

/**
 * Analyzes whether savings will remain above 3x monthly fixed expenses after purchase.
 */
export function getEmergencyBufferStatus(
  currentSavings: number,
  monthlyFixedExpenses: number,
  itemPrice: number
): EmergencyBufferStatus {
  const postPurchaseSavings = currentSavings - itemPrice;
  const requiredBuffer = monthlyFixedExpenses * 3;
  const isSafe = postPurchaseSavings >= requiredBuffer;

  let message = "";
  if (isSafe) {
    message = "Safe: Your savings will remain above the recommended 3-month emergency buffer.";
  } else {
    const safePostSavings = Math.max(0, postPurchaseSavings);
    message = `Warning: Post-purchase savings of $${safePostSavings.toLocaleString()} will fall below the recommended 3-month emergency buffer of $${requiredBuffer.toLocaleString()}.`;
  }

  return {
    isSafe,
    postPurchaseSavings,
    requiredBuffer,
    message,
  };
}

/**
 * Calculates total cost of ownership including ongoing monthly expenses.
 */
export function getTrueCostOfOwnership(
  itemPrice: number,
  ongoingMonthlyCost: number,
  years: number
): TrueCostOfOwnershipResult {
  const safeItemPrice = Math.max(0, itemPrice);
  const safeOngoing = Math.max(0, ongoingMonthlyCost);
  const safeYears = Math.max(0, years);

  const oneYearTotal = safeItemPrice + (safeOngoing * 12 * 1);
  const threeYearTotal = safeItemPrice + (safeOngoing * 12 * 3);
  const totalCostForYears = safeItemPrice + (safeOngoing * 12 * safeYears);

  return {
    totalCostForYears,
    oneYearTotal,
    threeYearTotal,
  };
}

