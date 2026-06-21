import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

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

// Initial Database State - Persistent in memory during server runtime
let userCredits = 5000; // Simulated $MCP tokens for staking

let apiBenchmarks = [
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

let predictionPools = [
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
    expiryTime: "2026-06-25T00:00:00Z",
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
    expiryTime: "2026-06-28T12:00:00Z",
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
    expiryTime: "2026-06-24T18:00:00Z",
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
    expiryTime: "2026-06-27T00:00:00Z",
    resolved: false,
    outcome: null,
    userInvested: { yesShares: 150, noShares: 0 }
  }
];

// Historical simulation of signals which feed the "Oracle ticker Feed"
let signalLogs = [
  {
    id: "sig-101",
    timestamp: new Date(Date.now() - 50000).toISOString(),
    apiId: "stripe-pay",
    apiName: "Stripe Enterprise Ledger",
    eventType: "schema_verified",
    status: "ok",
    latency: 11.2,
    details: "Compliance check: TLS 1.3 encryption handshakes verified. Schema mapped cleanly.",
    verifiedByMCP: true
  },
  {
    id: "sig-102",
    timestamp: new Date(Date.now() - 40000).toISOString(),
    apiId: "tbs-registry",
    apiName: "Treasury Board Open Registry",
    eventType: "type_mismatch",
    status: "critical",
    latency: 295.4,
    details: "Sovereign Audit Alert: Schema drift detected on endpoints. Page size parameters returned string 'all' instead of int. Verification failed.",
    verifiedByMCP: false
  },
  {
    id: "sig-103",
    timestamp: new Date(Date.now() - 30000).toISOString(),
    apiId: "fednow-direct",
    apiName: "FedNow Transact Direct",
    eventType: "ping_success",
    status: "ok",
    latency: 34.8,
    details: "Federal settlement clearance node ping validated. Cryptographic signoff verified (NIST SP 800-53 protocol conformity).",
    verifiedByMCP: true
  },
  {
    id: "sig-104",
    timestamp: new Date(Date.now() - 20000).toISOString(),
    apiId: "cihi-telemetry",
    apiName: "CIHI Public Health Gateway",
    eventType: "latency_spike",
    status: "alert",
    latency: 182.1,
    details: "Latency warning: Double-layer PIPEDA token exchange handshake caused processing delay. Regional routing remains stable.",
    verifiedByMCP: true
  },
  {
    id: "sig-105",
    timestamp: new Date(Date.now() - 10000).toISOString(),
    apiId: "national-grid",
    apiName: "UK National Grid Dispatch API",
    eventType: "schema_verified",
    status: "ok",
    latency: 90.5,
    details: "UK Cyber Assessment Framework (CAF) health check passed. Grid carbon dispatch telemetry valid.",
    verifiedByMCP: true
  }
];

// Active background generator of observability signals to make the feed feel ultra alive & real
setInterval(() => {
  const chosenAPI = apiBenchmarks[Math.floor(Math.random() * apiBenchmarks.length)];
  let eventType = "ping_success";
  let status = "ok";
  let detailText = "Health request successfully resolved, satisfying typical SLA parameters.";
  let latDeviation = Math.random() * 10 - 4;
  let finalLatency = Math.max(5, Math.round((chosenAPI.avgLatency + latDeviation) * 10) / 10);
  let verified = true;

  if (chosenAPI.id === "tbs-registry") {
    const dice = Math.random();
    if (dice > 0.6) {
      eventType = "type_mismatch";
      status = "critical";
      detailText = "Registry node drift! Canadian open-data schema experienced unexpected field renames, failing model interpretation bounds.";
      verified = false;
      chosenAPI.overallScore = Math.max(50, Math.round((chosenAPI.overallScore - 0.5) * 10) / 10);
      chosenAPI.validityIndex = Math.max(60, Math.round((chosenAPI.validityIndex - 0.6) * 100) / 100);
      chosenAPI.driftIndex = Math.min(100, Math.round((chosenAPI.driftIndex + 1.5) * 10) / 10);
    } else {
      eventType = "schema_verified";
      detailText = "Open Government sub-ledger parameters synchronized with Treasury Board standards.";
    }
  } else if (chosenAPI.id === "cihi-telemetry") {
    const dice = Math.random();
    if (dice > 0.7) {
      eventType = "latency_spike";
      status = "alert";
      detailText = "Data Residency security alert: Verification pings routed through regional fallbacks to ensure CAD geolocation. Latency peaked.";
      finalLatency = Math.round((chosenAPI.avgLatency + 60 + Math.random() * 90) * 10) / 10;
      chosenAPI.overallScore = Math.max(80, Math.round((chosenAPI.overallScore - 0.3) * 10) / 10);
    } else {
      eventType = "ping_success";
      detailText = "Sovereign Health database verified. Zero leakage of patient identifier headers detected.";
    }
  } else if (chosenAPI.id === "fednow-direct") {
    const dice = Math.random();
    if (dice > 0.8) {
      eventType = "unauthorized";
      status = "alert";
      detailText = "Security Audit Warning: Unauthorized certificate exchange handshake detected. Blocked by HSM; clearing status normal.";
      chosenAPI.overallScore = Math.max(88, Math.round((chosenAPI.overallScore - 0.1) * 10) / 10);
    } else {
      eventType = "schema_verified";
      detailText = "FedNow clearing ledger signed off with zero drift. Federal Reserve state is pristine.";
    }
  } else {
    // Normal healthy ping
    eventType = Math.random() > 0.75 ? "schema_verified" : "ping_success";
    detailText = `Standard diagnostic payload fully registered on provider: ${chosenAPI.provider}. Natively adapted within core MCP and sovereignty boundaries.`;
  }

  // Update overall Score slowly based on events
  if (status === "ok") {
    chosenAPI.overallScore = Math.min(100, Math.round((chosenAPI.overallScore + 0.05) * 10) / 10);
  }

  const newSignal = {
    id: "sig-" + Math.floor(Math.random() * 100000 + 10600),
    timestamp: new Date().toISOString(),
    apiId: chosenAPI.id,
    apiName: chosenAPI.name,
    eventType: eventType as any,
    status: status as any,
    latency: finalLatency,
    details: detailText,
    verifiedByMCP: verified
  };

  signalLogs.unshift(newSignal);
  if (signalLogs.length > 50) signalLogs.pop();
}, 6000);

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

// 1. Get entire app state
app.get("/api/state", (req, res) => {
  res.json({
    userCredits,
    apiBenchmarks,
    predictionPools,
    signalLogs: signalLogs.slice(0, 15) // send top 15 logs for UI speed
  });
});

// 2. Perform Virtual Polymarket Staking (Canada friendly token credits check)
app.post("/api/bet", (req, res) => {
  const { poolId, betAmount, choice } = req.body;

  if (!poolId || !betAmount || !choice) {
    return res.status(400).json({ error: "Required params: poolId, betAmount, choice ('yes' | 'no')" });
  }

  const parsedAmount = parseInt(betAmount);
  if (isNaN(parsedAmount) || parsedAmount <= 0) {
    return res.status(400).json({ error: "Invalid bet amount inputted." });
  }

  if (userCredits < parsedAmount) {
    return res.status(400).json({ error: `Insufficient simulated index balance. You need ${parsedAmount} $MCP, but hold ${userCredits} $MCP.` });
  }

  const pool = predictionPools.find(p => p.id === poolId);
  if (!pool) {
    return res.status(404).json({ error: "Prediction target pool not found." });
  }

  if (pool.resolved) {
    return res.status(400).json({ error: "This outcome pool has already expired and resolved." });
  }

  // Update User Virtual Account
  userCredits -= parsedAmount;

  // Polymarket Staking Mechanic (simulate risk curve odds pricing shift)
  if (choice === "yes") {
    pool.userInvested.yesShares += parsedAmount;
    pool.totalPoolStaked += parsedAmount;
    // Shift odds upwards for yes
    const oddsDifferential = 0.05 * (parsedAmount / 500);
    pool.yesOdds = Math.min(0.99, Math.round((pool.yesOdds + oddsDifferential) * 100) / 100);
    pool.noOdds = Math.round((1 - pool.yesOdds) * 100) / 100;
  } else {
    pool.userInvested.noShares += parsedAmount;
    pool.totalPoolStaked += parsedAmount;
    // Shift odds upwards for no
    const oddsDifferential = 0.05 * (parsedAmount / 500);
    pool.noOdds = Math.min(0.99, Math.round((pool.noOdds + oddsDifferential) * 100) / 100);
    pool.yesOdds = Math.round((1 - pool.noOdds) * 100) / 100;
  }

  // Award extra stake points to the connected API to show dynamic market capital support
  const correspondingAPI = apiBenchmarks.find(a => a.id === pool.apiId);
  if (correspondingAPI) {
    correspondingAPI.totalStaked += parsedAmount;
    correspondingAPI.overallScore = Math.min(100, Math.round((correspondingAPI.overallScore + 0.1) * 10) / 10);
  }

  res.json({
    message: "Stake resolved successfully. Transacted on internal ledger system.",
    userCredits,
    pool,
    apiBenchmarks
  });
});

// 3. Reset account simulating reload of sandboxed tokens
app.post("/api/reset-account", (req, res) => {
  userCredits = 5000;
  predictionPools.forEach(p => {
    p.userInvested = { yesShares: 0, noShares: 0 };
  });
  res.json({ message: "Simulated wallet reset. Granted 5000 new virtual $MCP points.", userCredits, predictionPools });
});

// 4. MCPAPI Synthesis Endpoint (Generates unified Model Context Protocol + Standard REST endpoint wrapper)
app.post("/api/compile", async (req, res) => {
  const { codeText, apiName, category } = req.body;

  if (!codeText) {
    return res.status(400).json({ error: "Code content or API interface specification is empty." });
  }

  const normalizedName = apiName || "Custom Synthetic Endpoint";
  const normalizedCategory = category || "Utility Agent Service";

  try {
    // Generate actual compilation and grading structure with schema definitions using Gemini-3.5-flash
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
      // fallback in case of JSON schema parsing glitches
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

    // Append this compiled API to the global index benchmarks for sandbox exploration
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
      totalStaked: 100, // starting staking support
      status: compiledResult.syntheticVerificationResult.driftScore < 10 ? "excellent" : "nominal",
      mcpSchema: {
        name: compiledResult.mcpToolDefinition.name,
        description: compiledResult.mcpToolDefinition.description,
        inputSchema: compiledResult.mcpToolDefinition.inputSchema
      },
      endpointUrl: compiledResult.restEndpoint,
      description: compiledResult.syntheticVerificationResult.aiFeedback
    };

    // check to avoid duplicate names
    const exists = apiBenchmarks.some(x => x.name.toLowerCase() === normalizedName.toLowerCase());
    if (!exists) {
      apiBenchmarks.push(newBenchmarkInstance as any);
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
