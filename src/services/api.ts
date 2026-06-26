import { UserCarbonProfile } from "../types";

/**
 * Centralized API service for all server communication.
 * Each function wraps a single endpoint and returns typed data.
 */

export interface OnboardingChatResponse {
  text: string;
  extracted_state: Record<string, boolean>;
  is_complete?: boolean;
  final_profile?: UserCarbonProfile | null;
  isFallback: boolean;
  error?: string;
}

export interface LogActivityResponse {
  text: string;
  logged: Array<{
    category: string;
    subcategory: string;
    quantity: number;
    unit: string;
    co2_kg: number;
    input_method?: string;
  }>;
  added_co2_kg: number;
  streak: number;
}

export interface ScannedItem {
  item_name: string;
  category: string;
  subcategory: string;
  estimated_kg_co2: number;
  is_smart_pick?: boolean;
  matched_try_next_time_id?: string;
}

export interface ScanSwapSuggestion {
  original_item: string;
  alternative: string;
  estimated_savings_kg: number;
}

export interface ScanImageResponse {
  scan_type: string;
  items: ScannedItem[];
  swap_suggestions: ScanSwapSuggestion[];
  celebratory_note?: string;
}

export interface SaveScanResultsResponse {
  total_kg: number;
  remaining_budget_kg: number;
  smart_picks_count: number;
  swaps_matched_count: number;
  saved_transactions: any[];
}

export const API_URL = import.meta.env.VITE_API_URL || "";

export async function onboardingChat(
  history: Array<{ role: string; content: string }>
): Promise<OnboardingChatResponse> {
  const response = await fetch(`${API_URL}/api/onboardingChat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ history }),
  });
  if (!response.ok) {
    throw new Error(`Onboarding chat failed: ${response.status}`);
  }
  return response.json();
}

export async function createCarbonAccount(
  profile: UserCarbonProfile,
  uid: string
) {
  const response = await fetch(`${API_URL}/api/createCarbonAccount`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ profile, uid }),
  });
  if (!response.ok) {
    throw new Error(`Account creation failed: ${response.status}`);
  }
  return response.json();
}

export async function getCarbonAccount(uid: string) {
  const response = await fetch(`${API_URL}/api/getAccount?uid=${uid}`);
  if (!response.ok) {
    throw new Error(`Failed to get carbon account: ${response.status}`);
  }
  return response.json();
}

export async function deleteCarbonAccount(uid: string) {
  const response = await fetch(`${API_URL}/api/deleteAccount`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ uid }),
  });
  if (!response.ok) {
    throw new Error(`Failed to delete carbon account: ${response.status}`);
  }
  return response.json();
}

export async function scanImageApi(
  uid: string,
  image_base64: string
): Promise<ScanImageResponse> {
  const response = await fetch(`${API_URL}/api/scanImage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ uid, image_base64 }),
  });
  if (!response.ok) {
    throw new Error(`Scan image failed: ${response.status}`);
  }
  return response.json();
}

export async function saveScanResultsApi(
  uid: string,
  items: ScannedItem[],
  receipt_image_base64: string
): Promise<SaveScanResultsResponse> {
  const response = await fetch(`${API_URL}/api/saveScanResults`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ uid, items, receipt_image_base64 }),
  });
  if (!response.ok) {
    throw new Error(`Save scan results failed: ${response.status}`);
  }
  return response.json();
}

export async function logActivity(
  uid: string,
  history: Array<{ type: string; text?: string; [key: string]: any }>,
  inputMethod: string
): Promise<LogActivityResponse> {
  const response = await fetch(`${API_URL}/api/logActivity`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      uid,
      history,
      input_method: inputMethod,
    }),
  });
  if (!response.ok) {
    throw new Error(`Activity logging failed: ${response.status}`);
  }
  return response.json();
}

let briefingCache: { data: any; timestamp: number } | null = null;

export async function getDailyBriefing(
  uid: string,
  transactions: Array<{ category: string; subcategory: string; quantity: number; unit: string; co2_kg: number }>,
  health: string,
  archetype: string
): Promise<{ briefing: string }> {
  // Return cached briefing if within last 5 minutes to save AI credits
  if (briefingCache && Date.now() - briefingCache.timestamp < 5 * 60 * 1000) {
    return briefingCache.data;
  }

  try {
    const response = await fetch(`${API_URL}/api/dailyBriefing`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ uid, transactions, health, archetype }),
    });
    if (!response.ok) {
      return { briefing: "Welcome back! Log your activities to track your carbon journey." };
    }
    const data = await response.json();
    briefingCache = { data, timestamp: Date.now() };
    return data;
  } catch {
    return { briefing: "Welcome back! Log your activities to track your carbon journey." };
  }
}
