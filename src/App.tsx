import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Activity,
  Layers,
  Coins,
  Cpu,
  Globe,
  RefreshCw,
  AlertTriangle,
  CheckCircle,
  Code,
  ChevronRight,
  TrendingUp,
  Terminal,
  Server,
  Download,
  Upload,
  BookOpen,
  HelpCircle,
  Shield
} from "lucide-react";
import { APIMetrics, SLAStakingPool, ObservabilityOracleSignal, MCPAPICompilationResult, TrustNode } from "./types";

export default function App() {
  // Global State containing server benchmarks, pools and user simulated wallet balance
  const [userCredits, setUserCredits] = useState<number>(5000);
  const [apiBenchmarks, setApiBenchmarks] = useState<APIMetrics[]>([]);
  const [predictionPools, setPredictionPools] = useState<SLAStakingPool[]>([]);
  const [signalLogs, setSignalLogs] = useState<ObservabilityOracleSignal[]>([]);
  const [trustNodes, setTrustNodes] = useState<TrustNode[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [submittingBet, setSubmittingBet] = useState<string | null>(null);

  // Sorting and Filtering for Leaderboard
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [sortBy, setSortBy] = useState<"score" | "latency" | "drift" | "staked">("score");

  // Selected API for inspecting its Unified MCP Tool JSON spec
  const [inspectingApiId, setInspectingApiId] = useState<string | null>("stripe-pay");

  // Custom Staking Modal / Slider States
  const [stakingPoolId, setStakingPoolId] = useState<string | null>(null);
  const [stakingChoice, setStakingChoice] = useState<"yes" | "no">("yes");
  const [stakingAmount, setStakingAmount] = useState<number>(250);

  // Consensus Blueprint Interactive State variables
  const [govPriorityWeight, setGovPriorityWeight] = useState<number>(50); // Slider 0-100%
  const [activeTab, setActiveTab] = useState<"leaderboard" | "staking" | "blueprint">("leaderboard");

  // Success Notification banner
  const [notification, setNotification] = useState<{ message: string; type: "success" | "info" | "error" } | null>(null);

  // Fetch application state from Express backend
  const fetchState = useCallback(async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    try {
      const response = await fetch("/api/state");
      if (response.ok) {
        const data = await response.json();
        setUserCredits(data.userCredits);
        setApiBenchmarks(data.apiBenchmarks);
        setPredictionPools(data.predictionPools);
        setSignalLogs(data.signalLogs);
        setTrustNodes(data.trustNodes || []);
      }
    } catch (err) {
      console.error("Failed to sync server state:", err);
    } finally {
      if (!isSilent) setLoading(false);
    }
  }, []);

  // Sync state initially and poll diagnostics every 4.5 seconds for live oracle feel
  useEffect(() => {
    fetchState();
    const interval = setInterval(() => {
      fetchState(true);
    }, 4500);
    return () => clearInterval(interval);
  }, [fetchState]);

  // Show status announcement banners
  const triggerNotification = (message: string, type: "success" | "info" | "error" = "success") => {
    setNotification({ message, type });
    setTimeout(() => {
      setNotification(null);
    }, 4000);
  };

  // Submit virtual SLA stake placement
  const handlePlaceStake = async () => {
    if (!stakingPoolId) return;
    setSubmittingBet(stakingPoolId);
    try {
      const response = await fetch("/api/bet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          poolId: stakingPoolId,
          betAmount: stakingAmount,
          choice: stakingChoice,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        triggerNotification(data.error || "Failed to register stake", "error");
      } else {
        setUserCredits(data.userCredits);
        setPredictionPools(data.predictionPools);
        setApiBenchmarks(data.apiBenchmarks);
        triggerNotification(
          `Successfully staked ${stakingAmount} $VEK on "${stakingChoice.toUpperCase()}" for ${data.pool?.apiName}!`,
          "success"
        );
        setStakingPoolId(null); // close input block
      }
    } catch (err) {
      triggerNotification("Network connection failed while reporting to ledger.", "error");
    } finally {
      setSubmittingBet(null);
    }
  };

  // Reset virtual sandboxed tokens
  const handleResetCredits = async () => {
    try {
      const response = await fetch("/api/reset-account", { method: "POST" });
      if (response.ok) {
        const data = await response.json();
        setUserCredits(data.userCredits);
        setPredictionPools(data.predictionPools);
        triggerNotification("Simulated sandbox credentials refilled. Balance granted: 5,000 $VEK.", "info");
      }
    } catch (err) {
      triggerNotification("Reset action failed.", "error");
    }
  };

  // Filter benchmarks
  const categoriesList = ["All", ...Array.from(new Set(apiBenchmarks.map((a) => a.category)))];
  const filteredBenchmarks = apiBenchmarks
    .filter((a) => selectedCategory === "All" || a.category === selectedCategory)
    .sort((a, b) => {
      // For dynamic calculations based on sliding weighting:
      // overallScore can be calculated live if needed!
      const getWeightedScore = (apiItem: APIMetrics) => {
        const govWeight = govPriorityWeight / 100;
        const devWeight = 1 - govWeight;
        const govRating = apiItem.govComplianceRating ?? 85;
        const devRating = apiItem.devVelocityRating ?? 85;
        return Math.round((govRating * govWeight + devRating * devWeight) * 10) / 10;
      };

      if (sortBy === "score") return getWeightedScore(b) - getWeightedScore(a);
      if (sortBy === "latency") return a.avgLatency - b.avgLatency;
      if (sortBy === "drift") return a.driftIndex - b.driftIndex;
      if (sortBy === "staked") return b.totalStaked - a.totalStaked;
      return 0;
    });

  return (
    <div className="min-h-screen bg-black text-neutral-100 font-sans selection:bg-[#00FF66] selection:text-black">
      {/* Background neon visual noise grid */}
      <div className="absolute inset-0 mcpapi-grid opacity-30 pointer-events-none" />

      {/* Global Success Notification Toast */}
      <AnimatePresence>
        {notification && (
          <motion.div
            initial={{ opacity: 0, y: -40, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className={`fixed top-6 left-1/2 -translate-x-1/2 z-50 flex items-center space-x-3 px-5 py-3 rounded-lg border shadow-2xl backdrop-blur-xl ${
              notification.type === "success"
                ? "bg-neutral-900/90 border-emerald-500/50 text-emerald-400"
                : notification.type === "error"
                ? "bg-neutral-900/90 border-rose-500/50 text-rose-400"
                : "bg-neutral-900/90 border-sky-400/50 text-sky-300"
            }`}
          >
            {notification.type === "success" && <CheckCircle className="w-4 h-4 text-emerald-400" />}
            {notification.type === "error" && <AlertTriangle className="w-4 h-4 text-rose-400" />}
            {notification.type === "info" && <Layers className="w-4 h-4 text-sky-300" />}
            <span className="text-sm font-medium tracking-wide">
              {notification.message}
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        
        {/* --- Header Section (PayAPI + Stripe layout elegance) --- */}
        <header className="flex flex-col md:flex-row md:items-center md:justify-between pb-8 border-b border-neutral-800">
          <div>
            <div className="flex items-center space-x-2.5 mb-2">
              <span className="bg-[#00FF66]/10 text-[#00FF66] border border-[#00FF66]/20 text-[10px] uppercase font-mono tracking-widest px-2 py-0.5 rounded-full font-semibold">
                VEKLOM PROTOCOL
              </span>
              <div className="flex items-center text-xs text-neutral-500 font-mono">
                <span className="w-2 h-2 rounded-full bg-emerald-500 mr-1.5 animate-pulse" />
                Live Consensus Oracle Synced
              </div>
            </div>
            <h1 className="text-3xl font-display font-medium tracking-tight text-white/95">
              Veklom <span className="text-[#00FF66]">API</span> Trust Leaderboard
            </h1>
            <p className="text-sm text-neutral-400 mt-1.5 leading-relaxed max-w-2xl">
              Evaluating global financial channels, transaction networks, and sovereign directories by live latency performance, strict data residency, and real-time schema drift audit trails.
            </p>
          </div>

          {/* Virtual Bank / Canada-friendly Staking Indicator */}
          <div className="mt-4 md:mt-0 bg-neutral-950 border border-neutral-850 rounded-xl p-4 flex items-center justify-between md:space-x-8 min-w-[280px]">
            <div className="flex items-center space-x-3">
              <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-[#00FF66]">
                <Coins className="w-5 h-5" />
              </div>
              <div>
                <div className="text-[10px] text-neutral-500 uppercase font-mono tracking-wider">Simulated Account</div>
                <div className="text-xl font-mono font-bold text-white tracking-tight">
                  {userCredits.toLocaleString()} <span className="text-neutral-500 text-sm font-medium">$VEK</span>
                </div>
              </div>
            </div>
            <button
              onClick={handleResetCredits}
              className="px-3 py-1.5 bg-neutral-900 text-xs border border-neutral-800 rounded-lg hover:border-neutral-700 hover:text-white transition font-mono"
            >
              Reset ($5k)
            </button>
          </div>
        </header>

        {/* --- Control Cockpit Grid --- */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 mt-8">
          
          {/* Main Navigation Sidebar */}
          <div className="lg:col-span-1 flex flex-col space-y-4">
            <div className="bg-neutral-950 border border-neutral-800 rounded-xl p-2 flex flex-row lg:flex-col space-x-1 lg:space-x-0 lg:space-y-1 overflow-x-auto">
              <button
                onClick={() => setActiveTab("leaderboard")}
                className={`flex-1 lg:flex-none flex items-center justify-start px-4 py-3 rounded-lg text-sm font-medium transition font-mono ${
                  activeTab === "leaderboard"
                    ? "bg-[#00FF66]/10 text-[#00FF66] border border-[#00FF66]/20"
                    : "text-neutral-400 hover:text-white hover:bg-neutral-900 border border-transparent"
                }`}
              >
                <Layers className="w-4 h-4 mr-2.5" />
                API Trust rankings
              </button>
              <button
                onClick={() => setActiveTab("staking")}
                className={`flex-1 lg:flex-none flex items-center justify-start px-4 py-3 rounded-lg text-sm font-medium transition font-mono ${
                  activeTab === "staking"
                    ? "bg-[#00FF66]/10 text-[#00FF66] border border-[#00FF66]/20"
                    : "text-neutral-400 hover:text-white hover:bg-neutral-900 border border-transparent"
                }`}
              >
                <Activity className="w-4 h-4 mr-2.5" />
                SLA Staking Pit
              </button>
              <button
                onClick={() => setActiveTab("blueprint")}
                className={`flex-1 lg:flex-none flex items-center justify-start px-4 py-3 rounded-lg text-sm font-medium transition font-mono ${
                  activeTab === "blueprint"
                    ? "bg-[#00FF66]/10 text-[#00FF66] border border-[#00FF66]/20"
                    : "text-neutral-400 hover:text-white hover:bg-neutral-900 border border-transparent"
                }`}
              >
                <BookOpen className="w-4 h-4 mr-2.5" />
                Consensus Blueprint
              </button>
            </div>

            {/* Simulated Live Oracle Feed */}
            <div className="bg-neutral-950 border border-neutral-800 rounded-xl p-4 flex flex-col h-[340px] overflow-hidden">
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-neutral-900">
                <div className="flex items-center space-x-2">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#00FF66] opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-[#00FF66]"></span>
                  </span>
                  <span className="text-xs font-mono font-semibold tracking-wider text-neutral-300">ORACLE LOG FEED</span>
                </div>
                <span className="text-[10px] font-mono text-neutral-500">Live Telemetry</span>
              </div>

              {/* Rolling logs viewport */}
              <div className="flex-1 overflow-y-auto space-y-3 pr-1 text-[11px] font-mono">
                {signalLogs.length === 0 ? (
                  <div className="text-neutral-600 text-center py-8">Awaiting diagnostic telemetry...</div>
                ) : (
                  signalLogs.map((sig) => (
                    <div
                      key={sig.id}
                      className={`p-2.5 rounded-lg border leading-relaxed transition-all duration-300 border-neutral-850 ${
                        sig.status === "critical"
                          ? "bg-rose-950/25 border-rose-900/40 text-rose-300"
                          : sig.status === "alert"
                          ? "bg-amber-950/25 border-amber-900/40 text-amber-300"
                          : "bg-neutral-900/50 border-neutral-850/80 text-neutral-300"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1 text-[10px]">
                        <span className="font-bold text-white truncate max-w-[125px]">{sig.apiName}</span>
                        <span className="text-neutral-500">
                          {new Date(sig.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                        </span>
                      </div>
                      <p className="text-neutral-400 mt-1">{sig.details}</p>
                      <div className="flex items-center justify-between mt-2 pt-1.5 border-t border-neutral-800/40 text-[10px]">
                        <span className="text-neutral-500">
                          Response: <strong className="text-white font-medium">{sig.latency}ms</strong>
                        </span>
                        {sig.verifiedByMCP ? (
                          <span className="text-[#00FF66] font-medium flex items-center bg-[#00FF66]/10 px-1 py-0.5 rounded text-[9px]">
                            VALID
                          </span>
                        ) : (
                          <span className="text-rose-400 font-medium flex items-center bg-rose-500/10 px-1 py-0.5 rounded text-[9px]">
                            DRIFT DETECTED
                          </span>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Trust Node Matrix */}
            <div className="bg-neutral-950 border border-neutral-800 rounded-xl p-4 flex flex-col space-y-3">
              <div className="flex items-center justify-between pb-3 border-b border-neutral-900">
                <div className="flex items-center space-x-2">
                  <Shield className="w-4 h-4 text-[#00FF66]" />
                  <span className="text-xs font-mono font-semibold tracking-wider text-neutral-300">TRUST NODE MATRIX</span>
                </div>
                <span className="text-[10px] font-mono text-emerald-400">Consensus Active</span>
              </div>
              <div className="space-y-2.5">
                {trustNodes.map((node) => (
                  <div key={node.id} className="flex items-center justify-between p-2.5 rounded-lg bg-neutral-900/40 border border-neutral-850 text-xs font-mono">
                    <div>
                      <div className="font-semibold text-neutral-200">{node.name}</div>
                      <div className="text-[9px] text-neutral-500">{node.region} (Weight: {node.weight})</div>
                    </div>
                    <div className="text-right">
                      <div className={`font-bold ${node.trustScore > 98 ? 'text-[#00FF66]' : node.trustScore > 90 ? 'text-amber-400' : 'text-rose-400'}`}>
                        {node.trustScore}%
                      </div>
                      <div className="text-[9px] text-neutral-500">Reputation</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Core App View Controller */}
          <div className="lg:col-span-3">

            {/* TAB 1: Trust Board & Benchmarks List */}
            {activeTab === "leaderboard" && (
              <div className="space-y-6">
                
                {/* Dynamic Governor Weighting Controller */}
                <div className="bg-neutral-950 border border-neutral-800 p-4 rounded-xl space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h4 className="text-xs font-mono uppercase tracking-wider text-neutral-300 font-bold flex items-center">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#00FF66] mr-2" />
                        Dynamic Consensus Weighting Ratio
                      </h4>
                      <p className="text-[11px] text-neutral-400 mt-0.5 leading-relaxed">
                        Merge existing state-level frameworks with live developer specifications. Rebalances weights on-the-fly.
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="text-xs font-mono font-bold text-[#00FF66]">
                        {govPriorityWeight}% Sovereign Compliance
                      </span>
                      <span className="text-[10px] text-neutral-500 font-mono mx-1.5">|</span>
                      <span className="text-xs font-mono text-cyan-400 font-bold">
                        {100 - govPriorityWeight}% Dev Velocity
                      </span>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-3">
                    <span className="text-[10px] font-mono text-neutral-500 uppercase">Gov First</span>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      step="5"
                      value={govPriorityWeight}
                      onChange={(e) => setGovPriorityWeight(parseInt(e.target.value))}
                      className="flex-1 h-1.5 bg-neutral-900 rounded-lg appearance-none cursor-pointer accent-[#00FF66]"
                    />
                    <span className="text-[10px] font-mono text-neutral-500 uppercase">Dev First</span>
                  </div>
                </div>

                {/* Categorization & Filter Belt */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between bg-neutral-950 border border-neutral-800 p-3 rounded-xl gap-3">
                  <div className="flex items-center space-x-1 overflow-x-auto pr-2">
                    {categoriesList.map((cat) => (
                      <button
                        key={cat}
                        onClick={() => setSelectedCategory(cat)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-all duration-200 shrink-0 ${
                          selectedCategory === cat
                            ? "bg-[#00FF66] text-black font-semibold"
                            : "text-neutral-400 hover:text-white hover:bg-neutral-900"
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center space-x-2 self-end sm:self-auto">
                    <span className="text-[11px] font-mono text-neutral-500">ORDER BY:</span>
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as any)}
                      className="bg-neutral-900 border border-neutral-800 rounded-lg text-xs font-mono text-neutral-300 py-1 px-2.5 focus:outline-none focus:border-[#00FF66] cursor-pointer"
                    >
                      <option value="score">Consensus Score (Weighted)</option>
                      <option value="latency">Response Latency (Low)</option>
                      <option value="drift">Schema Drift Risk (Low)</option>
                      <option value="staked">Credits Staked ($VEK)</option>
                    </select>
                  </div>
                </div>

                {/* API Board Items Grid */}
                <div className="space-y-3">
                  {loading ? (
                    <div className="text-center py-20 bg-neutral-950 border border-neutral-805 rounded-xl flex flex-col items-center justify-center">
                      <RefreshCw className="w-8 h-8 text-[#00FF66] animate-spin mb-4" />
                      <p className="font-mono text-neutral-400 text-sm">Synchronizing trust-consensus matrices...</p>
                    </div>
                  ) : filteredBenchmarks.length === 0 ? (
                    <div className="text-center py-20 bg-neutral-950 border border-neutral-800 rounded-xl">
                      <AlertTriangle className="w-8 h-8 text-amber-500 mx-auto mb-4 animate-bounce" />
                      <p className="font-mono text-neutral-400">No endpoints correspond to selecting filters.</p>
                    </div>
                  ) : (
                    filteredBenchmarks.map((api) => {
                      const isInspecting = inspectingApiId === api.id;
                      
                      // Calculate consensus score live
                      const govRating = api.govComplianceRating ?? 85;
                      const devRating = api.devVelocityRating ?? 85;
                      const activeScore = Math.round((govRating * (govPriorityWeight / 100) + devRating * ((100 - govPriorityWeight) / 100)) * 10) / 10;

                      return (
                        <div
                          key={api.id}
                          className={`bg-neutral-950 border rounded-xl overflow-hidden transition-all duration-300 ${
                            isInspecting ? "border-[#00FF66]/50 shadow-[0_0_25px_rgba(0,255,102,0.05)]" : "border-neutral-800 hover:border-neutral-700 hover:bg-neutral-900/10"
                          }`}
                        >
                          {/* Inner row flex info */}
                          <div
                            onClick={() => setInspectingApiId(isInspecting ? null : api.id)}
                            className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 cursor-pointer"
                          >
                            <div className="flex items-start space-x-3.5 flex-1 min-w-0">
                              <div className="p-3 rounded-xl bg-neutral-900 border border-neutral-800 text-white shrink-0">
                                {api.id === "fednow-direct" && <Server className="w-5 h-5 text-emerald-400" />}
                                {api.id === "stripe-pay" && <Coins className="w-5 h-5 text-indigo-400" />}
                                {api.id === "gemini-gateway" && <Cpu className="w-5 h-5 text-cyan-400" />}
                                {api.id === "cihi-telemetry" && <Activity className="w-5 h-5 text-rose-400" />}
                                {api.id === "tbs-registry" && <Globe className="w-5 h-5 text-amber-400" />}
                                {api.id.startsWith("comp-") && <Code className="w-5 h-5 text-[#00FF66]" />}
                              </div>
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <h3 className="font-display font-medium text-base text-white truncate">{api.name}</h3>
                                  <span className="text-[10px] font-mono bg-neutral-900 text-neutral-400 px-2 py-0.5 rounded border border-neutral-800/80">
                                    {api.provider}
                                  </span>
                                  <span className="text-[10px] font-mono bg-emerald-500/10 text-[#00FF66] px-2 py-0.5 rounded-full">
                                    {api.category}
                                  </span>
                                </div>
                                <p className="text-xs text-neutral-400 line-clamp-1 mt-1 leading-relaxed">{api.description}</p>
                              </div>
                            </div>

                            {/* Core Performance Metric Grid Columns */}
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-neutral-900/50 p-3 rounded-lg border border-neutral-850/40 shrink-0 md:min-w-[420px]">
                              
                              <div>
                                <div className="text-[9px] text-neutral-500 font-mono uppercase tracking-wider">CONSENSUS SCORE</div>
                                <div className="text-sm font-mono font-bold mt-0.5 flex items-baseline">
                                  <span className={`${
                                    activeScore >= 95
                                      ? "text-[#00FF66]"
                                      : activeScore >= 85
                                      ? "text-blue-400"
                                      : "text-amber-500"
                                  }`}>{activeScore}</span>
                                  <span className="text-neutral-500 text-[10px] ml-0.5">/100</span>
                                </div>
                              </div>

                              <div>
                                <div className="text-[9px] text-neutral-500 font-mono uppercase tracking-wider">LATENCY (Avg)</div>
                                <div className="text-sm font-mono font-bold mt-0.5 text-neutral-200">
                                  {api.avgLatency}ms
                                </div>
                              </div>

                              <div>
                                <div className="text-[9px] text-neutral-500 font-mono uppercase tracking-wider">DRIFT INDEX</div>
                                <div className="text-sm font-mono font-bold mt-0.5 flex items-baseline">
                                  <span className={api.driftIndex > 10 ? "text-rose-400" : "text-emerald-400"}>
                                    {api.driftIndex}%
                                  </span>
                                </div>
                              </div>

                              <div>
                                <div className="text-[9px] text-neutral-500 font-mono uppercase tracking-wider">TOTAL STAKED</div>
                                <div className="text-sm font-mono font-bold text-[#00FF66] mt-0.5">
                                  {api.totalStaked.toLocaleString()} <span className="text-neutral-500 text-[9px]">$VEK</span>
                                </div>
                              </div>

                            </div>
                          </div>

                          {/* Inspecting Drawer (Reveals the Unified MCP Tool JSON spec and diagnostic details) */}
                          <AnimatePresence>
                            {isInspecting && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: "auto", opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                className="border-t border-neutral-900 bg-black/60"
                              >
                                <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 text-sm">
                                  
                                  {/* Left: Metadata insights */}
                                  <div className="lg:col-span-4 space-y-3">
                                    <h4 className="text-xs font-mono uppercase tracking-widest text-[#00FF66] font-bold">SOVEREIGNTY & AUDIT METRICS</h4>
                                    
                                    <div className="bg-neutral-950 p-3 rounded-lg border border-neutral-850 space-y-2">
                                      <div className="flex justify-between text-xs">
                                        <span className="text-neutral-500 font-mono">REST URL</span>
                                        <span className="font-mono text-white truncate max-w-[160px]" title={api.endpointUrl}>
                                          {api.endpointUrl}
                                        </span>
                                      </div>
                                      <div className="flex justify-between text-xs">
                                        <span className="text-neutral-500 font-mono">Region Sovereign</span>
                                        <span className="font-mono text-cyan-400 font-medium">{api.sovereigntyRegion}</span>
                                      </div>
                                      <div className="flex justify-between text-xs">
                                        <span className="text-neutral-500 font-mono">Framework</span>
                                        <span className="font-mono text-white text-[11px] truncate" title={api.regulatoryFramework}>{api.regulatoryFramework}</span>
                                      </div>
                                      <div className="flex justify-between text-xs">
                                        <span className="text-neutral-500 font-mono">Gov Compliance</span>
                                        <span className="font-mono text-emerald-400 font-bold">{api.govComplianceRating}/100</span>
                                      </div>
                                      <div className="flex justify-between text-xs">
                                        <span className="text-neutral-500 font-mono">Dev Velocity</span>
                                        <span className="font-mono text-amber-400 font-bold">{api.devVelocityRating}/100</span>
                                      </div>
                                      <div className="flex justify-between text-xs">
                                        <span className="text-neutral-500 font-mono">Uptime (24h)</span>
                                        <span className="font-mono text-emerald-400">{api.uptime24h}%</span>
                                      </div>
                                    </div>

                                    {/* Action Box */}
                                    <div className="bg-neutral-950 p-4 rounded-xl border border-neutral-850 flex flex-col items-stretch space-y-3">
                                      <div className="text-xs text-neutral-400 leading-relaxed font-mono">
                                        This endpoint natively complies with the <strong className="text-white">Veklom Standard</strong> level integration. You can test it in our Live Sandbox or place stakes in the SLA prediction markets.
                                      </div>
                                      <div className="flex space-x-2">
                                        <button
                                          onClick={() => {
                                            const matchingPool = predictionPools.find(p => p.apiId === api.id);
                                            if (matchingPool) {
                                              setStakingPoolId(matchingPool.id);
                                              setActiveTab("staking");
                                            } else {
                                              setActiveTab("staking");
                                            }
                                          }}
                                          className="flex-1 py-1.5 bg-[#00FF66] hover:bg-[#00e055] text-black text-xs font-semibold rounded-lg text-center transition cursor-pointer"
                                        >
                                          Stake prediction
                                        </button>
                                        <button
                                          onClick={() => {
                                            setActiveTab("blueprint");
                                          }}
                                          className="flex-1 py-1.5 bg-neutral-900 border border-neutral-850 text-neutral-300 hover:text-white text-xs font-semibold rounded-lg text-center transition cursor-pointer"
                                        >
                                          View Blueprint
                                        </button>
                                      </div>
                                    </div>
                                  </div>

                                  {/* Right: Codeblock of joint MCP spec formatted in beautiful JSON style */}
                                  <div className="lg:col-span-8 space-y-2">
                                    <div className="flex items-center justify-between">
                                      <h4 className="text-xs font-mono uppercase tracking-widest text-[#00FF66] font-bold">UNIFIED REST SCHEMA SPECIFICATION</h4>
                                      <span className="text-[10px] font-mono text-neutral-500">Automated Semantic Parameter Definition</span>
                                    </div>
                                    <div className="relative rounded-lg overflow-hidden border border-neutral-850 bg-neutral-950">
                                      <div className="flex items-center justify-between px-3 py-1.5 border-b border-neutral-900 bg-neutral-900 text-xs text-neutral-400 font-mono">
                                        <div className="flex items-center space-x-1">
                                          <span className="w-1.5 h-1.5 rounded-full bg-[#00FF66]" />
                                          <span>Unified_API_Schema_V1.json</span>
                                        </div>
                                        <span className="uppercase text-[9px] px-1 bg-neutral-950 text-[#00FF66] border border-neutral-800">validated</span>
                                      </div>
                                      <pre className="p-4 text-xs font-mono text-emerald-400/95 overflow-x-auto max-h-[220px] leading-relaxed">
                                        <code>{JSON.stringify(api.mcpSchema, null, 2)}</code>
                                      </pre>
                                    </div>
                                  </div>

                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      );
                    })
                  )}
                </div>

              </div>
            )}

            {/* TAB 2: Polymarket-inspired SLA Prediction Market / Staking Pit */}
            {activeTab === "staking" && (
              <div className="space-y-6">
                
                <div className="bg-neutral-950 border border-neutral-800 p-5 rounded-2xl">
                  <div className="flex items-center space-x-2.5 mb-2.5 text-[#00FF66]">
                    <TrendingUp className="w-5 h-5" />
                    <h2 className="text-lg font-display font-medium text-white">SLA Staking Prediction Market</h2>
                  </div>
                  <p className="text-sm text-neutral-400 leading-relaxed font-sans">
                    Bet on dynamic operational SLA parameters using platform simulated <strong className="text-neutral-200 font-mono">$VEK credits</strong>. Odds update algorithmically based on pool liquidity support models. Fully compliant testing playground.
                  </p>
                </div>

                {/* Staking Pools Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {predictionPools.map((pool) => {
                    const isStakingInPool = stakingPoolId === pool.id;
                    const totalStakedShares = pool.userInvested.yesShares + pool.userInvested.noShares;
                    
                    return (
                      <div
                        key={pool.id}
                        className={`bg-neutral-950 border rounded-2xl p-5 flex flex-col justify-between transition-all duration-300 ${
                          isStakingInPool
                            ? "border-[#00FF66] bg-neutral-950/80 shadow-[0_0_20px_rgba(0,255,102,0.03)]"
                            : "border-neutral-800 hover:border-neutral-700 hover:bg-neutral-900/10"
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between mb-3 text-xs">
                            <span className="font-mono text-[#00FF66] uppercase bg-[#00FF66]/10 px-2.5 py-0.5 rounded-full border border-[#00FF66]/20">
                              {pool.type.replace("_", " ")}
                            </span>
                            <span className="text-neutral-500 font-mono">
                              Pool Size: <strong className="text-neutral-300">{pool.totalPoolStaked.toLocaleString()} $VEK</strong>
                            </span>
                          </div>

                          <h3 className="font-display font-medium text-base text-white/95 leading-relaxed tracking-tight mb-2">
                            {pool.title}
                          </h3>
                          <p className="text-xs text-neutral-400 leading-relaxed mb-4 min-h-[40px]">
                            {pool.conditionDescription}
                          </p>

                          {/* Odds Progress Bar visual indicator */}
                          <div className="space-y-1.5 mb-5">
                            <div className="flex justify-between text-xs font-mono">
                              <span className="text-emerald-400">Yes {(pool.yesOdds * 100).toFixed(0)}%</span>
                              <span className="text-rose-400">No {(pool.noOdds * 100).toFixed(0)}%</span>
                            </div>
                            <div className="h-2 w-full bg-neutral-900 rounded-full overflow-hidden flex">
                              <div className="bg-emerald-500 h-full" style={{ width: `${pool.yesOdds * 100}%` }} />
                              <div className="bg-rose-500 h-full" style={{ width: `${pool.noOdds * 100}%` }} />
                            </div>
                          </div>
                        </div>

                        {/* Staking interactive section details */}
                        <div className="space-y-3 pt-3 border-t border-neutral-900">
                          {isStakingInPool ? (
                            <div className="bg-black/80 rounded-xl p-3 border border-neutral-850 space-y-3.5">
                              <div className="flex items-center justify-between text-xs font-mono">
                                <span className="text-neutral-500">Staking Choice</span>
                                <div className="flex space-x-1">
                                  <button
                                    onClick={() => setStakingChoice("yes")}
                                    className={`px-3 py-1 rounded-md text-xs font-bold transition cursor-pointer ${
                                      stakingChoice === "yes" ? "bg-emerald-500 text-black" : "bg-neutral-900 text-neutral-400 hover:bg-neutral-850"
                                    }`}
                                  >
                                    YES
                                  </button>
                                  <button
                                    onClick={() => setStakingChoice("no")}
                                    className={`px-3 py-1 rounded-md text-xs font-bold transition cursor-pointer ${
                                      stakingChoice === "no" ? "bg-rose-500 text-white" : "bg-neutral-900 text-neutral-400 hover:bg-neutral-850"
                                    }`}
                                  >
                                    NO
                                  </button>
                                </div>
                              </div>

                              <div className="space-y-1.5 flex flex-col">
                                <div className="flex items-center justify-between text-xs font-mono">
                                  <span className="text-neutral-500">Stake Amount</span>
                                  <span className="text-[#00FF66] font-bold">{stakingAmount} $VEK</span>
                                </div>
                                <input
                                  type="range"
                                  min="50"
                                  max="2000"
                                  step="50"
                                  value={stakingAmount}
                                  onChange={(e) => setStakingAmount(parseInt(e.target.value))}
                                  className="w-full h-1 bg-neutral-900 rounded-lg appearance-none cursor-pointer accent-[#00FF66]"
                                />
                                <div className="flex justify-between text-[10px] font-mono text-neutral-500 mt-1">
                                  <span>Min 50</span>
                                  <span>Max 2000</span>
                                </div>
                              </div>

                              <div className="flex space-x-2 text-xs font-semibold overflow-hidden">
                                <button
                                  onClick={handlePlaceStake}
                                  disabled={submittingBet === pool.id}
                                  className="flex-1 py-1.5 bg-[#00FF66] text-black rounded-lg hover:bg-[#00d055] transition text-center cursor-pointer"
                                >
                                  {submittingBet === pool.id ? "Resolving..." : "Confirm Stake"}
                                </button>
                                <button
                                  onClick={() => setStakingPoolId(null)}
                                  className="px-3 py-1 bg-neutral-900 border border-neutral-850 text-neutral-400 rounded-lg hover:text-white transition cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="flex flex-col space-y-3">
                              <div className="flex space-x-2.5">
                                <button
                                  onClick={() => {
                                    setStakingPoolId(pool.id);
                                    setStakingChoice("yes");
                                    setStakingAmount(250);
                                  }}
                                  className="flex-1 py-2 bg-neutral-905 hover:bg-emerald-950/30 hover:border-emerald-500/40 border border-neutral-800 text-emerald-400 rounded-xl text-xs font-mono font-bold transition text-center cursor-pointer"
                                >
                                  Stake YES (Buy @ ${(pool.yesOdds).toFixed(2)})
                                </button>
                                <button
                                  onClick={() => {
                                    setStakingPoolId(pool.id);
                                    setStakingChoice("no");
                                    setStakingAmount(250);
                                  }}
                                  className="flex-1 py-2 bg-neutral-905 hover:bg-rose-950/30 hover:border-rose-500/40 border border-neutral-800 text-rose-400 rounded-xl text-xs font-mono font-bold transition text-center cursor-pointer"
                                >
                                  Stake NO (Buy @ ${(pool.noOdds).toFixed(2)})
                                </button>
                              </div>

                              {totalStakedShares > 0 && (
                                <div className="flex items-center justify-between bg-neutral-900/50 p-2.5 rounded-lg border border-neutral-850/60 text-[11px] font-mono text-neutral-400">
                                  <span>My Live Stake:</span>
                                  <div className="flex space-x-3 text-white">
                                    {pool.userInvested.yesShares > 0 && (
                                      <span className="text-emerald-400">
                                        YES: {pool.userInvested.yesShares.toLocaleString()} $VEK
                                      </span>
                                    )}
                                    {pool.userInvested.noShares > 0 && (
                                      <span className="text-rose-400">
                                        NO: {pool.userInvested.noShares.toLocaleString()} $VEK
                                      </span>
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

              </div>
            )}

            {/* TAB 3: Consensus Blueprint (Sovereign Government + Developer Integration Blueprint) */}
            {activeTab === "blueprint" && (
              <div className="space-y-6">
                
                <div className="bg-neutral-950 border border-neutral-800 rounded-2xl p-6">
                  <div className="flex items-center space-x-3 mb-2 text-[#00FF66]">
                    <BookOpen className="w-6 h-6" />
                    <h2 className="text-xl font-display font-medium text-white">Sovereign & Developer Consensus Standards</h2>
                  </div>
                  <p className="text-sm text-neutral-400 leading-relaxed font-sans max-w-3xl">
                    By combining the strict regulation of state-level registries with the high velocity of developer-facing schemas, we are establishing the world's most trusted evaluation harness for high-impact production REST APIs.
                  </p>
                </div>

                {/* Split Informational Matrix */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  
                  {/* Sovereign Government Standard Panel */}
                  <div className="bg-neutral-950 border border-neutral-800 rounded-2xl p-5 space-y-4">
                    <div className="flex items-center justify-between pb-3 border-b border-neutral-900">
                      <span className="text-xs font-mono font-bold text-emerald-400 uppercase tracking-widest">01. SOVEREIGN GOV FRAMEWORK</span>
                      <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[9px] font-mono px-2 py-0.5 rounded">Compliance</span>
                    </div>

                    <div className="space-y-3.5 text-xs text-neutral-400 leading-relaxed">
                      <p>
                        Governments prioritize absolute reliability, local data residency, security parameters, and clear accountability. Legacy SOAP services are strictly audited but historically slow.
                      </p>
                      <ul className="space-y-2.5 list-disc pl-4 font-mono text-[11px] text-neutral-300">
                        <li><strong>Data Residency:</strong> Ensures regional sovereign boundaries (e.g. EU GDPR-Compliant, Canada Central residency enclaves, FedRAMP US Gov Cloud enclaves).</li>
                        <li><strong>Crypto Standards:</strong> Enforces FIPS 140-3 cryptography, TLS 1.3 tunnels, and certified NIST-SP-800-53 security keys.</li>
                        <li><strong>Regulatory Guardrails:</strong> Adheres to regional mandates such as the Treasury Board Directives, Canada Health Act, and FINTRAC Guideline 4.</li>
                      </ul>
                    </div>
                  </div>

                  {/* Fast-Paced Developer Standard Panel */}
                  <div className="bg-neutral-950 border border-neutral-800 rounded-2xl p-5 space-y-4">
                    <div className="flex items-center justify-between pb-3 border-b border-neutral-900">
                      <span className="text-xs font-mono font-bold text-cyan-400 uppercase tracking-widest">02. DEVELOPER VELOCITY</span>
                      <span className="bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 text-[9px] font-mono px-2 py-0.5 rounded">Performance</span>
                    </div>

                    <div className="space-y-3.5 text-xs text-neutral-400 leading-relaxed">
                      <p>
                        Developers prioritize velocity, response latency, clear Swagger validation, and zero-shot model binding. If a model can't easily discover the schema, the protocol is considered useless.
                      </p>
                      <ul className="space-y-2.5 list-disc pl-4 font-mono text-[11px] text-neutral-300">
                        <li><strong>Low Latency targets:</strong> High-throughput REST API execution completing in under 30ms on average to support live LLMs.</li>
                        <li><strong>Zero-Shot Binding:</strong> Semantic metadata parameters that query engines can cleanly interpret to compose custom integrations.</li>
                        <li><strong>Drift index immunization:</strong> Continuous synthetic checks that alert if parameters slide or schemas fail types.</li>
                      </ul>
                    </div>
                  </div>

                </div>

                {/* Interactive Sandbox Auditor Checklist */}
                <div className="bg-neutral-950 border border-neutral-800 rounded-2xl p-6">
                  <div className="border-b border-neutral-900 pb-4 mb-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-mono font-bold text-white uppercase tracking-wider flex items-center">
                        <span className="w-2 h-2 rounded-full bg-[#00FF66] mr-2 animate-pulse" />
                        Interactive Consensus Sandbox Score Evaluator
                      </h3>
                      <p className="text-xs text-neutral-400 mt-0.5">
                        Simulate how a custom endpoint compiles against our unified standards.
                      </p>
                    </div>
                    <span className="text-[10px] bg-neutral-900 text-[#00FF66] border border-neutral-800 font-mono px-2 py-1 rounded">
                      Standard: VEKAPI-V1-Draft
                    </span>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    
                    {/* Simulated Inputs Checklist */}
                    <div className="space-y-4">
                      <h4 className="text-xs font-mono font-bold text-neutral-300 uppercase tracking-wider">Configure Audit Parameters</h4>
                      
                      <div className="space-y-3.5">
                        <div className="grid grid-cols-2 gap-3.5">
                          <div>
                            <label className="block text-[10px] font-mono text-neutral-500 mb-1">REGULATORY ARCHITECTURE</label>
                            <select
                              id="audit-framework"
                              className="w-full bg-neutral-900 border border-neutral-800 rounded-lg py-1.5 px-3 text-xs font-mono text-neutral-300 focus:outline-none focus:border-[#00FF66]"
                            >
                              <option>FedRAMP High / NIST</option>
                              <option>HIPAA Protected Health</option>
                              <option>GDPR Zero-Leak Enclave</option>
                              <option>Canada Health Act (PIPEDA)</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-[10px] font-mono text-neutral-500 mb-1">SOVEREIGNTY ZONE</label>
                            <select
                              id="audit-region"
                              className="w-full bg-neutral-900 border border-neutral-800 rounded-lg py-1.5 px-3 text-xs font-mono text-neutral-300 focus:outline-none focus:border-[#00FF66]"
                            >
                              <option>US-Federal Gov Node</option>
                              <option>CA-Sovereign Central</option>
                              <option>EU-Dublin Enclave</option>
                              <option>Asia-Sovereign Tokyo</option>
                            </select>
                          </div>
                        </div>

                        {/* Toggle 1: NIST crypt signatures */}
                        <div className="flex items-center justify-between p-3 bg-neutral-900/50 rounded-xl border border-neutral-850">
                          <div className="space-y-0.5">
                            <span className="block text-xs font-mono font-semibold text-neutral-200">Certified NIST Key signatures</span>
                            <span className="block text-[10px] text-neutral-500">Signatures verified by audited hardware security modules</span>
                          </div>
                          <input
                            type="checkbox"
                            id="certified-key"
                            defaultChecked
                            className="w-4 h-4 rounded border-neutral-800 text-[#00FF66] focus:ring-0 focus:ring-offset-0 cursor-pointer accent-[#00FF66]"
                          />
                        </div>

                        {/* Toggle 2: Local region residency */}
                        <div className="flex items-center justify-between p-3 bg-neutral-900/50 rounded-xl border border-neutral-850">
                          <div className="space-y-0.5">
                            <span className="block text-xs font-mono font-semibold text-neutral-200">Verify Strict Data Sovereignty Residency</span>
                            <span className="block text-[10px] text-neutral-500">Ensures consumer payloads never leave geographic boundaries</span>
                          </div>
                          <input
                            type="checkbox"
                            id="data-residence"
                            defaultChecked
                            className="w-4 h-4 rounded border-neutral-800 text-[#00FF66] focus:ring-0 focus:ring-offset-0 cursor-pointer accent-[#00FF66]"
                          />
                        </div>

                        {/* Slider 1: LLM Discoverability schema */}
                        <div className="p-3 bg-neutral-900/50 rounded-xl border border-neutral-850 space-y-2">
                          <div className="flex items-center justify-between text-xs font-mono">
                            <span className="text-neutral-300">LLM Zero-Shot Tool Discoverability</span>
                            <span className="text-[#00FF66] font-bold">95%</span>
                          </div>
                          <div className="text-[10px] text-neutral-500">How clearly models can leverage parameter types autonomously</div>
                        </div>

                        {/* Slider 2: Latency Goals */}
                        <div className="p-3 bg-neutral-900/50 rounded-xl border border-neutral-850 space-y-2">
                          <div className="flex items-center justify-between text-xs font-mono">
                            <span className="text-neutral-300">Target Response Latency Goal</span>
                            <span className="text-cyan-400 font-bold">30ms</span>
                          </div>
                          <div className="text-[10px] text-neutral-500">Lower latency preserves model context budget response timelines</div>
                        </div>

                      </div>
                    </div>

                    {/* Result calculation panel */}
                    <div className="bg-black rounded-2xl border border-neutral-850 p-5 flex flex-col justify-between h-full">
                      <div className="space-y-4">
                        <div className="flex items-center justify-between pb-2 border-b border-neutral-900">
                          <span className="text-xs font-mono font-bold text-neutral-400 uppercase">Interactive Synthesis Result</span>
                          <span className="text-[10px] uppercase font-mono text-[#00FF66] bg-[#00FF66]/10 px-2 py-0.5 rounded">CONSENSUS VERIFIED</span>
                        </div>

                        <div className="space-y-3.5">
                          <div className="flex items-baseline justify-between">
                            <span className="text-xs text-neutral-400 font-sans">Simulated Consensus Standard Rating:</span>
                            <div className="text-right">
                              <span className="text-3xl font-mono font-bold text-[#00FF66]">96.8</span>
                              <span className="text-neutral-500 text-xs font-mono">/100</span>
                            </div>
                          </div>

                          <div className="p-3 bg-neutral-900/40 border border-neutral-800 rounded-xl">
                            <span className="block text-[10px] font-mono text-neutral-500 uppercase">CLASSIFICATION TIER</span>
                            <strong className="text-sm font-mono text-white tracking-wide block mt-1">Sovereign Tier Tier-1 (Highly Approved)</strong>
                            <p className="text-[11px] text-neutral-400 mt-1 font-sans leading-relaxed">
                              Passes all NIST SP 800-53 cryptography validation vectors with exceptionally low latency and high schema immutability. Approved for direct model integration.
                            </p>
                          </div>

                          <div className="bg-[#00FF66]/5 border border-[#00FF66]/10 p-3.5 rounded-xl font-sans text-xs text-neutral-400 leading-relaxed">
                            To list an endpoint onto the official registry, it must achieve at least a <strong className="text-white">70 Consolidated Rating</strong> under standard audit checks. Users can place stakes in prediction pools on whether listed APIs adhere to these standards.
                          </div>
                        </div>
                      </div>

                      <div className="mt-6 border-t border-neutral-900/80 pt-4 flex items-center justify-between text-xs font-mono text-neutral-500">
                        <span>Score formula: Weighted (Gov & Dev ratio)</span>
                        <span className="text-emerald-400 font-bold">Consensus Approved</span>
                      </div>
                    </div>

                  </div>
                </div>

              </div>
            )}

          </div>
        </div>

        {/* --- Brand Footer Section --- */}
        <footer className="mt-16 pt-8 border-t border-neutral-880 pb-12 flex flex-col md:flex-row items-center justify-between text-xs text-neutral-500 font-mono">
          <div>
            © 2026 Veklom API Trust Ledger. Aligning high-performance and sovereign transaction channels.
          </div>
          <div className="flex space-x-6 mt-4 md:mt-0">
            <a href="#rules" onClick={(e) => { e.preventDefault(); alert("Rule Consensus details: Monitored endpoints receive automated diagnostics every 4.5 seconds. Drift notifications trigger proportional re-alignment in the SLA prediction shares."); }} className="hover:text-white transition">Consensus Audit Spec</a>
            <a href="#sandbox" onClick={(e) => { e.preventDefault(); handleResetCredits(); }} className="hover:text-white transition">Replenish Sandbox Balance</a>
          </div>
        </footer>

      </div>
    </div>
  );
}
