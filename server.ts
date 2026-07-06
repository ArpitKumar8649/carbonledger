import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";
import cors from "cors";
import { genkit } from "genkit";
import { openAICompatible } from "@genkit-ai/compat-oai";
import OpenAI from "openai";
// import { googleAI } from "@genkit-ai/google-genai";
import { z } from "zod";
// import { GoogleGenAI } from "@google/genai";
import { getWeekOverWeekByCategory, getMonthProjection, getTopTransactionsInCategory } from "./weeklyAnalytics";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());

app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

// ══════════════════════════════════════════════════════════
//  GENKIT AGENT INITIALIZATION
//  Greenie is now a tool-calling agent powered by Genkit.
// ══════════════════════════════════════════════════════════

// const GEMINI_API_KEY = process.env.GEMINI_API_KEY || "AQ.Ab8RN6KJ0fDK-aWnGRv-rkfwQZSy8rI1RiagY-l1r5e81qUfSA";

// const ai = genkit({
//   plugins: [
//     googleAI({ apiKey: GEMINI_API_KEY }),
//   ],
// });

// const GREENIE_MODEL = googleAI.model('gemini-2.5-flash');

const DASHSCOPE_API_KEY = process.env.DASHSCOPE_API_KEY || "";
const ai = genkit({
  plugins: [
    openAICompatible({
      name: 'dashscope',
      baseURL: 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1',
      apiKey: DASHSCOPE_API_KEY,
    }),
  ],
});
const GREENIE_MODEL = 'dashscope/qwen3.6-plus';

const openai = new OpenAI({
  // Fall back to a placeholder so the server can boot without a key set.
  // Real requests still require a valid DASHSCOPE_API_KEY at call time.
  apiKey: DASHSCOPE_API_KEY || 'placeholder-no-key',
  baseURL: 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1'
});

import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { getAuth } from "firebase-admin/auth";
import fs from "fs";

// ══════════════════════════════════════════════════════════
//  FIRESTORE INITIALIZATION
// ══════════════════════════════════════════════════════════

try {
  let serviceAccount;
  if (process.env.FIREBASE_CREDENTIALS) {
    const decoded = Buffer.from(process.env.FIREBASE_CREDENTIALS, 'base64').toString('utf8');
    serviceAccount = JSON.parse(decoded);
  } else {
    serviceAccount = JSON.parse(fs.readFileSync("./serviceAccountKey.json", "utf8"));
  }

  initializeApp({
    credential: cert(serviceAccount),
  });
  console.log("Firebase Admin initialized successfully.");
} catch (err) {
  console.error("Failed to initialize Firebase Admin. Set FIREBASE_CREDENTIALS env var or ensure serviceAccountKey.json exists.", err);
}

const db = getFirestore();

// ══════════════════════════════════════════════════════════
//  EMISSION FACTORS (kg CO₂ per unit)
// ══════════════════════════════════════════════════════════

const EMISSION_FACTORS: Record<string, number> = {
  "Cab (Petrol)": 0.2,
  "Cab (CNG)": 0.15,
  "Auto-rickshaw": 0.1,
  "Two-wheeler": 0.08,
  "Bus": 0.05,
  "Metro/Train": 0.02,
  "Flight (Domestic)": 0.15,
  "Walk/Cycle": 0,
  "Non-veg meal": 2.5,
  "Vegetarian meal": 1.0,
  "Vegan meal": 0.5,
  "Food delivery (non-veg)": 3.0,
  "Food delivery (veg)": 1.5,
  "Electricity (AC use)": 1.0,
  "Electricity (general)": 0.8,
  "LPG cooking": 1.5,
  "Online order (small)": 1.0,
  "Online order (electronics)": 10.0,
  "Clothing item": 5.0,
  "Mixed waste": 0.5,
  "Composted waste": 0.05,
};

const VALID_SUBCATEGORIES = Object.keys(EMISSION_FACTORS);

// ══════════════════════════════════════════════════════════
//  GREENIE'S TOOL BELT
//  These are the tools that Greenie can autonomously invoke.
// ══════════════════════════════════════════════════════════

// Per-request accumulator for tool results.
// Safe for single-threaded dev server. For production, use AsyncLocalStorage.
let _toolLoggedItems: any[] = [];

const logActivitiesTool = ai.defineTool(
  {
    name: "log_carbon_activities",
    description:
      "Logs a carbon-emitting activity to the user's ledger. Use this when the user describes something they did.",
    inputSchema: z.object({
      uid: z.string().describe("The user's UID provided in the prompt"),
      transactions: z.array(
        z.object({
          category: z.enum(["Transport", "Food", "Energy", "Shopping", "Waste"]),
          subcategory: z
            .string()
            .describe(
              "Must be EXACTLY one of: " + VALID_SUBCATEGORIES.join(", ")
            ),
          quantity: z.number().describe("Numeric amount of the activity"),
          unit: z
            .string()
            .describe("Unit of measurement: km, kWh, meal, item, hour, kg"),
        })
      ),
    }),
    outputSchema: z.object({
      success: z.boolean(),
      count: z.number(),
      total_co2_kg: z.number(),
      summary: z.string(),
    }),
  },
  async (input) => {
    let totalCo2 = 0;
    const batch = db.batch();
    const userRef = db.collection("users").doc(input.uid);
    const txRef = userRef.collection("transactions");

    for (const trx of input.transactions) {
      const factor = EMISSION_FACTORS[trx.subcategory] || 0;
      if (factor === 0) {
        throw new Error(`Invalid subcategory: ${trx.subcategory}. Please ask the user to clarify.`);
      }
      const co2_kg = parseFloat((trx.quantity * factor).toFixed(2));
      totalCo2 += co2_kg;

      batch.set(txRef.doc(), {
        ...trx,
        co2_kg,
        date: FieldValue.serverTimestamp(),
      });
      _toolLoggedItems.push({ ...trx, co2_kg });
    }

    await batch.commit();

    return {
      success: true,
      count: input.transactions.length,
      total_co2_kg: parseFloat(totalCo2.toFixed(2)),
      summary: `Logged ${input.transactions.length} activities totaling ${totalCo2.toFixed(1)} kg CO₂ to Firestore.`,
    };
  }
);

const checkSavingsBalanceTool = ai.defineTool(
  {
    name: "check_savings_balance",
    description: "Returns the user's available Carbon Savings Bank balance in kg CO2.",
    inputSchema: z.object({ uid: z.string().describe("User UID from prompt") }),
    outputSchema: z.object({ available_kg: z.number() }),
  },
  async ({ uid }) => {
    const snapshot = await db.collection("users").doc(uid).collection("savings_ledger").where("status", "==", "available").get();
    let total = 0;
    snapshot.forEach((doc) => {
      total += doc.data().co2_saved_kg || 0;
    });
    return { available_kg: parseFloat(total.toFixed(2)) };
  }
);

const planOffsetTool = ai.defineTool(
  {
    name: "plan_offset",
    description: "Estimates the CO2 footprint of a planned future activity and checks it against the user's Savings Bank balance.",
    inputSchema: z.object({
      uid: z.string(),
      activity_description: z.string(),
      estimated_kg: z.number().describe("The estimated carbon cost in kg CO2 that you, the LLM, predict for this activity.")
    }),
    outputSchema: z.object({
      estimated_kg: z.number(),
      savings_available_kg: z.number(),
      coverage_pct: z.number()
    }),
  },
  async ({ uid, estimated_kg }) => {
    const snapshot = await db.collection("users").doc(uid).collection("savings_ledger").where("status", "==", "available").get();
    let total = 0;
    snapshot.forEach((doc) => {
      total += doc.data().co2_saved_kg || 0;
    });
    const coverage = estimated_kg > 0 ? (total / estimated_kg) * 100 : 100;
    return {
      estimated_kg,
      savings_available_kg: parseFloat(total.toFixed(2)),
      coverage_pct: parseFloat(Math.min(coverage, 100).toFixed(1))
    };
  }
);

const getCategoryBreakdownTool = ai.defineTool(
  {
    name: "get_category_breakdown",
    description: "Returns this month's CO2 totals broken down by category.",
    inputSchema: z.object({ uid: z.string() }),
    outputSchema: z.object({ breakdown: z.record(z.number()) }),
  },
  async ({ uid }) => {
    const snapshot = await db.collection("users").doc(uid).collection("transactions").get();
    const breakdown: Record<string, number> = {};
    snapshot.forEach((doc) => {
      const data = doc.data();
      const cat = data.category || "Other";
      breakdown[cat] = (breakdown[cat] || 0) + (data.co2_kg || 0);
    });
    return { breakdown };
  }
);

const logGreenActionTool = ai.defineTool(
  {
    name: "log_green_action",
    description: "Logs a positive green action (skipped a car trip, plant-based meal, etc.) and adds estimated savings to the Savings Bank.",
    inputSchema: z.object({
      uid: z.string(),
      action_description: z.string(),
      estimated_savings_kg: z.number()
    }),
    outputSchema: z.object({ new_balance_kg: z.number() }),
  },
  async ({ uid, action_description, estimated_savings_kg }) => {
    await db.collection("users").doc(uid).collection("savings_ledger").add({
      action_description,
      co2_saved_kg: estimated_savings_kg,
      status: "available",
      created_at: FieldValue.serverTimestamp()
    });

    const snapshot = await db.collection("users").doc(uid).collection("savings_ledger").where("status", "==", "available").get();
    let total = 0;
    snapshot.forEach((doc) => {
      total += doc.data().co2_saved_kg || 0;
    });
    return { new_balance_kg: parseFloat(total.toFixed(2)) };
  }
);

// ══════════════════════════════════════════════════════════
//  WEEKLY INSIGHT FLOW & TOOL
// ══════════════════════════════════════════════════════════

const weeklyNarrativeSchema = z.object({
  narrative: z.string(),
  swap_suggestion: z.object({
    description: z.string(),
    based_on: z.string(),
    estimated_savings_kg: z.number()
  }),
  projection_note: z.string()
});

const generateWeeklyInsightFlow = ai.defineFlow(
  {
    name: "generateWeeklyInsight",
    inputSchema: z.object({ uid: z.string() }),
    outputSchema: z.any()
  },
  async ({ uid }) => {
    const now = new Date();
    const day = now.getDay();
    const diff = now.getDate() - day + (day === 0 ? -6 : 1);
    const weekStart = new Date(now.setDate(diff));
    weekStart.setHours(0, 0, 0, 0);
    const weekId = weekStart.toISOString().split("T")[0];

    const existing = await db.collection("weekly_insights").doc(uid).collection("statements").doc(weekId).get();
    if (existing.exists) {
      return existing.data();
    }

    const biggestMover = await getWeekOverWeekByCategory(uid);
    const projection = await getMonthProjection(uid);
    const topTxns = await getTopTransactionsInCategory(uid, biggestMover.category);

    const userDoc = await db.collection("users").doc(uid).get();
    const savings_bank_balance_kg = userDoc.data()?.savings_bank_balance_kg || 0;

    const prompt = `You are Greenie, writing this week's account statement for a CarbonLedger user. You will be given pre-calculated facts — do not recalculate or contradict any number. Write: 
(1) a 2-3 sentence narrative summarizing the week in a warm, personal-banker tone (never preachy or guilt-inducing), referencing the biggest_mover category naturally. 
(2) ONE specific swap_suggestion based on the actual top transactions provided in that category — be concrete (name the real item/activity, not a generic tip) and estimate realistic kg CO2 savings. 
(3) A one-sentence projection_note putting projected_month_end_kg in context against monthly_budget_kg — encouraging if on_track, supportive (not alarming) if not.

Pre-calculated Facts:
- Savings Bank Balance: ${savings_bank_balance_kg} kg
- Biggest Mover: ${JSON.stringify(biggestMover)}
- Month Projection: ${JSON.stringify(projection)}
- Top Transactions in biggest mover category: ${JSON.stringify(topTxns)}`;

    const response = await ai.generate({
      model: GREENIE_MODEL,
      output: { schema: weeklyNarrativeSchema },
      prompt
    });

    const statement = {
      ...response.output,
      biggest_mover: biggestMover,
      projection,
      generated_at: FieldValue.serverTimestamp(),
      week_start_date: weekId,
      date_range: `${weekStart.toLocaleDateString("en-US", { month: "short", day: "numeric" })} – ${new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" })}`
    };

    await db.collection("weekly_insights").doc(uid).collection("statements").doc(weekId).set(statement);
    await db.collection("users").doc(uid).update({ latest_statement_id: weekId });

    return statement;
  }
);

export const getWeeklyInsightTool = ai.defineTool(
  {
    name: "getWeeklyInsight",
    description: "Generates or retrieves the user's current weekly carbon statement",
    inputSchema: z.object({ uid: z.string() }),
    outputSchema: z.any()
  },
  async ({ uid }) => {
    return await generateWeeklyInsightFlow({ uid });
  }
);

app.post("/api/generateBankersNote", async (req, res) => {
  try {
    const { uid } = req.body;
    if (!uid) return res.status(400).json({ error: "Missing uid" });
    const statement = await generateWeeklyInsightFlow({ uid });
    res.json(statement);
  } catch (error: any) {
    console.error("Error generating Banker's Note:", error);
    res.status(500).json({ error: error.message });
  }
});

app.get("/api/getPastStatements", async (req, res) => {
  try {
    const { uid = "user123", lastDocId } = req.query;
    let queryRef = db.collection("weekly_insights").doc(uid as string).collection("statements").orderBy("week_start_date", "desc").limit(10);
    
    if (lastDocId) {
      const docSnap = await db.collection("weekly_insights").doc(uid as string).collection("statements").doc(lastDocId as string).get();
      if (docSnap.exists) {
        queryRef = queryRef.startAfter(docSnap);
      }
    }

    const snapshot = await queryRef.get();
    const statements: any[] = [];
    snapshot.forEach(doc => statements.push({ id: doc.id, ...doc.data() }));

    res.json(statements);
  } catch (err: any) {
    console.error("Error fetching past statements:", err);
    res.status(500).json({ error: err.message });
  }
});

// ══════════════════════════════════════════════════════════
//  ONBOARDING HELPERS (kept as-is for fallback)
// ══════════════════════════════════════════════════════════

function getFallbackResponse(history: { role: string; content: string }[]) {
  const steps = [
    {
      question:
        "Hey there! I'm Greenie, your friendly AI carbon banker. 🍃 Let's open your Green Account with CarbonLedger! Tell me: What city and country do you live in?",
    },
    {
      trigger: "city",
      question:
        "Ah, fantastic! 🌍 Now, how many people live in your household? (Just you, or is it a cozy family hub?)",
    },
    {
      trigger: "household",
      question:
        "Understood! Let's talk transport. 🚗 How do you mostly get around (car, train, bike, bus), and roughly how many km do you travel weekly?",
    },
    {
      trigger: "transport",
      question:
        "Got it! ⚡ How is your home energy setup? Do you use gas or electricity for heating/cooking, and how often do you run AC?",
    },
    {
      trigger: "energy",
      question:
        "Very interesting! 🥗 Diet time: are you vegan, vegetarian, meat-lover, or a mix? How many meat meals do you have a week?",
    },
    {
      trigger: "diet",
      question:
        "Superb. Last question: 🛍️ What are your shopping habits? How often do you buy online or make major purchases (e.g. tech, clothes)?",
    },
    {
      trigger: "shopping",
      completion: true,
    },
  ];

  const modelMessages = history.filter((m) => m.role === "model");
  const stepIndex = modelMessages.length;

  if (stepIndex >= steps.length - 1) {
    const userMsgs = history.filter((m) => m.role === "user");
    const city = userMsgs[0]?.content || "Unknown City";
    const householdSize = userMsgs[1]?.content || "1 person";
    const transport = userMsgs[2]?.content || "Public transit/Walking";
    const homeEnergy = userMsgs[3]?.content || "Mostly electricity";
    const diet = userMsgs[4]?.content || "Balanced/Vegetarian";
    const shopping = userMsgs[5]?.content || "Monthly";

    const summaryJSON = JSON.stringify({
      city,
      householdSize,
      transport,
      homeEnergy,
      diet,
      shopping,
    });

    return `ONBOARDING_COMPLETE: ${summaryJSON}`;
  }

  const nextStep = steps[stepIndex];

  const facts = [
    "Fact: Did you know that the average household's carbon footprint is heavily driven by heating and cooling? Setting your thermostat just 1°C lower can save up to 10% on energy costs!",
    "Fact: Switching just one meal a week from beef to lentils can save about 350kg of greenhouse gases a year — equivalent to driving 1,400 km!",
    "Fact: E-commerce shipping and packaging contribute significantly to carbon emissions, but consolidated shipping cuts delivery footprints by up to 30%!",
  ];

  let prefix = "";
  if (stepIndex > 0 && stepIndex % 2 === 1) {
    const fact = facts[Math.floor(stepIndex / 2) % facts.length];
    prefix = `${fact}\n\n`;
  }

  return `${prefix}${nextStep.question}`;
}

function detectExtractedState(
  history: { role: string; content: string }[]
): Record<string, boolean> {
  const state: Record<string, boolean> = {};
  const orderedMessages = [...history];

  for (let i = 0; i < orderedMessages.length; i++) {
    const msg = orderedMessages[i];
    if (msg.role !== "model" && msg.role !== "assistant") continue;

    const text = msg.content.toLowerCase();
    const hasUserResponse = orderedMessages
      .slice(i + 1)
      .some((m) => m.role === "user");
    if (!hasUserResponse) continue;

    if (
      text.includes("city") ||
      text.includes("country") ||
      text.includes("location") ||
      text.includes("where do you live") ||
      text.includes("where are you based") ||
      text.includes("which city")
    ) {
      state.location = true;
    }
    if (
      text.includes("household") ||
      text.includes("how many people") ||
      text.includes("family") ||
      text.includes("live with") ||
      text.includes("co-living") ||
      text.includes("roommate")
    ) {
      state.household = true;
    }
    if (
      text.includes("transport") ||
      text.includes("commut") ||
      text.includes("get around") ||
      text.includes("travel") ||
      text.includes("car") ||
      text.includes("bike") ||
      text.includes("bus") ||
      text.includes("train") ||
      text.includes("drive")
    ) {
      state.transport = true;
    }
    if (
      text.includes("energy") ||
      text.includes("heating") ||
      text.includes("electricity") ||
      text.includes("cooling") ||
      text.includes("air condition") ||
      text.includes(" ac ") ||
      text.includes("gas") ||
      text.includes("solar") ||
      text.includes("cooking fuel")
    ) {
      state.energy = true;
    }
    if (
      text.includes("diet") ||
      text.includes("vegan") ||
      text.includes("vegetarian") ||
      text.includes("meat") ||
      text.includes("food") ||
      text.includes("meal") ||
      text.includes("eat")
    ) {
      state.diet = true;
    }
    if (
      text.includes("shopping") ||
      text.includes("online order") ||
      text.includes("purchase") ||
      text.includes("buy") ||
      text.includes("delivery") ||
      text.includes("package") ||
      text.includes("e-commerce")
    ) {
      state.shopping = true;
    }
  }

  return state;
}

// ══════════════════════════════════════════════════════════
//  HELPER: Convert chat history to Genkit message format
// ══════════════════════════════════════════════════════════

function toGenkitMessages(
  systemPrompt: string,
  history: { role: string; content: string }[],
  prompt: string
): { role: "system" | "user" | "model"; content: [{ text: string }] }[] {
  const messages: { role: "system" | "user" | "model"; content: [{ text: string }] }[] = [];

  if (systemPrompt) {
    messages.push({ role: "system", content: [{ text: systemPrompt }] });
  }

  for (const msg of history) {
    messages.push({
      role: (msg.role === "user" ? "user" : "model") as "user" | "model",
      content: [{ text: msg.content || "" }],
    });
  }

  if (prompt) {
    messages.push({ role: "user", content: [{ text: prompt }] });
  }

  return messages;
}

// ══════════════════════════════════════════════════════════
//  HELPER: Generate with timeout (prevents infinite hangs)
// ══════════════════════════════════════════════════════════

async function generateWithTimeout(options: any, timeoutMs: number = 60000) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    console.log(`[Genkit] Calling model: ${options.model} ...`);
    const response = await Promise.race([
      ai.generate(options),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error(`AI response timed out after ${timeoutMs / 1000}s`)), timeoutMs)
      ),
    ]);
    console.log(`[Genkit] Response received successfully.`);
    return response;
  } finally {
    clearTimeout(timeout);
  }
}

// ══════════════════════════════════════════════════════════
//  API: CREATE CARBON ACCOUNT
// ══════════════════════════════════════════════════════════

app.post("/api/createCarbonAccount", async (req, res) => {
  try {
    const { profile, uid } = req.body;
    if (!profile || !uid) {
      return res.status(400).json({ error: "Missing profile or uid" });
    }

    // 1. Calculate baseline_monthly_kg
    let transport = 100;
    let diet = 125;
    let homeEnergy = 150;
    let shopping = 80;

    const tLower = profile.transport?.toLowerCase() || "";
    if (
      tLower.includes("bike") ||
      tLower.includes("walk") ||
      tLower.includes("cycle")
    )
      transport = 20;
    else if (
      tLower.includes("train") ||
      tLower.includes("bus") ||
      tLower.includes("public")
    )
      transport = 50;
    else if (tLower.includes("car") || tLower.includes("drive")) {
      transport = 280;
      if (tLower.includes("electric") || tLower.includes("ev")) transport = 110;
    }

    const dLower = profile.diet?.toLowerCase() || "";
    if (dLower.includes("vegan")) diet = 60;
    else if (dLower.includes("veg") || dLower.includes("plant")) diet = 80;
    else if (
      dLower.includes("heavy") ||
      dLower.includes("meat-lover") ||
      dLower.includes("carnivore")
    )
      diet = 250;
    else diet = 150;

    const eLower = profile.homeEnergy?.toLowerCase() || "";
    if (eLower.includes("solar") || eLower.includes("renewable"))
      homeEnergy = 40;
    else if (
      eLower.includes("coal") ||
      eLower.includes("gas") ||
      eLower.includes("fossil")
    )
      homeEnergy = 280;
    else homeEnergy = 150;

    const sLower = profile.shopping?.toLowerCase() || "";
    if (sLower.includes("weekly") || sLower.includes("frequent"))
      shopping = 220;
    else if (sLower.includes("rarely") || sLower.includes("minimal"))
      shopping = 40;
    else shopping = 100;

    const size = parseInt(String(profile.householdSize)) || 1;
    if (size > 1) {
      homeEnergy = Math.round(homeEnergy / (size * 0.7));
    }

    const baseline_monthly_kg = transport + diet + homeEnergy + shopping;

    // 2. Build Ladder
    const rung1 = baseline_monthly_kg;
    const rung2 = Math.round(baseline_monthly_kg * 0.9);
    const rung3 = Math.round(baseline_monthly_kg * 0.7);
    const ladder = { today: rung1, month1: rung2, month6: rung3 };

    // 3. Benchmarks
    const comparison = {
      national_avg_monthly_kg: 160,
      global_avg_monthly_kg: 380,
    };

    // 4. Archetype
    const categories = [
      { name: "transport", val: transport },
      { name: "energy", val: homeEnergy },
      { name: "diet", val: diet },
      { name: "shopping", val: shopping },
    ];
    categories.sort((a, b) => b.val - a.val);
    const topCategory = categories[0].name;

    let archetype = "Balanced Beginner";
    if (topCategory === "transport") {
      if (tLower.includes("fly") || tLower.includes("flight"))
        archetype = "Frequent Flyer";
      else archetype = "Urban Commuter";
    } else if (topCategory === "energy") {
      archetype = "Power User";
    } else if (topCategory === "diet") {
      archetype = "Foodie Footprint";
    } else if (topCategory === "shopping") {
      archetype = "Shopaholic Spender";
    }

    let welcome_statement = `Your monthly baseline of ${baseline_monthly_kg} kg CO2 is roughly equal to driving a standard gas car for ${(baseline_monthly_kg * 4).toFixed(0)} km. Let's turn that around together.`;
    let starter_mission = "Start logging your daily green actions.";

    if (archetype === "Urban Commuter")
      starter_mission =
        "Swap 2 car trips this week for metro/bus and log the difference";
    else if (archetype === "Power User")
      starter_mission =
        "Drop your AC by 1°C for a week, log next month's bill";
    else if (archetype === "Frequent Flyer")
      starter_mission =
        "Before your next trip, check the 'Plan Ahead' offset tool";
    else if (archetype === "Foodie Footprint")
      starter_mission =
        "Try 3 plant-based dinners this week as Green Actions";
    else if (archetype === "Shopaholic Spender")
      starter_mission =
        "Use the receipt scanner on your next online order";
    else starter_mission = "Pick any category and log it daily for a week";

    // 5. Use Genkit to generate personalized welcome + starter mission
    try {
      const response = await generateWithTimeout({
        model: GREENIE_MODEL,
        messages: [
          { role: "system", content: [{ text: "You are a helpful assistant. Return ONLY raw JSON, no markdown." }] },
          {
            role: "user", content: [{
              text: `Given a user with a baseline carbon footprint of ${baseline_monthly_kg} kg CO2 per month and the Carbon Archetype "${archetype}":
Generate a JSON object with two fields:
1. "welcome_statement": 2-3 sentences translating their ${baseline_monthly_kg} kg monthly emissions into a relatable real-world equivalent.
2. "starter_mission": one specific, achievable first action tied to their archetype "${archetype}".
Return ONLY the raw JSON object.` }]
          }
        ],
        config: { temperature: 0.7 },
      });

      const resJSON = JSON.parse(response.text);
      if (resJSON.welcome_statement) welcome_statement = resJSON.welcome_statement;
      if (resJSON.starter_mission) starter_mission = resJSON.starter_mission;
    } catch (err) {
      console.log("Using basic local templates for account creation.");
    }

    // 6. Return everything
    const savings_ledger = [
      {
        action_description: "Welcome Bonus — Account Opened",
        co2_saved_kg: 5,
        status: "available",
      },
    ];

    // 7. Initialize user in Firestore
    try {
      const userRef = db.collection("users").doc(uid);
      await userRef.set({
        logging_streak: 0,
        last_log_date: "",
        baseline_monthly_kg,
        monthly_budget_kg: rung2,
        archetype,
        created_at: FieldValue.serverTimestamp(),
      });

      // Add initial savings to a subcollection
      await userRef.collection("savings_ledger").add({
        ...savings_ledger[0],
        created_at: FieldValue.serverTimestamp(),
      });
    } catch (dbErr) {
      console.error("Failed to write to Firestore:", dbErr);
    }

    return res.json({
      uid,
      baseline_monthly_kg,
      monthly_budget_kg: rung2,
      ladder,
      comparison,
      archetype,
      category_breakdown: { transport, homeEnergy, diet, shopping },
      welcome_statement,
      starter_mission,
      savings_ledger,
    });
  } catch (error: any) {
    console.error("Account creation error:", error);
    return res.status(500).json({ error: error.message || "Internal server error" });
  }
});

app.get("/api/getAccount", async (req, res) => {
  try {
    const { uid } = req.query;
    if (!uid || typeof uid !== "string") {
      return res.status(400).json({ error: "UID required" });
    }
    const doc = await db.collection("users").doc(uid).get();
    if (!doc.exists) {
      return res.status(404).json({ error: "User not found" });
    }
    // We only need the basic footprint info stored in the user doc
    const data = doc.data() as any;
    
    // We also need to fetch the initial savings_ledger if it exists
    const savingsSnap = await db.collection("users").doc(uid).collection("savings_ledger").orderBy("created_at", "asc").limit(1).get();
    let initialSavings = [];
    if (!savingsSnap.empty) {
      initialSavings.push(savingsSnap.docs[0].data());
    }

    // Reconstruct the AccountReveal object expected by the frontend
    const accountReveal = {
      uid,
      baseline_monthly_kg: data.baseline_monthly_kg || 0,
      monthly_budget_kg: data.monthly_budget_kg || 0,
      archetype: data.archetype || "Unknown",
      // We don't save the full ladder/comparison/welcome text to Firestore currently, 
      // so we provide defaults to pass the typescript checks, 
      // but the Dashboard relies mostly on monthly_budget_kg and archetype.
      ladder: ["", "", "", ""],
      comparison: { text: "Returning user", type: "better" as "better" },
      category_breakdown: { transport: 0, homeEnergy: 0, diet: 0, shopping: 0 },
      welcome_statement: "Welcome back to CarbonLedger!",
      starter_mission: "Log your first activity of the week.",
      savings_ledger: initialSavings
    };
    
    res.json(accountReveal);
  } catch (error) {
    console.error("Error fetching account:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

app.post("/api/deleteAccount", async (req, res) => {
  try {
    const { uid } = req.body;
    if (!uid) {
      return res.status(400).json({ error: "UID required" });
    }

    // 1. Delete user from Authentication
    try {
      await getAuth().deleteUser(uid);
    } catch (authErr: any) {
      console.warn("Failed to delete user from Auth, continuing to delete data:", authErr);
    }

    // 2. Delete user document from Firestore (subcollections won't be deleted automatically
    // but for this MVP, deleting the main document is sufficient to break the linkage)
    await db.collection("users").doc(uid).delete();

    res.json({ success: true });
  } catch (error) {
    console.error("Error deleting account:", error);
    res.status(500).json({ error: "Failed to delete account" });
  }
});

// ══════════════════════════════════════════════════════════
//  API: ONBOARDING CHAT (Genkit generate, no tool-calling)
// ══════════════════════════════════════════════════════════

app.post("/api/onboardingChat", async (req, res) => {
  try {
    const { history } = req.body;
    if (!Array.isArray(history)) {
      return res
        .status(400)
        .json({ error: "Invalid request format: history is required" });
    }

    const systemPrompt = `You are Greenie, a warm, slightly witty personal carbon banker for an app called CarbonLedger. During onboarding, your goal is to learn about the user's lifestyle. We need to learn exactly 7 things: (1) name, (2) location (city/country), (3) household (size), (4) transport (modes + weekly distances), (5) energy (electricity, AC/heating use, cooking fuel), (6) diet (veg/non-veg frequency), (7) shopping (rough frequency of online orders/big purchases). 

Important rules:
1. First, ask the user for their name if you don't know it. Once you know their name, use it professionally in your conversation.
2. Only ask about ONE new topic per reply.
3. Keep it purely conversational and human-friendly. DO NOT output JSON in the middle of the conversation.
4. When you have fully gathered all 7 pieces of information, your response MUST conclude with a special phrase followed by a JSON object block formatted exactly like this:

ONBOARDING_COMPLETE: 
\`\`\`json
{
  "city": "...",
  "householdSize": 2,
  "transport": "...",
  "homeEnergy": "...",
  "diet": "...",
  "shopping": "..."
}
\`\`\``;

    // Build Genkit messages
    let prompt = "";
    let historySubset = [];

    if (history.length === 0) {
      // First message: bootstrap the conversation
      prompt =
        "Hello! Let's start the onboarding carbon interview. Introduce yourself as Greenie, the custom Carbon Banker for CarbonLedger. Ask me for my name first to get started.";
    } else {
      // Convert history
      const mapped = history.map((item: any) => ({
        role: item.role === "user" ? "user" : "model",
        content: item.content || "",
      }));

      // Find the last user message to use as the prompt
      const lastUserIdx = mapped.length - 1;
      prompt = mapped[lastUserIdx]?.content || "Continue";
      historySubset = mapped.slice(0, lastUserIdx);
    }

    const messages = toGenkitMessages(systemPrompt, historySubset, prompt);

    try {
      const response = await generateWithTimeout({
        model: GREENIE_MODEL,
        messages: messages,
        config: { temperature: 0.7 },
      });

      let responseText = response.text || "I'm sorry, I couldn't process that.";
      let isComplete = false;
      let finalProfile = null;

      if (responseText.includes("ONBOARDING_COMPLETE")) {
        isComplete = true;
        const jsonMatch = responseText.match(
          /```(?:json)?\s*([\s\S]*?)\s*```/i
        );
        if (jsonMatch) {
          try {
            finalProfile = JSON.parse(jsonMatch[1]);
          } catch (e) {
            console.error("Failed to parse onboarding JSON profile", e);
          }
        }
        responseText = responseText.split("ONBOARDING_COMPLETE")[0].trim();
      }

      // Detect extracted state
      const fullHistory = [
        ...history.map((item: any) => ({
          role: item.role,
          content: item.content,
        })),
        { role: "model", content: responseText },
      ];
      const extracted_state = detectExtractedState(fullHistory);

      return res.json({
        text: responseText,
        extracted_state,
        is_complete: isComplete,
        final_profile: finalProfile,
        isFallback: false,
      });
    } catch (aiError: any) {
      console.log(
        "Genkit AI unavailable, falling back to local conversation engine.",
        aiError.message
      );
      const responseText = getFallbackResponse(history);
      const extracted_state = detectExtractedState(history);
      return res.json({
        text: responseText,
        extracted_state,
        isFallback: true,
        error: aiError.message,
      });
    }
  } catch (error: any) {
    console.log("Onboarding error, transitioning to fallback.");
    try {
      const { history } = req.body;
      const responseText = getFallbackResponse(history || []);
      const extracted_state = detectExtractedState(history || []);
      return res.json({
        text: responseText,
        extracted_state,
        isFallback: true,
        error: error.message,
      });
    } catch (e) {
      return res
        .status(500)
        .json({ error: "Something went wrong on the server" });
    }
  }
});

// ══════════════════════════════════════════════════════════
//  API: LOG ACTIVITY — THE AGENT ENDPOINT
//  Greenie uses the log_carbon_activities tool autonomously.
//  No more forced JSON prompts or regex parsing!
// ══════════════════════════════════════════════════════════

app.post("/api/logActivity", async (req, res) => {
  try {
    const { uid, history, input_method } = req.body;
    if (!uid || !history || !Array.isArray(history)) {
      return res
        .status(400)
        .json({ error: "Missing uid or invalid history array" });
    }

    // ── Streak Logic (Firestore) ──
    const userRef = db.collection("users").doc(uid);
    const userDoc = await userRef.get();
    let userData = userDoc.exists ? userDoc.data() : { logging_streak: 0, last_log_date: "" };

    if (!userDoc.exists) {
      await userRef.set(userData as any);
    }

    const todayStr = new Date().toISOString().split("T")[0];
    let justHitStreak: string | null = null;
    const lastDate = userData?.last_log_date;

    if (lastDate !== todayStr) {
      let newStreak = userData?.logging_streak || 0;
      if (lastDate) {
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayStr = yesterday.toISOString().split("T")[0];
        if (lastDate === yesterdayStr) {
          newStreak += 1;
        } else {
          newStreak = 1;
        }
      } else {
        newStreak = 1;
      }

      await userRef.update({
        logging_streak: newStreak,
        last_log_date: todayStr
      });

      if ([3, 7, 14, 30].includes(newStreak)) {
        justHitStreak = `🔥 ${newStreak}-day streak!`;
      }
      userData!.logging_streak = newStreak;
    }

    // ── Prepare conversation history for Genkit ──
    const validMessages = history.filter(
      (msg: any) => msg.type === "user" || msg.type === "ai"
    );

    if (validMessages.length === 0) {
      return res.json({
        text: "Tell me about your day and I'll log your carbon activities!",
        logged: [],
        added_co2_kg: 0,
        streak: userData!.logging_streak,
      });
    }

    // Convert to Genkit format: split into history + prompt
    const mapped = validMessages.map((msg: any) => ({
      role: msg.type === "user" ? "user" : "model",
      content: msg.text || "[User uploaded a photo]",
    }));

    // Last message becomes the prompt, everything before is history
    const lastMessage = mapped[mapped.length - 1];
    const priorMessages = mapped.slice(0, -1);
    const prompt = `[uid: ${uid}] ${lastMessage.content}`;

    const systemPrompt = `You are Greenie, the CarbonLedger AI carbon banker. You are warm, encouraging, professional, and conversational.
You have access to a suite of tools. The user's UID is provided in their prompt as [uid: <UID>]. You MUST extract this uid and pass it to any tool you use.

Your Tools:
1. log_carbon_activities: Use when the user describes doing an activity (driving, eating, buying).
2. check_savings_balance: Use when the user asks how much carbon savings they have available.
3. plan_offset: Use when the user asks if they have enough savings to offset a future activity (like a flight or trip).
4. get_category_breakdown: Use when the user asks for a summary of their emissions this month or where they are spending the most.
5. log_green_action: Use when the user specifically mentions doing a positive green action (e.g. skipped a car trip, ate a vegan meal).
6. getWeeklyInsight: Use when the user asks how their week is going, or asks for their weekly statement.

Your text response should:
1. Acknowledge the user naturally.
2. Provide a personalized carbon insight or answer their question based on the tool results.
3. Ask a relevant follow-up question OR appreciate their green choices.

If the user is just chatting (greetings, questions, etc.) and no tool is needed, respond conversationally.

Valid subcategories for the log_carbon_activities tool:
${VALID_SUBCATEGORIES.join(", ")}`;

    const messages = toGenkitMessages(systemPrompt, priorMessages, prompt);

    // ── Reset tool accumulator and run the Agent ──
    _toolLoggedItems = [];

    try {
      const response = await generateWithTimeout({
        model: GREENIE_MODEL,
        messages: messages,
        tools: [
          logActivitiesTool,
          checkSavingsBalanceTool,
          planOffsetTool,
          getCategoryBreakdownTool,
          logGreenActionTool,
          getWeeklyInsightTool
        ],
        config: { temperature: 0.3 },
      });

      // The agent has spoken! Get conversational text.
      let replyText = response.text || "Got it! Anything else?";

      // Append streak milestone if hit
      if (justHitStreak) {
        replyText += `\n\n${justHitStreak}`;
      }

      // Build the logged items with metadata from the tool's accumulator
      const logged = _toolLoggedItems.map((t) => ({
        ...t,
        input_method: input_method || "text",
        date: new Date().toISOString(),
      }));

      const total_co2_kg = logged.reduce((acc, t) => acc + t.co2_kg, 0);

      return res.json({
        text: replyText,
        logged,
        added_co2_kg: total_co2_kg,
        streak: userData!.logging_streak,
      });
    } catch (aiError: any) {
      console.error("Genkit Agent error, falling back to basic response:", aiError.message);

      // Graceful fallback: still return a response even if AI fails
      return res.json({
        text: "I'm having trouble connecting to my servers right now. Please try again in a moment!",
        logged: [],
        added_co2_kg: 0,
        streak: userData!.logging_streak,
        error: aiError.message,
      });
    }
  } catch (error: any) {
    console.error("Error in logActivity:", error);
    return res
      .status(500)
      .json({ error: error.message || "Failed to log activity" });
  }
});

// ══════════════════════════════════════════════════════════
//  API: DAILY BRIEFING
// ══════════════════════════════════════════════════════════

app.post("/api/dailyBriefing", async (req, res) => {
  try {
    const { uid, transactions, health, archetype } = req.body;

    const dayOfWeek = new Date().toLocaleDateString("en-US", {
      weekday: "long",
    });
    const totalToday = (transactions || []).reduce(
      (acc: number, t: any) => acc + (t.co2_kg || 0),
      0
    );
    const topCategory =
      transactions?.length > 0
        ? transactions.sort((a: any, b: any) => b.co2_kg - a.co2_kg)[0]
          ?.category || "general"
        : "none";

    // Template fallbacks
    const templates: Record<string, string> = {
      thriving: `Happy ${dayOfWeek}! You're under pace this month — keep this momentum going. ${totalToday > 0
          ? `Today you've logged ${totalToday.toFixed(1)} kg so far.`
          : "No activities logged yet today — a clean slate!"
        }`,
      steady: `Good ${dayOfWeek}! You're tracking close to your monthly pace. ${totalToday > 0
          ? `${totalToday.toFixed(1)} kg logged today, mostly from ${topCategory}.`
          : "Log your first activity to stay on track!"
        }`,
      wilting: `Hey there, it's ${dayOfWeek}. You're running a bit ahead of pace this month — but small swaps today can make a difference. ${totalToday > 0
          ? `So far today: ${totalToday.toFixed(1)} kg.`
          : "Start fresh today — every green choice counts!"
        }`,
    };

    let briefing = templates[health] || templates.steady;

    if (transactions?.length > 0) {
      try {
        const recentItems = transactions
          .slice(-5)
          .map(
            (t: any) =>
              `${t.subcategory}: ${t.quantity} ${t.unit} (${t.co2_kg.toFixed(1)} kg CO₂)`
          )
          .join(", ");

        const response = await generateWithTimeout({
          model: GREENIE_MODEL,
          messages: [
            { role: "system", content: [{ text: "You are Greenie, a warm, encouraging carbon banker." }] },
            {
              role: "user", content: [{
                text: `Generate ONE short sentence (max 30 words) as a daily briefing. Context:
- Today is ${dayOfWeek}
- Their carbon archetype is "${archetype}"
- Health status: ${health} (thriving = under pace, steady = near pace, wilting = over pace)
- Recent activities: ${recentItems}
- Total today: ${totalToday.toFixed(1)} kg CO₂
Be specific about their recent activity. Be warm but not preachy. Return ONLY the sentence, no quotes.` }]
            }
          ],
          config: { temperature: 0.8 },
        });

        const aiText = response.text?.trim();
        if (aiText && aiText.length > 10 && aiText.length < 200) {
          briefing = aiText;
        }
      } catch (err) {
        console.log("Daily briefing AI unavailable, using template.");
      }
    }

    return res.json({ briefing });
  } catch (error: any) {
    return res.json({
      briefing:
        "Welcome back! Log your activities to track your carbon journey.",
    });
  }
});

// ══════════════════════════════════════════════════════════
//  API: SMART RECEIPT & PHOTO SCANNER
// ════════════���═════════════════════════════════════════════

app.post("/api/saveTryNextTime", async (req, res) => {
  try {
    const { uid, swap } = req.body;
    await db.collection("users").doc(uid).collection("try_next_time").add({
      ...swap,
      status: "pending",
      date_suggested: FieldValue.serverTimestamp()
    });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: "Failed to save swap" });
  }
});

app.post("/api/scanImage", async (req, res) => {
  try {
    const { uid, image_base64 } = req.body;
    
    // Fetch pending swaps
    let pendingSwapsStr = "";
    try {
      const snapshot = await db.collection("users").doc(uid).collection("try_next_time")
        .where("status", "==", "pending").get();
      const swaps: any[] = [];
      snapshot.forEach(doc => swaps.push({ id: doc.id, ...doc.data() }));
      if (swaps.length > 0) {
        pendingSwapsStr = "User's pending 'Try Next Time' ideas: " + 
          swaps.map(s => `[ID: ${s.id}] Try ${s.alternative} instead of ${s.original_item}`).join("; ");
      }
    } catch(e) {}

    const systemPrompt = `You are CarbonLedger's visual scanner. Classify the image as one of: grocery_receipt, meal_photo, shopping_receipt, utility_bill, unclear.
For grocery_receipt — for each food/grocery line item, extract item_name, category='Food', subcategory from [Meat & Seafood, Dairy & Eggs, Produce, Grains & Bakery, Packaged/Processed, Beverages, Plant-based Substitute], and estimated_kg_co2 (e.g., beef ~27-60kg/kg, cheese ~9-21, poultry ~6-10, milk ~2-3, lentils ~1-2, produce ~0.5-2). Set is_smart_pick=true for plant-based, local, or minimally-packaged items.
For meal_photo — identify components, estimate portions, return one combined Food item or 2-3 components with estimated_kg_co2.
For shopping_receipt — extract item_name, category='Shopping', subcategory from [Online order (small), Online order (electronics), Clothing item], and estimated_kg_co2.
For utility_bill — extract billing quantity (e.g. '320 kWh'), category='Energy', subcategory='Electricity (general)', return estimated_kg_co2 (assume ~0.4 kg/kWh if not specified).
For unclear — return only {scan_type: 'unclear'}.
Additionally, identify 1-2 highest-CO2 items and for each return swap_suggestion: {original_item, alternative, estimated_savings_kg}.
${pendingSwapsStr ? `\nIMPORTANT: ${pendingSwapsStr}\nIf any item in the new scan fulfills a pending suggestion, include matched_try_next_time_id in that item's JSON.` : ''}
Respond ONLY with JSON: { "scan_type": "...", "items": [...], "swap_suggestions": [...] }`;

//     const ggai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });
//     const [mimeInfo, b64Data] = image_base64.split(",");
//     const mimeType = mimeInfo.replace("data:", "").replace(";base64", "");

//     const response = await ggai.models.generateContent({
//       model: "gemini-2.5-flash",
//       contents: [
//         {
//           role: "user",
//           parts: [
//             { text: systemPrompt + "\n\nScan this image and extract the data." },
//             { inlineData: { data: b64Data, mimeType } }
//           ]
//         }
//       ],
//       config: { temperature: 0.2 },
//     });

//     let rawJson = response.text || "{}";

    const response = await openai.chat.completions.create({
      model: "qwen-vl-plus",
      messages: [
        {
          role: "user",
          content: [
            {
              type: "image_url",
              image_url: {
                "url": image_base64
              }
            },
            {
              type: "text",
              text: systemPrompt + "\n\nScan this image and extract the data."
            }
          ]
        }
      ]
    });

    let rawJson = response.choices[0].message.content || "{}";
    const match = rawJson.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
    if (match) rawJson = match[1];
    const data = JSON.parse(rawJson);

    let celebratory_note = "";
    
    // Process matched swaps
    if (data.items && Array.isArray(data.items)) {
      for (const item of data.items) {
        if (item.matched_try_next_time_id) {
          try {
            const swapRef = db.collection("users").doc(uid).collection("try_next_time").doc(item.matched_try_next_time_id);
            const swapDoc = await swapRef.get();
            if (swapDoc.exists && swapDoc.data()?.status === "pending") {
              await swapRef.update({ status: "matched" });
              const savings = swapDoc.data()?.estimated_savings_kg || 0;
              const alt = swapDoc.data()?.alternative || "a smart swap";
              await db.collection("users").doc(uid).collection("savings_ledger").add({
                action_description: `Smart Swap: switched to ${alt}`,
                co2_saved_kg: savings,
                status: "available",
                created_at: FieldValue.serverTimestamp()
              });
              celebratory_note = `You actually went with ${alt} — nice! +${savings} kg added to your Savings Bank 🎉`;
            }
          } catch(e) {}
        }
      }
    }
    
    if (celebratory_note) {
      data.celebratory_note = celebratory_note;
    }

    res.json(data);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: "Failed to scan image" });
  }
});

app.post("/api/saveScanResults", async (req, res) => {
  try {
    const { uid, items, receipt_image_base64 } = req.body;
    const receipt_id = "receipt_" + Date.now();
    let total_kg = 0;
    let smart_picks_count = 0;
    let swaps_matched_count = 0;
    
    const thumbnail = receipt_image_base64;

    const savedTransactions: any[] = [];
    const batch = db.batch();
    for (const item of items) {
      total_kg += item.estimated_kg_co2;
      if (item.is_smart_pick) smart_picks_count++;
      if (item.matched_try_next_time_id) swaps_matched_count++;
      
      const txRef = db.collection("users").doc(uid).collection("transactions").doc();
      const newTx = {
        id: txRef.id,
        category: item.category,
        subcategory: item.subcategory || item.category,
        description: item.item_name,
        quantity: 1,
        unit: "scan",
        co2_kg: item.estimated_kg_co2,
        input_method: "photo",
        receipt_id,
        receipt_thumbnail_url: thumbnail,
        is_smart_pick: item.is_smart_pick || false,
        timestamp: new Date().toISOString(),
      };
      batch.set(txRef, {
        ...newTx,
        timestamp: FieldValue.serverTimestamp(),
      });
      savedTransactions.push(newTx);
    }

    const userRef = db.collection("users").doc(uid);
    batch.update(userRef, {
      current_month_total_kg: FieldValue.increment(total_kg)
    });
    
    await batch.commit();

    const userDoc = await userRef.get();
    const current = userDoc.data()?.current_month_total_kg || 0;
    const remaining_budget_kg = 250 - current;

    res.json({
      total_kg,
      remaining_budget_kg,
      smart_picks_count,
      swaps_matched_count,
      saved_transactions: savedTransactions
    });
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: "Failed to save scan results" });
  }
});

// ══════════════════════════════════════════════════════════
//  API: CARBON SAVINGS BANK (PHASE 6)
// ══════════════════════════════════════════════════════════

app.post("/api/logGreenAction", async (req, res) => {
  try {
    const { uid, action_description, is_custom } = req.body;
    let estimated_savings_kg = req.body.estimated_savings_kg;

    if (is_custom) {
      const response = await generateWithTimeout({
        model: GREENIE_MODEL,
        messages: [{ role: "user", content: [{ text: `Estimate the CO2 savings in kg for this green action: "${action_description}". Return ONLY a number.` }] }],
        config: { temperature: 0.1 },
      });
      estimated_savings_kg = parseFloat(response.text?.trim() || "0");
    }

    if (!estimated_savings_kg || isNaN(estimated_savings_kg)) {
      estimated_savings_kg = 1.0;
    }

    await db.collection("users").doc(uid).collection("savings_ledger").add({
      action_description,
      co2_saved_kg: estimated_savings_kg,
      status: "available",
      created_at: FieldValue.serverTimestamp()
    });

    res.json({ success: true, estimated_savings_kg });
  } catch (error) {
    res.status(500).json({ error: "Failed to log action" });
  }
});

app.post("/api/planOffset", async (req, res) => {
  try {
    const { uid, activity_description, target_date } = req.body;
    
    const response = await generateWithTimeout({
      model: GREENIE_MODEL,
      messages: [{ role: "user", content: [{ text: `Estimate the CO2 footprint in kg for this planned activity: "${activity_description}". Return ONLY a number.` }] }],
      config: { temperature: 0.1 },
    });
    
    let estimated_kg = parseFloat(response.text?.trim() || "0");
    if (!estimated_kg || isNaN(estimated_kg)) estimated_kg = 50.0;

    const snapshot = await db.collection("users").doc(uid).collection("savings_ledger").where("status", "==", "available").get();
    let total_available = 0;
    snapshot.forEach((doc) => {
      total_available += doc.data().co2_saved_kg || 0;
    });

    const coverage_pct = estimated_kg > 0 ? Math.min((total_available / estimated_kg) * 100, 100) : 100;

    const planRef = await db.collection("users").doc(uid).collection("planned_offsets").add({
      activity_description,
      estimated_kg,
      target_date,
      status: "planning",
      created_at: FieldValue.serverTimestamp()
    });

    res.json({ id: planRef.id, estimated_kg, total_available, coverage_pct });
  } catch (error) {
    res.status(500).json({ error: "Failed to plan offset" });
  }
});

app.post("/api/lockInOffset", async (req, res) => {
  try {
    const { uid, plan_id, estimated_kg } = req.body;
    
    const snapshot = await db.collection("users").doc(uid).collection("savings_ledger").where("status", "==", "available").orderBy("created_at", "asc").get();
    
    let locked_amount = 0;
    const batch = db.batch();
    
    for (const doc of snapshot.docs) {
      if (locked_amount >= estimated_kg) break;
      
      const itemKg = doc.data().co2_saved_kg || 0;
      batch.update(doc.ref, {
        status: "reserved",
        reserved_for: plan_id
      });
      locked_amount += itemKg;
    }

    const planRef = db.collection("users").doc(uid).collection("planned_offsets").doc(plan_id);
    batch.update(planRef, { status: "reserved" });
    
    await batch.commit();
    res.json({ success: true, locked_amount });
  } catch (error) {
    res.status(500).json({ error: "Failed to lock in" });
  }
});

app.post("/api/settleOffset", async (req, res) => {
  try {
    const { uid, plan_id, confirmed } = req.body;
    
    const snapshot = await db.collection("users").doc(uid).collection("savings_ledger").where("reserved_for", "==", plan_id).get();
    const batch = db.batch();
    
    snapshot.forEach(doc => {
      batch.update(doc.ref, {
        status: confirmed ? "redeemed" : "available",
        reserved_for: confirmed ? plan_id : FieldValue.delete()
      });
    });

    const planRef = db.collection("users").doc(uid).collection("planned_offsets").doc(plan_id);
    batch.update(planRef, { status: confirmed ? "completed" : "cancelled" });
    
    await batch.commit();
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: "Failed to settle offset" });
  }
});

app.get("/api/getSavingsLedger", async (req, res) => {
  try {
    const { uid } = req.query;
    if (!uid) return res.status(400).json({ error: "Missing uid" });

    const ledgerSnap = await db.collection("users").doc(uid as string).collection("savings_ledger").orderBy("created_at", "desc").get();
    const ledger = ledgerSnap.docs.map(d => ({ id: d.id, ...d.data() }));

    const plansSnap = await db.collection("users").doc(uid as string).collection("planned_offsets").orderBy("created_at", "desc").get();
    const plans = plansSnap.docs.map(d => ({ id: d.id, ...d.data() }));

    res.json({ ledger, plans });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch ledger" });
  }
});

// ══════════════════════════════════════════════════════════
//  VITE DEV SERVER + START
// ══════════════════════════════════════════════════════════

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`🍃 CarbonLedger Genkit Agent running on http://localhost:${PORT}`);
    console.log(`   Model: ${GREENIE_MODEL}`);
    console.log(`   Tools: [log_carbon_activities]`);
  });
}

startServer();
