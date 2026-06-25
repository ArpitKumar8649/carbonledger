export interface UserCarbonProfile {
  city: string;
  householdSize: number | string;
  transport: string;
  homeEnergy: string;
  diet: string;
  shopping: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "model";
  content: string;
  timestamp: Date;
}

export interface CarbonLadder {
  today: number;
  month1: number;
  month6: number;
}

export interface Comparison {
  national_avg_monthly_kg: number;
  global_avg_monthly_kg: number;
}

export interface AccountReveal {
  uid: string;
  baseline_monthly_kg: number;
  monthly_budget_kg: number;
  ladder: CarbonLadder;
  comparison: Comparison;
  archetype: string;
  category_breakdown: Record<string, number>;
  welcome_statement: string;
  starter_mission: string;
  savings_ledger: any[];
}

export type CarbonArchetypeType = 
  | "URBAN_MINIMALIST" 
  | "CONSCIENTIOUS_COMMUTER" 
  | "SUBURBAN_CONSUMER" 
  | "CARBON_TITAN";

export interface Transaction {
  category: string;
  subcategory: string;
  quantity: number;
  unit: string;
  co2_kg: number;
  input_method?: string;
  needs_clarification?: boolean;
  date?: string;
}

export interface Clarification {
  question: string;
  item: any;
}

export interface CarbonArchetype {
  id: CarbonArchetypeType;
  name: string;
  tagline: string;
  description: string;
  icon: string;
  bgGradient: string;
  badgeColor: string;
  accentText: string;
  carbonDriver: string;
  actions: string[];
}

export interface DashboardChatNode {
  id: string;
  type: "user" | "transactions" | "ai" | "recap";
  text?: string;
  transactions?: Transaction[];
  recap?: {
     date: string;
     transactions: Transaction[];
     total_co2_kg: number;
     comparisonLine: string;
  };
}
