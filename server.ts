/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Lazy-initialized Gemini client to prevent crash on missing API key
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key || key === "MY_GEMINI_API_KEY" || key.trim() === "") {
      throw new Error("GEMINI_API_KEY environment variable is required. Configure it via the Secrets panel.");
    }
    aiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiClient;
}

// API Routes
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", time: new Date().toISOString() });
});

// Heuristic fallback generator when Gemini API Key is missing or fails
function getHeuristicRecommendations(profile: any, rooms: any[], security: any) {
  const totalWatts = rooms.reduce((acc, room) => {
    return acc + (room.appliances || []).reduce((roomAcc: number, app: any) => {
      return roomAcc + (Number(app.wattage || 0) * Number(app.hoursPerDay || 0) * Number(app.quantity || 1));
    }, 0);
  }, 0);
  const dailyKwh = totalWatts / 1000;
  const monthlyKwh = dailyKwh * 30;
  
  // Custom tips based on appliances
  const tips = [
    {
      title: "Optimize Fridge Temperature",
      description: "Set your refrigerator to 37°F (3°C) and your freezer to 0°F (-18°C) to maximize efficiency.",
      impact: "Saves up to $5/month",
      difficulty: "Easy"
    },
    {
      title: "Eliminate Phantom Load",
      description: "Unplug media consoles and chargers when not in use. They draw 'vampire' power continuously.",
      impact: "Saves up to $8/month",
      difficulty: "Easy"
    }
  ];

  // Specific room actions
  const upgrades = [];
  let containsOldBulbs = false;
  let hasHighAcUse = false;

  rooms.forEach(room => {
    (room.appliances || []).forEach((app: any) => {
      if (app.name.toLowerCase().includes("bulb") || app.name.toLowerCase().includes("light")) {
        if (Number(app.wattage) > 15 && !app.isEnergyStar) {
          containsOldBulbs = true;
          upgrades.push({
            room: room.name,
            currentAppliance: `${app.quantity}x ${app.name} (${app.wattage}W)`,
            recommendedAppliance: "Energy Star LED Bulbs (9W)",
            estimatedCost: 15,
            monthlySavingsUSD: Math.round((Number(app.wattage) - 9) * Number(app.hoursPerDay) * Number(app.quantity) * 30 * 0.15 / 1000 * 10) / 10,
            paybackMonths: 3
          });
        }
      }
      if (app.name.toLowerCase().includes("air cond") || app.name.toLowerCase().includes("ac") || app.name.toLowerCase().includes("heater")) {
        if (Number(app.hoursPerDay) > 4) {
          hasHighAcUse = true;
        }
      }
    });
  });

  if (hasHighAcUse) {
    tips.push({
      title: "Smart Airflow Management",
      description: "Use ceiling fans in counterclockwise direction to circulate cool air, and clean filters monthly.",
      impact: "Reduces HVAC costs by 15%",
      difficulty: "Medium"
    });
  }

  if (upgrades.length === 0) {
    upgrades.push({
      room: rooms[0]?.name || "General",
      currentAppliance: "Standard non-Energy Star Appliances",
      recommendedAppliance: "Energy Star Certified Alternatives",
      estimatedCost: 150,
      monthlySavingsUSD: 12.5,
      paybackMonths: 12
    });
  }

  // Schedules
  const schedules = [
    {
      timeRange: "10:00 PM - 06:00 AM",
      action: "Run high-draw appliances (dishwasher, washing machine) during off-peak hours.",
      savingsExplanation: "Utility rates are often 30-50% cheaper overnight during off-peak windows."
    }
  ];

  if (hasHighAcUse) {
    schedules.push({
      timeRange: "01:00 PM - 06:00 PM",
      action: "Pre-cool your apartment in the morning and raise the thermostat by 3-4 degrees during peak hours.",
      savingsExplanation: "Avoids high-demand surcharges and prevents HVAC strain during the hottest times."
    });
  }

  const securityReview = security.localEncryptionEnabled && security.anonymizePeerData
    ? "Excellent. Your usage metrics and appliance rosters are fully encrypted locally via client keys and sanitized prior to benchmark submissions. James & Brian's cybersecurity shield is active."
    : "Basic. Data is transmitted via standard HTTPS, but local storage is unencrypted. Enable local encryption in the Cybersecurity & Privacy panel to safeguard appliance metadata.";

  return {
    dailyTips: tips,
    applianceUpgrades: upgrades,
    smartSchedules: schedules,
    estimatedSavingsUSD: Math.round(monthlyKwh * 0.18 * (profile.targetSavingsPercentage / 100) * 10) / 10 || 18.5,
    securityReview: securityReview,
    isSimulated: true
  };
}

// Resilient wrapper to retry Gemini requests during high demand/transient spikes (e.g. 503 Unavailable)
async function generateContentWithRetry(ai: any, params: any, retries = 2, delayMs = 1200): Promise<any> {
  try {
    return await ai.models.generateContent(params);
  } catch (error: any) {
    const errorMsg = String(error.message || "");
    const status = Number(error.status || error.code || 0);
    const isTransient = status === 503 || status === 429 || errorMsg.includes("503") || errorMsg.includes("UNAVAILABLE") || errorMsg.includes("RESOURCE_EXHAUSTED");
    
    if (retries > 0 && isTransient) {
      console.warn(`Gemini API experiencing temporary demand spike (${status || "503"}). Retrying in ${delayMs}ms... (${retries} attempts left)`);
      await new Promise(resolve => setTimeout(resolve, delayMs));
      return generateContentWithRetry(ai, params, retries - 1, delayMs * 1.5);
    }
    throw error;
  }
}

// POST endpoint for recommendations (uses Gemini if key exists, otherwise falls back to heuristics gracefully)
app.post("/api/advisor/recommendations", async (req, res) => {
  const { profile, rooms, security } = req.body;
  
  if (!profile || !rooms || rooms.length === 0) {
    return res.status(400).json({ error: "Missing user profile or room-level appliance configuration." });
  }

  try {
    const ai = getGeminiClient();

    // Prepare text prompt with the apartment configuration
    const totalWatts = rooms.reduce((acc, room) => {
      return acc + (room.appliances || []).reduce((roomAcc: number, app: any) => {
        return roomAcc + (Number(app.wattage || 0) * Number(app.hoursPerDay || 0) * Number(app.quantity || 1));
      }, 0);
    }, 0);

    const prompt = `
      You are an expert, smart-energy advisor specialized in helping apartment tenants reduce their utility bills and carbon footprints without buying expensive smart-home hardware (SDG 7 Energy Efficiency).
      Given the following apartment profile and room-level appliance logs, generate highly tailored, creative, actionable energy efficiency advice.
      
      Apartment Profile:
      - Household Size: ${profile.householdSize} people
      - Occupancy Factor: ${profile.occupancyFactor} (1.0 means fully occupied all day, 0.5 means working away)
      - Current Monthly Electric Bill: $${profile.monthlyElectricityBill} USD
      - Target Savings: ${profile.targetSavingsPercentage}%
      - Region: ${profile.region}
      - Estimated current calculated active wattage load: ${totalWatts} Watts
      
      Rooms and Appliance Profiles:
      ${JSON.stringify(rooms, null, 2)}
      
      Security & Encryption Preference:
      - Local Encryption Enabled: ${security.localEncryptionEnabled}
      - Anonymize Peer Comparison Data: ${security.anonymizePeerData}
      - Cybersecurity standard check.

      Provide your response in raw structured JSON. The response MUST strictly follow the schema:
      {
        "dailyTips": [
          { "title": "...", "description": "...", "impact": "Saves $X/mo", "difficulty": "Easy|Medium|Hard" }
        ],
        "applianceUpgrades": [
          { "room": "...", "currentAppliance": "...", "recommendedAppliance": "...", "estimatedCost": number, "monthlySavingsUSD": number, "paybackMonths": number }
        ],
        "smartSchedules": [
          { "timeRange": "...", "action": "...", "savingsExplanation": "..." }
        ],
        "estimatedSavingsUSD": number,
        "securityReview": "..."
      }

      Keep tips highly contextualized based on the specific room names and appliance types submitted. Ensure suggestions are advisory-focused (no unrequested direct control/automation hardware).
    `;

    const response = await generateContentWithRetry(ai, {
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            dailyTips: {
              type: Type.ARRAY,
              description: "Short, impactful behavioral habits customized to user's rooms.",
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  description: { type: Type.STRING },
                  impact: { type: Type.STRING },
                  difficulty: { type: Type.STRING }
                },
                required: ["title", "description", "impact", "difficulty"]
              }
            },
            applianceUpgrades: {
              type: Type.ARRAY,
              description: "Suggestions to swap high-draw or incandescent devices for highly efficient versions.",
              items: {
                type: Type.OBJECT,
                properties: {
                  room: { type: Type.STRING },
                  currentAppliance: { type: Type.STRING },
                  recommendedAppliance: { type: Type.STRING },
                  estimatedCost: { type: Type.NUMBER },
                  monthlySavingsUSD: { type: Type.NUMBER },
                  paybackMonths: { type: Type.NUMBER }
                },
                required: ["room", "currentAppliance", "recommendedAppliance", "estimatedCost", "monthlySavingsUSD", "paybackMonths"]
              }
            },
            smartSchedules: {
              type: Type.ARRAY,
              description: "Time-of-use optimization schedules based on household routine and region.",
              items: {
                type: Type.OBJECT,
                properties: {
                  timeRange: { type: Type.STRING },
                  action: { type: Type.STRING },
                  savingsExplanation: { type: Type.STRING }
                },
                required: ["timeRange", "action", "savingsExplanation"]
              }
            },
            estimatedSavingsUSD: {
              type: Type.NUMBER,
              description: "Predicted monthly savings in USD if recommendations are implemented."
            },
            securityReview: {
              type: Type.STRING,
              description: "A cybersecurity brief reviewing the encryption status of their data (referencing James & Brian's cybersecurity shield rules)."
            }
          },
          required: ["dailyTips", "applianceUpgrades", "smartSchedules", "estimatedSavingsUSD", "securityReview"]
        }
      }
    });

    const text = response.text?.trim() || "";
    const resultObj = JSON.parse(text);
    resultObj.isSimulated = false;
    res.json(resultObj);

  } catch (error: any) {
    console.warn("Gemini API call skipped or failed. Falling back to robust heuristic engine.", error.message);
    const fallback = getHeuristicRecommendations(profile, rooms, security);
    res.json(fallback);
  }
});

// Benchmark calculations
app.post("/api/benchmarks", (req, res) => {
  const { profile, rooms } = req.body;
  if (!profile) {
    return res.status(400).json({ error: "Missing user profile." });
  }

  // Calculate user usage in kWh/month
  const totalWatts = (rooms || []).reduce((acc, room) => {
    return acc + (room.appliances || []).reduce((roomAcc: number, app: any) => {
      return roomAcc + (Number(app.wattage || 0) * Number(app.hoursPerDay || 0) * Number(app.quantity || 1));
    }, 0);
  }, 0);

  const userDailyKwh = totalWatts / 1000;
  const userMonthlyKwh = Math.round(userDailyKwh * 30 * 10) / 10;

  // Let's create comparison curves for similar apartments in the neighborhood (simulating SDG 7 dataset analysis)
  const regionMultiplier = profile.region === "Europe" ? 0.8 : profile.region === "Africa (East EAT)" ? 0.5 : 1.2;
  const benchmarkAverageMonthlyKwh = Math.round((280 + (profile.householdSize * 90)) * regionMultiplier);
  const greenTargetKwh = Math.round(benchmarkAverageMonthlyKwh * 0.75);

  const neighbors = [
    { name: "Your Household", kwh: userMonthlyKwh || 180, isUser: true },
    { name: "Green Benchmark (SDG 7)", kwh: greenTargetKwh, isUser: false },
    { name: "Building Average", kwh: benchmarkAverageMonthlyKwh, isUser: false },
    { name: "Apartment 4B (Energy Champion)", kwh: Math.round(greenTargetKwh * 0.9), isUser: false },
    { name: "Apartment 2F", kwh: Math.round(benchmarkAverageMonthlyKwh * 1.15), isUser: false }
  ].sort((a, b) => a.kwh - b.kwh);

  res.json({
    userMonthlyKwh: userMonthlyKwh || 180,
    neighbors,
    comparisonText: userMonthlyKwh < greenTargetKwh 
      ? "Outstanding! Your apartment uses less than the SDG 7 green benchmark."
      : userMonthlyKwh < benchmarkAverageMonthlyKwh 
      ? "Good progress. You use less than the building average, but can save more to hit the green benchmark."
      : "High consumption. Your household usage exceeds the building average. Use the advisor tab to find savings."
  });
});

// Setup Express development or production routing
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Household Energy Efficiency Advisor Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
