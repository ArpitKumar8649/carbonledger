import { UserCarbonProfile, CarbonArchetype, CarbonArchetypeType } from "../types";

export const ARCHETYPES: Record<string, any> = {
  "Urban Commuter": {
    name: "Urban Commuter",
    tagline: "Balancing city living with active transport.",
    description: "Your carbon impact heavily features your daily commutes. Smart transit choices are your superpower.",
    icon: "🚲",
    bgGradient: "from-sky-950 to-indigo-900 border-indigo-500/30",
    badgeColor: "bg-indigo-500/20 text-indigo-300 border-indigo-500/40",
    accentText: "text-indigo-400",
    carbonDriver: "Primary driver: Mixed public transit usage paired with some personal vehicular commutes."
  },
  "Power User": {
    name: "Power User",
    tagline: "Heavy utility usage, massive savings potential.",
    description: "Your home energy or cooling needs outpace your other categories.",
    icon: "⚡",
    bgGradient: "from-amber-950 to-orange-950 border-amber-600/30",
    badgeColor: "bg-amber-500/20 text-amber-300 border-amber-500/40",
    accentText: "text-amber-400",
    carbonDriver: "Primary driver: Comfort heating, household cooling, and electronics."
  },
  "Frequent Flyer": {
    name: "Frequent Flyer",
    tagline: "Sky-high impact, ready to offset.",
    description: "Long range transport adds a heavy toll to your monthly footprint.",
    icon: "✈️",
    bgGradient: "from-rose-950 to-red-950 border-rose-500/30",
    badgeColor: "bg-rose-500/20 text-rose-300 border-rose-500/40",
    accentText: "text-rose-400",
    carbonDriver: "Primary driver: Aviation and massive transit miles."
  },
  "Foodie Footprint": {
    name: "Foodie Footprint",
    tagline: "High culinary emissions.",
    description: "Your diet is rich but carbon-heavy. Small ingredient shifts win big here.",
    icon: "🍔",
    bgGradient: "from-emerald-950 to-teal-900 border-emerald-500/30",
    badgeColor: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
    accentText: "text-emerald-400",
    carbonDriver: "Primary driver: Animal-protein rich diets or heavy imported foods."
  },
  "Shopaholic Spender": {
    name: "Shopaholic Spender",
    tagline: "Packaging and parcels everywhere.",
    description: "Your love for ordering online leads to heavy logistics emissions.",
    icon: "🛍️",
    bgGradient: "from-fuchsia-950 to-purple-950 border-purple-500/30",
    badgeColor: "bg-purple-500/20 text-purple-300 border-purple-500/40",
    accentText: "text-purple-400",
    carbonDriver: "Primary driver: Consumerism, heavy packaging, and last-mile delivery chains."
  },
  "Balanced Beginner": {
    name: "Balanced Beginner",
    tagline: "Evenly spread baseline.",
    description: "Your emissions are distributed. You can pick any category to start improving.",
    icon: "🌱",
    bgGradient: "from-slate-800 to-gray-900 border-gray-600/30",
    badgeColor: "bg-gray-700/50 text-gray-300 border-gray-600/40",
    accentText: "text-gray-400",
    carbonDriver: "Primary driver: General balanced lifestyle across all pillars."
  }
};

export const EQUIVALENCES = [
  { co2_kg: 0.008, item: "phone charges" },
  { co2_kg: 0.25, item: "plastic bottles" },
  { co2_kg: 1.0, item: "loads of laundry" },
  { co2_kg: 2.5, item: "beef burgers" },
  { co2_kg: 5.0, item: "days of AC use" }
];

export function getLargestEquivalence(kg: number): string {
  if (kg <= 0) return "≈ 0 impact";
  
  // Sort descending by co2_kg
  const sorted = [...EQUIVALENCES].sort((a, b) => b.co2_kg - a.co2_kg);
  
  for (const eq of sorted) {
    if (kg >= eq.co2_kg) {
      const count = Math.floor(kg / eq.co2_kg);
      return `≈ ${count} ${eq.item}`;
    }
  }
  
  // Default to phone charges if it's super small
  const count = Math.max(1, Math.floor(kg / EQUIVALENCES[0].co2_kg));
  return `≈ ${count} ${EQUIVALENCES[0].item}`;
}

