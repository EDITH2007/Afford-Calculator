import { describe, it, expect } from "vitest";
import {
  getNetHourlyWage,
  getHoursRequired,
  getDaysRequired,
  getVerdict,
  getVerdictState,
  getInvestmentProjection,
  getHabitEquivalents,
  getEmergencyBufferStatus,
  getTrueCostOfOwnership,
} from "./finance";

describe("Financial Engine — Phase 4 Tests", () => {
  describe("getNetHourlyWage", () => {
    it("calculates net hourly wage correctly for normal inputs", () => {
      // Income = 5000, Fixed Expenses = 3000 -> Disposable = 2000
      // Hours worked per week = 40. Monthly hours = (40 * 52) / 12 = 173.333
      // Hourly wage = 2000 / 173.333 ≈ 11.538
      const wage = getNetHourlyWage(5000, 3000, 40);
      expect(wage).toBeCloseTo(11.54, 2);
    });

    it("returns 0 if hours worked per week is 0 or negative", () => {
      expect(getNetHourlyWage(5000, 3000, 0)).toBe(0);
      expect(getNetHourlyWage(5000, 3000, -10)).toBe(0);
    });

    it("returns 0 if disposable income is zero or negative", () => {
      expect(getNetHourlyWage(3000, 3000, 40)).toBe(0);
      expect(getNetHourlyWage(2000, 3000, 40)).toBe(0);
    });

    it("returns 0 if monthly income is zero or negative", () => {
      expect(getNetHourlyWage(0, 0, 40)).toBe(0);
      expect(getNetHourlyWage(-1000, -500, 40)).toBe(0);
    });
  });

  describe("getHoursRequired", () => {
    it("calculates hours required correctly", () => {
      expect(getHoursRequired(200, 20)).toBe(10);
    });

    it("returns 0 if item price is 0 or negative", () => {
      expect(getHoursRequired(0, 20)).toBe(0);
      expect(getHoursRequired(-50, 20)).toBe(0);
    });

    it("returns Infinity if net hourly wage is 0 or negative", () => {
      expect(getHoursRequired(100, 0)).toBe(Infinity);
      expect(getHoursRequired(100, -5)).toBe(Infinity);
    });

    it("returns 0 if item price is 0 even if wage is 0", () => {
      expect(getHoursRequired(0, 0)).toBe(0);
    });
  });

  describe("getDaysRequired", () => {
    it("calculates calendar days required correctly", () => {
      // Price = 400, wage = 20 -> hoursRequired = 20.
      // Hours worked per week = 40.
      // Days = (20 / 40) * 7 = 3.5 days.
      expect(getDaysRequired(400, 20, 40)).toBe(3.5);
    });

    it("returns 0 if item price is 0 or negative", () => {
      expect(getDaysRequired(0, 20, 40)).toBe(0);
      expect(getDaysRequired(-100, 20, 40)).toBe(0);
    });

    it("returns Infinity if wage or hours worked per week is 0 or negative", () => {
      expect(getDaysRequired(100, 0, 40)).toBe(Infinity);
      expect(getDaysRequired(100, 20, 0)).toBe(Infinity);
      expect(getDaysRequired(100, -10, 40)).toBe(Infinity);
      expect(getDaysRequired(100, 20, -5)).toBe(Infinity);
    });
  });

  describe("getVerdict", () => {
    const weeklyDispTime = 15; // 15 disposable hours per week

    it("returns 'danger' if price exceeds savings", () => {
      expect(getVerdict(5, weeklyDispTime, 100, 150)).toBe("danger");
    });

    it("returns 'danger' if hoursRequired is Infinity", () => {
      expect(getVerdict(Infinity, weeklyDispTime, 1000, 50)).toBe("danger");
    });

    it("returns 'danger' if weekly disposable hours is zero or negative", () => {
      expect(getVerdict(5, 0, 1000, 50)).toBe("danger");
      expect(getVerdict(5, -2, 1000, 50)).toBe("danger");
    });

    it("returns 'danger' if hoursRequired exceeds 12 weeks of disposable time", () => {
      // 12 weeks * 15 hours = 180 hours max
      expect(getVerdict(181, weeklyDispTime, 1000, 50)).toBe("danger");
    });

    it("returns 'guilt-free' if item price <= 10% of savings AND hoursRequired <= weekly disposable hours", () => {
      // Price = 100 (10% of 1000 savings), hoursRequired = 10 (<= 15 weekly disposable hours)
      expect(getVerdict(10, weeklyDispTime, 1000, 100)).toBe("guilt-free");
    });

    it("returns 'save-up' if it is affordable but does not meet guilt-free threshold", () => {
      // Price = 200 (20% of 1000 savings), hoursRequired = 10 (<= 15 weekly disposable hours)
      expect(getVerdict(10, weeklyDispTime, 1000, 200)).toBe("save-up");

      // Price = 50 (5% of 1000 savings), hoursRequired = 20 (> 15 weekly disposable hours)
      expect(getVerdict(20, weeklyDispTime, 1000, 50)).toBe("save-up");
    });
  });

  describe("getVerdictState", () => {
    const weeklyDispTime = 15;

    it("returns 'guilt-free' variant correctly", () => {
      const state = getVerdictState(10, weeklyDispTime, 1000, 100);
      expect(state.status).toBe("guilt-free");
      expect(state.color).toBe("#22E5A0");
      expect(state.badgeClass).toContain("emerald");
      expect(state.recommendation).toContain("minimal impact");
    });

    it("returns 'save-up' variant correctly with weeksToSave", () => {
      const state = getVerdictState(30, weeklyDispTime, 1000, 200);
      expect(state.status).toBe("save-up");
      expect(state.color).toBe("#FFB020");
      expect(state.badgeClass).toContain("amber");
      if (state.status === "save-up") {
        expect(state.weeksToSave).toBe(2);
      } else {
        throw new Error("Invalid state");
      }
    });

    it("returns 'danger' variant for price-exceeds-savings with shortfall", () => {
      const state = getVerdictState(5, weeklyDispTime, 100, 150);
      expect(state.status).toBe("danger");
      expect(state.color).toBe("#FF4D5E");
      expect(state.badgeClass).toContain("rose");
      if (state.status === "danger") {
        expect(state.reason).toBe("price-exceeds-savings");
        expect(state.shortfall).toBe(50);
      } else {
        throw new Error("Invalid state");
      }
    });

    it("returns 'danger' variant for insufficient-income", () => {
      const state = getVerdictState(Infinity, weeklyDispTime, 1000, 50);
      expect(state.status).toBe("danger");
      if (state.status === "danger") {
        expect(state.reason).toBe("insufficient-income");
      } else {
        throw new Error("Invalid state");
      }
    });
  });

  describe("getInvestmentProjection", () => {
    it("calculates compound growth projections correctly", () => {
      const projections = getInvestmentProjection(1000, [10, 20], 0.08);
      expect(projections).toHaveLength(2);

      // Future Value of 1000 at 8% monthly compounding for 10 years:
      // FV = 1000 * (1 + 0.08 / 12)^(120) ≈ 2219.64
      expect(projections[0].year).toBe(10);
      expect(projections[0].futureValue).toBe(2220);
      expect(projections[0].totalInvested).toBe(1000);
      expect(projections[0].interestEarned).toBe(1220);

      // FV of 1000 for 20 years:
      // FV = 1000 * (1 + 0.08 / 12)^(240) ≈ 4926.80
      expect(projections[1].year).toBe(20);
      expect(projections[1].futureValue).toBe(4927);
    });

    it("handles zero or negative price gracefully", () => {
      const projections = getInvestmentProjection(0, [10, 20]);
      expect(projections[0].futureValue).toBe(0);
      expect(projections[0].interestEarned).toBe(0);
    });
  });

  describe("getHabitEquivalents", () => {
    it("calculates habit equivalents using the default table", () => {
      const equivalents = getHabitEquivalents(300);
      // Daily Coffee: 300 / 5 = 60
      expect(equivalents).toContain("≈ 60 daily coffees");
      // Monthly Gym: 300 / 50 = 6
      expect(equivalents).toContain("≈ 6 monthly gym memberships");
    });

    it("calculates habit equivalents using a custom table", () => {
      const customTable = [
        { name: "pizza slices", cost: 2.5, frequency: "daily" as const },
        { name: "concert tickets", cost: 100, frequency: "yearly" as const },
      ];
      const equivalents = getHabitEquivalents(500, customTable);
      expect(equivalents).toContain("≈ 200 daily pizza slices");
      expect(equivalents).toContain("≈ 5 yearly concert tickets");
    });

    it("returns empty array for zero or negative price", () => {
      expect(getHabitEquivalents(0)).toEqual([]);
      expect(getHabitEquivalents(-10)).toEqual([]);
    });

    it("ignores habits with zero or negative cost to avoid divide-by-zero", () => {
      const customTable = [
        { name: "free drinks", cost: 0, frequency: "daily" as const },
        { name: "broken metric", cost: -5, frequency: "monthly" as const },
        { name: "valid subscription", cost: 10, frequency: "monthly" as const },
      ];
      const equivalents = getHabitEquivalents(100, customTable);
      expect(equivalents).toHaveLength(1);
      expect(equivalents[0]).toBe("≈ 10 monthly valid subscription");
    });
  });

  describe("getEmergencyBufferStatus", () => {
    it("returns isSafe = true if savings after purchase exceeds 3x monthly expenses", () => {
      // Savings = 10000, Expenses = 2000, Price = 3000
      // Post-purchase savings = 7000. Buffer required = 6000. 7000 >= 6000 -> safe.
      const status = getEmergencyBufferStatus(10000, 2000, 3000);
      expect(status.isSafe).toBe(true);
      expect(status.postPurchaseSavings).toBe(7000);
      expect(status.requiredBuffer).toBe(6000);
      expect(status.message).toContain("Safe: Your savings will remain above");
    });

    it("returns isSafe = false if savings after purchase is less than 3x monthly expenses", () => {
      // Savings = 5000, Expenses = 2000, Price = 1000
      // Post-purchase savings = 4000. Buffer required = 6000. 4000 < 6000 -> unsafe.
      const status = getEmergencyBufferStatus(5000, 2000, 1000);
      expect(status.isSafe).toBe(false);
      expect(status.postPurchaseSavings).toBe(4000);
      expect(status.requiredBuffer).toBe(6000);
      expect(status.message).toContain("Warning: Post-purchase savings of $4,000 will fall below");
    });
  });

  describe("getTrueCostOfOwnership", () => {
    it("calculates 1-year, 3-year, and custom year costs correctly", () => {
      // Price = 1000, ongoing monthly = 50, custom years = 5
      const cost = getTrueCostOfOwnership(1000, 50, 5);
      expect(cost.oneYearTotal).toBe(1000 + 50 * 12); // 1600
      expect(cost.threeYearTotal).toBe(1000 + 50 * 36); // 2800
      expect(cost.totalCostForYears).toBe(1000 + 50 * 60); // 4000
    });

    it("clamps negative values to zero", () => {
      const cost = getTrueCostOfOwnership(-500, -10, -5);
      expect(cost.oneYearTotal).toBe(0);
      expect(cost.threeYearTotal).toBe(0);
      expect(cost.totalCostForYears).toBe(0);
    });
  });
});
