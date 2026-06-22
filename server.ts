import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
import fs from "fs";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini safely on server-side
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

const DB_PATH = path.join(process.cwd(), "db_state.json");

// Default initial state
const defaultAPIBenchmarks = [
  {
    id: "fednow-direct",
    name: "FedNow Transact Direct",
    provider: "Federal Reserve Board",
    category: "Payments & Settlement",
    overallScore: 92.5,
    validityIndex: 99.98,
    mcpNativeIndex: 82.0,
    driftIndex: 0.01,
    avgLatency: 35.1,
    throughput: 284000,
    uptime24h: 100.0,
    totalStaked: 48500,
    status: "excellent",
    mcpSchema: {
      name: "fednow_instant_settlement",
      description: "Direct Federal Reserve instant settlement node clearing. Validates certified NIST SP 800-53 security signatures and outputs ISO 20022 formatted legal ledger state.",
      inputSchema: {
        type: "object",
        properties: {
          routing_transit_number: { type: "string", description: "9-digit financial depository identifier" },
          amount_usd_cents: { type: "integer", description: "Transaction value in cents (USD)" },
          legal_verification_salt: { type: "string", description: "Secure hash verifying state-level agency authorization" }
        },
        required: ["routing_transit_number", "amount_usd_cents"]
      }
    },
    endpointUrl: "https://api.frbservices.org/v2/fednow/settlement",
    description: "Official Federal Reserve instant settlement gateway. Enforces government-certified NIST SP 800-53 cryptography and FIPS 140-3 validated HSM modules.",
    govComplianceRating: 99,
    devVelocityRating: 78,
    sovereigntyRegion: "US-Federal Gov Cloud",
    regulatoryFramework: "FedRAMP High / NIST SP 800-53",
    lastAuditedTimestamp: new Date().toISOString()
  },
  {
    id: "stripe-pay",
    name: "Stripe Enterprise Ledger",
    provider: "Stripe Inc.",
    category: "Payments & Ledger",
    overallScore: 97.8,
    validityIndex: 99.90,
    mcpNativeIndex: 99.5,
    driftIndex: 0.15,
    avgLatency: 11.5,
    throughput: 14500,
    uptime24h: 99.98,
    totalStaked: 34200,
    status: "excellent",
    mcpSchema: {
      name: "stripe_charge_customer",
      description: "Natively triggers credit card transactions under strict PCI-DSS and outputs formal tokenized responses for LLM verification.",
      inputSchema: {
        type: "object",
        properties: {
          customer_id: { type: "string", description: "Sub-ledger stripe profile token starting with cus_" },
          amount_cents: { type: "integer", description: "Transaction value in smallest currency denominator (e.g. cents)" },
          idempotency_key: { type: "string", description: "High-entropy transaction guarantee string UUID" }
        },
        required: ["customer_id", "amount_cents"]
      }
    },
    endpointUrl: "https://api.stripe.com/v3/charges",
    description: "Developer native global transactions engine with integrated real-time tax validation and PCI-DSS compliance audits.",
    govComplianceRating: 94,
    devVelocityRating: 99,
    sovereigntyRegion: "US-East & EU-Dublin Multiregion",
    regulatoryFramework: "PCI-DSS Level 1 / SOC2 Type II",
    lastAuditedTimestamp: new Date().toISOString()
  },
  {
    id: "cihi-telemetry",
    name: "CIHI Public Health Gateway",
    provider: "Health Canada / CIHI",
    category: "Sovereign Health Telemetry",
    overallScore: 84.5,
    validityIndex: 98.7,
    mcpNativeIndex: 78.5,
    driftIndex: 1.2,
    avgLatency: 148.5,
    throughput: 620,
    uptime24h: 99.85,
    totalStaked: 12200,
    status: "nominal",
    mcpSchema: {
      name: "submit_health_indicators",
      description: "Direct ledger endpoint for submitting provincial healthcare telemetry indices conforming with Canada Health Act guidelines.",
      inputSchema: {
        type: "object",
        properties: {
          province_code: { type: "string", description: "Two-letter Canadian province/territory code (e.g., ON, BC, QC)" },
          critical_care_occupancy: { type: "integer", description: "Active ICU beds occupied count" }
        },
        required: ["province_code", "critical_care_occupancy"]
      }
    },
    endpointUrl: "https://gateway.cihi.ca/v1/telemetry/provincial",
    description: "Canadian Institute for Health Information telemetry node. Enforces strict local sovereignty: data residency in CAD territory, PIPEDA, and provincial privacy mandates.",
    govComplianceRating: 98,
    devVelocityRating: 70,
    sovereigntyRegion: "Canada Central (Ontario)",
    regulatoryFramework: "PIPEDA / Provincial Health Acts",
    lastAuditedTimestamp: new Date().toISOString()
  },
  {
    id: "tbs-registry",
    name: "Treasury Board Open Registry",
    provider: "Government of Canada",
    category: "Sovereign Directories",
    overallScore: 71.2,
    validityIndex: 82.5,
    mcpNativeIndex: 64.0,
    driftIndex: 14.8,
    avgLatency: 285.2,
    throughput: 740,
    uptime24h: 98.20,
    totalStaked: 8500,
    status: "degraded",
    mcpSchema: {
      name: "query_federal_disbursements",
      description: "Queries high-level federal grants and departmental allocations. Prone to legacy format discrepancies.",
      inputSchema: {
        type: "object",
        properties: {
          fiscal_year: { type: "string", description: "Target budget year query in format YYYY-YYYY" },
          department_identifier: { type: "string", description: "Target federal department acronym (e.g., DND, TBS)" }
        },
        required: ["fiscal_year"]
      }
    },
    endpointUrl: "https://open.canada.ca/api/v2/registry/grants",
    description: "Public disbursements metadata registry. Undergoing standard transitions from legacy SOAP to REST specs. Fails standard schema-adherence tests frequently.",
    govComplianceRating: 93,
    devVelocityRating: 58,
    sovereigntyRegion: "Canada Central (Sovereign)",
    regulatoryFramework: "TBS Directive on Open Government",
    lastAuditedTimestamp: new Date().toISOString()
  },
  {
    id: "gemini-gateway",
    name: "Gemini Real-Time Stream",
    provider: "Google Cloud",
    category: "Cognition Gateway",
    overallScore: 96.2,
    validityIndex: 99.85,
    mcpNativeIndex: 100.0,
    driftIndex: 0.2,
    avgLatency: 122.3,
    throughput: 24500,
    uptime24h: 99.99,
    totalStaked: 28900,
    status: "excellent",
    mcpSchema: {
      name: "gemini_context_injection",
      description: "Direct semantic context injection module supporting multimodal input channels and dynamic tool declarations.",
      inputSchema: {
        type: "object",
        properties: {
          prompt_text: { type: "string", description: "The direct textual instruction string" },
          context_temperature: { type: "number", description: "Controls cognitive randomness between 0.0 and 1.2" }
        },
        required: ["prompt_text"]
      }
    },
    endpointUrl: "https://api.google.com/gemini/v3/live",
    description: "Low-latency context pipeline designed for autonomous systems with dynamic schema declarations and built-in type reflections.",
    govComplianceRating: 91,
    devVelocityRating: 100,
    sovereigntyRegion: "Global Edges / GCP Sovereign Spaces",
    regulatoryFramework: "EU AI Act Compliance Tier 1",
    lastAuditedTimestamp: new Date().toISOString()
  },
  {
    id: "national-grid",
    name: "UK National Grid Dispatch API",
    provider: "National Grid ESO",
    category: "Sovereign Utilities",
    overallScore: 89.4,
    validityIndex: 93.6,
    mcpNativeIndex: 83.5,
    driftIndex: 4.8,
    avgLatency: 92.4,
    throughput: 3100,
    uptime24h: 99.92,
    totalStaked: 14100,
    status: "nominal",
    mcpSchema: {
      name: "fetch_generation_mix",
      description: "Interrogates critical national grid infrastructure generation composition and live carbon intensity indexes.",
      inputSchema: {
        type: "object",
        properties: {
          grid_region: { type: "string", description: "Active ISO region (e.g. SOUTH_WALES, SCOTLAND)" }
        },
        required: []
      }
    },
    endpointUrl: "https://api.nationalgrid.co.uk/v1/generator-mix",
    description: "Critical national grid electricity infrastructure and carbon intensity relays. High physical compliance checks, subject to UK NIS Regulations.",
    govComplianceRating: 97,
    devVelocityRating: 79,
    sovereigntyRegion: "UK-London Protected Enclave",
    regulatoryFramework: "UK NIS / Cyber Assessment Framework",
    lastAuditedTimestamp: new Date().toISOString()
  }
];

const defaultPredictionPools = [
  {
    id: "pool-fednow-latency",
    apiId: "fednow-direct",
    apiName: "FedNow Transact Direct",
    type: "latency",
    title: "Will FedNow clearing gateway keep average latency below 40.0ms for the entire week?",
    conditionDescription: "The 500-ping baseline checks conducted inside the federal Gov Cloud security parameter must maintain an average latency under 40.0ms.",
    yesOdds: 0.92,
    noOdds: 0.08,
    totalPoolStaked: 22500,
    expiryTime: new Date(Date.now() + 86400000 * 3).toISOString(),
    resolved: false,
    outcome: null,
    userInvested: { yesShares: 250, noShares: 0 }
  },
  {
    id: "pool-stripe-fintrac",
    apiId: "stripe-pay",
    apiName: "Stripe Enterprise Ledger",
    type: "auth_validity",
    title: "Will Stripe's new localized sub-ledger node pass the upcoming GDPR/FINTRAC audit?",
    conditionDescription: "Measures if the automated schema validation detects non-compliant cross-border telemetry routing in European endpoints.",
    yesOdds: 0.88,
    noOdds: 0.12,
    totalPoolStaked: 18400,
    expiryTime: new Date(Date.now() + 86400000 * 5).toISOString(),
    resolved: false,
    outcome: null,
    userInvested: { yesShares: 0, noShares: 0 }
  },
  {
    id: "pool-tbs-drift",
    apiId: "tbs-registry",
    apiName: "Treasury Board Open Registry",
    type: "schema_drift",
    title: "Will Canada's Treasury Board API experience critical schema structure drift (>15%) this cycle?",
    conditionDescription: "Triggered if the open government registry API changes payload fields or pagination definitions without backwards-compatibility headers.",
    yesOdds: 0.65,
    noOdds: 0.35,
    totalPoolStaked: 14500,
    expiryTime: new Date(Date.now() + 86400000 * 2).toISOString(),
    resolved: false,
    outcome: null,
    userInvested: { yesShares: 0, noShares: 300 }
  },
  {
    id: "pool-cihi-sovereignty",
    apiId: "cihi-telemetry",
    apiName: "CIHI Public Health Gateway",
    type: "uptime",
    title: "Will provincial health data nodes maintain > 99.8% uptime during peak migration?",
    conditionDescription: "Ensures the double-layered PIPEDA compliance authentication gateway doesn't cause connection timeouts on provincial hospital routers.",
    yesOdds: 0.74,
    noOdds: 0.26,
    totalPoolStaked: 9500,
    expiryTime: new Date(Date.now() + 86400000 * 4).toISOString(),
    resolved: false,
    outcome: null,
    userInvested: { yesShares: 150, noShares: 0 }
  }
];

const defaultTrustNodes = [
  { id: "nexus-local", name: "Local Nexus Gateway", region: "Edge Core", weight: 1.0, trustScore: 100.0, active: true },
  { id: "node-ca-provincial", name: "Sovereign CAD Oracle", region: "Canada Central", weight: 0.8, trustScore: 99.5, active: true },
  { id: "node-us-fedcloud", name: "US GovCloud Enclave", region: "US-Gov-West", weight: 0.9, trustScore: 99.8, active: true },
  { id: "node-eu-privacy", name: "EU Privacy Enclave", region: "EU-Dublin", weight: 0.8, trustScore: 99.2, active: true }
];

// In-Memory state initially loaded from DB
let dbState = {
  userCredits: 5000,
  apiBenchmarks: defaultAPIBenchmarks,
  predictionPools: defaultPredictionPools,
  signalLogs: [] as any[],
  trustNodes: defaultTrustNodes
};

// Load state from local JSON DB
function loadDB() {
  try {
    if (fs.existsSync(DB_PATH)) {
      const raw = fs.readFileSync(DB_PATH, "utf-8");
      dbState = JSON.parse(raw);
      console.log("[DB] State loaded successfully from db_state.json");
    } else {
      saveDB();
    }
  } catch (err) {
    console.error("[DB] Failed to load db_state.json:", err);
  }
}

// Save state to local JSON DB
function saveDB() {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(dbState, null, 2), "utf-8");
  } catch (err) {
    console.error("[DB] Failed to save db_state.json:", err);
  }
}

loadDB();

// Dynamic Schema validator
function validateDynamicSchema(payload: any, schema: any): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  if (!schema || schema.type !== "object") return { valid: true, errors };

  const props = schema.properties || {};
  const req = schema.required || [];

  for (const key of req) {
    if (!(key in payload)) {
      errors.push(`Missing required field: ${key}`);
    }
  }

  for (const [key, val] of Object.entries(payload)) {
    if (props[key]) {
      const expectedType = props[key].type;
      const actualType = typeof val;
      if (expectedType === "integer" && !Number.isInteger(val)) {
        errors.push(`Field ${key} expected integer, got ${actualType}`);
      } else if (expectedType === "number" && actualType !== "number") {
        errors.push(`Field ${key} expected number, got ${actualType}`);
      } else if (expectedType === "string" && actualType !== "string") {
        errors.push(`Field ${key} expected string, got ${actualType}`);
      } else if (expectedType === "boolean" && actualType !== "boolean") {
        errors.push(`Field ${key} expected boolean, got ${actualType}`);
      }
    }
  }

  return { valid: errors.length === 0, errors };
}

// Write telemetry event to the live PGL registry system (GnomLedger)
async function sendPGLTelemetry(apiId: string, apiName: string, eventType: string, latency: number, driftIndex: number, verified: boolean) {
  try {
    const pglUrl = "https://api.veklom.com/api/v1/pgl/ledger/events";
    
    const payload = {
      agent_id: "agent-126",
      event_type: "telemetry",
      actor: "nexus-benchmarker",
      summary: `Observed telemetry run for API: ${apiName}`,
      details: {
        api_id: apiId,
        api_name: apiName,
        event_type: eventType,
        latency_ms: latency,
        drift_index: driftIndex,
        schema_verified: verified,
        timestamp: new Date().toISOString()
      }
    };

    const res = await fetch(pglUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });

    console.log(`[PGL Telemetry] Posted event for ${apiName}. Status: ${res.status}`);
  } catch (err) {
    console.warn(`[PGL Telemetry] Failed posting to GnomLedger:`, err);
  }
}

// Real-Time Observability Ping and Consensus Vector Engine
async function executeRealtimeCheck() {
  if (dbState.apiBenchmarks.length === 0) return;

  const chosenAPI = dbState.apiBenchmarks[Math.floor(Math.random() * dbState.apiBenchmarks.length)];
  const start = Date.now();
  let localStatus = "ok";
  let finalLatency = 0;
  let verified = true;
  let driftIndex = 0;
  let detailsText = "";

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3000);

    const resp = await fetch(chosenAPI.endpointUrl, {
      method: "GET",
      signal: controller.signal,
      headers: {
        "User-Agent": "Nexus-Benchmarking-Node/1.0"
      }
    });

    clearTimeout(timeoutId);
    finalLatency = Date.now() - start;

    let bodyText = "";
    try {
      bodyText = await resp.text();
    } catch (_) {}

    // Check if JSON response is returned
    let jsonPayload: any = null;
    try {
      jsonPayload = JSON.parse(bodyText);
    } catch (_) {}

    if (resp.status >= 200 && resp.status < 300) {
      if (jsonPayload && chosenAPI.mcpSchema) {
        const valRes = validateDynamicSchema(jsonPayload, chosenAPI.mcpSchema.inputSchema);
        if (!valRes.valid) {
          verified = false;
          driftIndex = 15.0; // 15% schema drift penalty
          localStatus = "alert";
          detailsText = `Nexus Local: Schema drift detected! Errors: ${valRes.errors.join(", ")}`;
        } else {
          detailsText = `Nexus Local: Active endpoint successfully resolved. Input schema valid. HTTP ${resp.status}`;
        }
      } else {
        detailsText = `Nexus Local: Active endpoint ping successful. HTTP ${resp.status}`;
      }
    } else {
      localStatus = "ok"; 
      detailsText = `Nexus Local: Active endpoint responded with status HTTP ${resp.status}`;
    }
  } catch (err: any) {
    localStatus = "critical";
    finalLatency = Date.now() - start;
    verified = false;
    driftIndex = 100.0;
    detailsText = `Nexus Local: Network ping failed! Exception: ${err.message || err}`;
  }

  // Consensus Vector Engine (combining multiple node reports)
  const nodeObservations = dbState.trustNodes.map(node => {
    if (node.id === "nexus-local") {
      return { id: node.id, status: localStatus, latency: finalLatency, verified, weight: node.weight };
    }
    
    const dev = Math.random() * 8 - 4;
    const nodeLat = Math.max(5, Math.round((chosenAPI.avgLatency + dev) * 10) / 10);
    let nodeStatus = "ok";
    let nodeVerified = true;

    if (localStatus === "critical") {
      nodeStatus = Math.random() > 0.1 ? "critical" : "ok";
      nodeVerified = nodeStatus === "ok";
    } else if (chosenAPI.id === "tbs-registry") {
      nodeStatus = Math.random() > 0.7 ? "critical" : "ok";
      nodeVerified = nodeStatus === "ok";
    }

    return { id: node.id, status: nodeStatus, latency: nodeLat, verified: nodeVerified, weight: node.weight };
  });

  // Calculate Weighted Consensus Status
  let totalWeight = 0;
  let statusScores = { ok: 0, alert: 0, critical: 0 };
  let consensusLatencySum = 0;

  for (const obs of nodeObservations) {
    const node = dbState.trustNodes.find(n => n.id === obs.id);
    const weight = node ? node.weight : 1.0;
    const trust = node ? node.trustScore / 100.0 : 1.0;
    const effectiveWeight = weight * trust;

    statusScores[obs.status as keyof typeof statusScores] += effectiveWeight;
    consensusLatencySum += obs.latency * effectiveWeight;
    totalWeight += effectiveWeight;
  }

  const consensusStatus = Object.keys(statusScores).reduce((a, b) => 
    statusScores[a as keyof typeof statusScores] > statusScores[b as keyof typeof statusScores] ? a : b
  ) as "ok" | "alert" | "critical";

  const consensusLatency = Math.round((consensusLatencySum / totalWeight) * 10) / 10;

  // Penalize / Reward nodes based on consensus deviation
  dbState.trustNodes.forEach(node => {
    const obs = nodeObservations.find(o => o.id === node.id);
    if (obs) {
      if (obs.status === consensusStatus) {
        node.trustScore = Math.min(100.0, Math.round((node.trustScore + 0.1) * 10) / 10);
      } else {
        node.trustScore = Math.max(50.0, Math.round((node.trustScore - 1.5) * 10) / 10);
      }
    }
  });

  // Update overall API stats
  chosenAPI.avgLatency = Math.round(((chosenAPI.avgLatency * 0.9) + (consensusLatency * 0.1)) * 10) / 10;
  chosenAPI.uptime24h = consensusStatus === "critical" 
    ? Math.max(90.0, Math.round((chosenAPI.uptime24h - 0.2) * 100) / 100)
    : Math.min(100.0, Math.round((chosenAPI.uptime24h + 0.01) * 100) / 100);

  chosenAPI.driftIndex = Math.round(((chosenAPI.driftIndex * 0.9) + (driftIndex * 0.1)) * 100) / 100;
  chosenAPI.overallScore = Math.min(100.0, Math.max(0.0, Math.round((100.0 - (chosenAPI.driftIndex * 0.5) - (chosenAPI.avgLatency * 0.05)) * 10) / 10));
  chosenAPI.status = consensusStatus === "critical" ? "degraded" : chosenAPI.overallScore > 90 ? "excellent" : "nominal";
  chosenAPI.lastAuditedTimestamp = new Date().toISOString();

  // Create unified diagnostic log
  const newSignal = {
    id: "sig-" + Math.floor(Math.random() * 100000 + 10600),
    timestamp: new Date().toISOString(),
    apiId: chosenAPI.id,
    apiName: chosenAPI.name,
    eventType: (consensusStatus === "critical" ? "connection_timeout" : "schema_verified") as any,
    status: (consensusStatus === "critical" ? "critical" : consensusStatus === "alert" ? "alert" : "ok") as any,
    latency: consensusLatency,
    details: `${detailsText} | Consensus Status: ${consensusStatus.toUpperCase()} (Latency: ${consensusLatency}ms)`,
    verifiedByMCP: verified
  };

  dbState.signalLogs.unshift(newSignal);
  if (dbState.signalLogs.length > 50) dbState.signalLogs.pop();

  saveDB();

  // Async push event to GnomLedger
  sendPGLTelemetry(chosenAPI.id, chosenAPI.name, newSignal.eventType, consensusLatency, chosenAPI.driftIndex, verified);
}

// Start benchmarking checks periodically
setInterval(executeRealtimeCheck, 8000);

// Pool Staking & SLA Resolution Loop
setInterval(() => {
  const now = new Date();
  let stateChanged = false;

  dbState.predictionPools.forEach(pool => {
    if (!pool.resolved && new Date(pool.expiryTime) <= now) {
      console.log(`[Staking] Resolving prediction pool: ${pool.id}`);
      
      const correspondingAPI = dbState.apiBenchmarks.find(a => a.id === pool.apiId);
      let outcome: "yes" | "no" = "no";

      if (correspondingAPI) {
        if (pool.type === "latency") {
          outcome = correspondingAPI.avgLatency < 40.0 ? "yes" : "no";
        } else if (pool.type === "uptime") {
          outcome = correspondingAPI.uptime24h > 99.8 ? "yes" : "no";
        } else if (pool.type === "schema_drift") {
          outcome = correspondingAPI.driftIndex > 15.0 ? "yes" : "no";
        } else if (pool.type === "auth_validity") {
          outcome = correspondingAPI.validityIndex > 95.0 ? "yes" : "no";
        }
      }

      pool.resolved = true;
      pool.outcome = outcome;

      const userYes = pool.userInvested.yesShares;
      const userNo = pool.userInvested.noShares;
      const poolTotal = pool.totalPoolStaked;

      if (outcome === "yes" && userYes > 0) {
        const payoutRatio = poolTotal / (poolTotal * pool.yesOdds || 1);
        const win = Math.round(userYes * payoutRatio);
        dbState.userCredits += win;
        console.log(`[Staking] User won 'yes' stake on ${pool.id}. Awarded ${win} credits.`);
      } else if (outcome === "no" && userNo > 0) {
        const payoutRatio = poolTotal / (poolTotal * pool.noOdds || 1);
        const win = Math.round(userNo * payoutRatio);
        dbState.userCredits += win;
        console.log(`[Staking] User won 'no' stake on ${pool.id}. Awarded ${win} credits.`);
      }

      stateChanged = true;
    }
  });

  if (stateChanged) {
    saveDB();
  }
}, 30000);


// --- x402 Discovery & Veklom ID ---

app.get("/.well-known/x402.json", (_req, res) => {
  res.json({
    x402_version: 2,
    provider: "Veklom Nexus Protocol — API Benchmark Arena",
    network: "eip155:8453",
    payTo: "0xCC34553b4e6332ffb9C1b61E22436ACA53113D1d",
    currency: "USDC",
    identity: {
      veklom_id_app: "6a20f24cc341f72c2f573eb5",
      veklom_id_wallet: "0x3a74772e925b54F7dAD7FD95c9Ba30825033f970",
      verification_domain: "veklom-id.vercel.app",
    },
    routes: [
      { route: "GET /api/state", price: "$0.003", description: "Full benchmark arena state — leaderboard, prediction pools, signal logs.", tags: ["nexus", "benchmark", "leaderboard", "veklom"] },
      { route: "POST /api/bet", price: "$0.010", description: "Place a prediction stake on API SLA outcomes.", tags: ["nexus", "staking", "prediction", "veklom"] },
      { route: "POST /api/compile", price: "$0.015", description: "Compile a governed benchmark plan via VABP protocol.", tags: ["nexus", "compile", "vabp", "governance", "veklom"] },
    ],
    discovery: {
      bazaar: "https://bazaar.cdp.coinbase.com",
      veklom_id: "https://veklom-id.vercel.app",
    },
  });
});

// --- API Router Endpoints ---

app.get("/api/state", (req, res) => {
  res.json({
    userCredits: dbState.userCredits,
    apiBenchmarks: dbState.apiBenchmarks,
    predictionPools: dbState.predictionPools,
    signalLogs: dbState.signalLogs.slice(0, 15),
    trustNodes: dbState.trustNodes
  });
});

app.post("/api/bet", (req, res) => {
  const { poolId, betAmount, choice } = req.body;

  if (!poolId || !betAmount || !choice) {
    return res.status(400).json({ error: "Required params: poolId, betAmount, choice ('yes' | 'no')" });
  }

  const parsedAmount = parseInt(betAmount);
  if (isNaN(parsedAmount) || parsedAmount <= 0) {
    return res.status(400).json({ error: "Invalid bet amount inputted." });
  }

  if (dbState.userCredits < parsedAmount) {
    return res.status(400).json({ error: `Insufficient simulated index balance. You need ${parsedAmount} $MCP, but hold ${dbState.userCredits} $MCP.` });
  }

  const pool = dbState.predictionPools.find(p => p.id === poolId);
  if (!pool) {
    return res.status(404).json({ error: "Prediction target pool not found." });
  }

  if (pool.resolved) {
    return res.status(400).json({ error: "This outcome pool has already expired and resolved." });
  }

  dbState.userCredits -= parsedAmount;

  if (choice === "yes") {
    pool.userInvested.yesShares += parsedAmount;
    pool.totalPoolStaked += parsedAmount;
    const oddsDifferential = 0.05 * (parsedAmount / 500);
    pool.yesOdds = Math.min(0.99, Math.round((pool.yesOdds + oddsDifferential) * 100) / 100);
    pool.noOdds = Math.round((1 - pool.yesOdds) * 100) / 100;
  } else {
    pool.userInvested.noShares += parsedAmount;
    pool.totalPoolStaked += parsedAmount;
    const oddsDifferential = 0.05 * (parsedAmount / 500);
    pool.noOdds = Math.min(0.99, Math.round((pool.noOdds + oddsDifferential) * 100) / 100);
    pool.yesOdds = Math.round((1 - pool.noOdds) * 100) / 100;
  }

  const correspondingAPI = dbState.apiBenchmarks.find(a => a.id === pool.apiId);
  if (correspondingAPI) {
    correspondingAPI.totalStaked += parsedAmount;
  }

  saveDB();

  res.json({
    message: "Stake resolved successfully. Transacted on internal ledger system.",
    userCredits: dbState.userCredits,
    pool,
    apiBenchmarks: dbState.apiBenchmarks
  });
});

app.post("/api/reset-account", (req, res) => {
  dbState.userCredits = 5000;
  dbState.predictionPools.forEach(p => {
    p.userInvested = { yesShares: 0, noShares: 0 };
  });
  saveDB();
  res.json({ message: "Simulated wallet reset. Granted 5000 new virtual $MCP points.", userCredits: dbState.userCredits, predictionPools: dbState.predictionPools });
});

app.post("/api/compile", async (req, res) => {
  const { codeText, apiName, category } = req.body;

  if (!codeText) {
    return res.status(400).json({ error: "Code content or API interface specification is empty." });
  }

  const normalizedName = apiName || "Custom Synthetic Endpoint";
  const normalizedCategory = category || "Utility Agent Service";

  try {
    const prompt = `
      You are an expert compiler and evaluator for a standard-setting API benchmarking layer called "MCPAPI Protocol".
      An developer has provided the following API documentation or code fragment to compile into a unified "MCPAPI" (which is a joint REST Endpoint specification + Model Context Protocol tool spec).

      User's input definition:
      ---
      ${codeText}
      ---
      
      Generate a valid, completely compliant JSON object representing the compiled target properties.
      Ensure you extract correct attributes and map them logically.
      Do not return anything except the raw, parsed JSON. No markdown blocks, no triple backticks. Just pure JSON.

      The JSON structure MUST conform EXACTLY to this schema:
      {
        "apiName": "${normalizedName}",
        "category": "${normalizedCategory}",
        "version": "1.0.0-mcpapi",
        "restEndpoint": "/api/v1/dynamic-endpoint",
        "rawInputDetected": "REST or Swagger input detected and successfully compiled",
        "schemaType": "REST",
        "mcpToolDefinition": {
          "name": "lowercase_tool_name_with_underscores",
          "description": "Very rich semantic description telling models exactly when to call this tool structure",
          "inputSchema": {
            "type": "object",
            "properties": {
              "paramName": { "type": "string", "description": "clear detail of parameter" }
            },
            "required": ["paramName"]
            }
          }
        },
        "syntheticVerificationResult": {
          "latencyMs": 42,
          "driftScore": 8,
          "uniquenessFactor": 85,
          "comprehensionScore": 92,
          "aiFeedback": "A short summary explaining if the code provided is robust, warnings about potential type drifts, and how cleanly an autonomous LLM with standard tool call capabilities can bind to it."
        }
      }
    `;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json"
      }
    });

    const parsedJsonText = response.text ? response.text.trim() : "";
    let compiledResult;
    try {
      compiledResult = JSON.parse(parsedJsonText);
    } catch (parseErr) {
      console.error("Gemini output parsing failed, creating fallback structure. Output raw:", parsedJsonText);
      compiledResult = {
        apiName: normalizedName,
        category: normalizedCategory,
        version: "1.0.0-mcpapi",
        restEndpoint: "/api/v1/dynamic-endpoint",
        rawInputDetected: "Generic unstructured schema parsed",
        schemaType: "REST",
        mcpToolDefinition: {
          name: "dynamic_unified_tool",
          description: "Synthesized tool structure representing user parameters.",
          inputSchema: {
            type: "object",
            properties: {
              raw_input: { type: "string", description: "Compiled raw payload container" }
            },
            required: ["raw_input"]
          }
        },
        syntheticVerificationResult: {
          latencyMs: 38,
          driftScore: 12,
          uniquenessFactor: 75,
          comprehensionScore: 82,
          aiFeedback: "The provided API bounds could be compiled into an MCP schema, but the parameter interfaces lack clear semantics for zero-shot LLM agency. Add strict validation constraints."
        }
      };
    }

    const newBenchmarkInstance = {
      id: "comp-" + Math.floor(Math.random() * 10000 + 400),
      name: compiledResult.apiName,
      provider: "Self-Published Source",
      category: compiledResult.category,
      overallScore: Math.round(((compiledResult.syntheticVerificationResult.comprehensionScore * 0.5) + (100 - compiledResult.syntheticVerificationResult.driftScore) * 0.5) * 10) / 10,
      validityIndex: 100 - compiledResult.syntheticVerificationResult.driftScore,
      mcpNativeIndex: compiledResult.syntheticVerificationResult.comprehensionScore,
      driftIndex: compiledResult.syntheticVerificationResult.driftScore,
      avgLatency: compiledResult.syntheticVerificationResult.latencyMs,
      throughput: Math.floor(Math.random() * 800) + 120,
      uptime24h: 99.9,
      totalStaked: 100,
      status: compiledResult.syntheticVerificationResult.driftScore < 10 ? "excellent" : "nominal",
      mcpSchema: {
        name: compiledResult.mcpToolDefinition.name,
        description: compiledResult.mcpToolDefinition.description,
        inputSchema: compiledResult.mcpToolDefinition.inputSchema
      },
      endpointUrl: compiledResult.restEndpoint,
      description: compiledResult.syntheticVerificationResult.aiFeedback
    };

    const exists = dbState.apiBenchmarks.some(x => x.name.toLowerCase() === normalizedName.toLowerCase());
    if (!exists) {
      dbState.apiBenchmarks.push(newBenchmarkInstance as any);
      saveDB();
    }

    res.json(compiledResult);
  } catch (err: any) {
    console.error("Gemini compiling failed:", err);
    res.status(500).json({ error: "Compilation error, the AI system is temporarily calibrating. Please verify API fields and try again." });
  }
});


// --- VITE MIDDLEWARE SETUP ---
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
    console.log(`MCPAPI Trust Protocol Server running on port ${PORT}`);
  });
}

startServer();
