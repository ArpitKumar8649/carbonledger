import { Transaction } from "../types";

export interface CreditScoreResult {
  score: number;
  tier: string;
  color: string;
  budget_score: number;
  green_actions_score: number;
  trend_score: number;
  sparkline: number[];
}

export function calculateCreditScore(
  uid: string,
  transactions: Transaction[],
  savingsLedger: any[],
  budget: number
): CreditScoreResult {
  // 1. Budget Score (Mocked for demo: normally % of past months under budget)
  const budget_score = 0.8; // 80%

  // 2. Green Actions Score
  const recentSavings = savingsLedger.filter(s => {
    if (!s.date) return false;
    const daysOld = (new Date().getTime() - new Date(s.date).getTime()) / (1000 * 3600 * 24);
    return daysOld <= 90;
  });
  const green_actions_score = Math.min(recentSavings.length / 20, 1);

  // 3. Trend Score
  // For demo, we just assign 0.5 (flat) unless they have enough transactions to prove improvement.
  let trend_score = 0.5;
  if (transactions.length > 5) {
    const totalCO2 = transactions.reduce((acc, t) => acc + t.co2_kg, 0);
    // If they are way under budget, let's give them a 1.
    if (totalCO2 < budget * 0.5) trend_score = 1;
    // If they are over budget, 0.
    else if (totalCO2 > budget) trend_score = 0;
  }

  // Composite calculation
  const composite = 0.4 * budget_score + 0.3 * green_actions_score + 0.3 * trend_score;
  const score = Math.round(300 + composite * 550);

  // Assign Tier
  let tier = "";
  let color = "";
  if (score <= 579) {
    tier = "Seedling";
    color = "#ef4444"; // Red
  } else if (score <= 669) {
    tier = "Growing";
    color = "#f59e0b"; // Yellow/Orange
  } else if (score <= 739) {
    tier = "Rooted";
    color = "#10b981"; // Green
  } else if (score <= 799) {
    tier = "Flourishing";
    color = "#34d399"; // Emerald
  } else {
    tier = "Carbon Champion";
    color = "#059669"; // Dark Emerald
  }

  // Generate 6-month sparkline (mocked history leading up to current score)
  const sparkline = [
    Math.max(300, score - 60),
    Math.max(300, score - 45),
    Math.max(300, score - 30),
    Math.max(300, score - 15),
    Math.max(300, score - 5),
    score
  ];

  return {
    score,
    tier,
    color,
    budget_score,
    green_actions_score,
    trend_score,
    sparkline
  };
}
