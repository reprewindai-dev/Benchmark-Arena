export interface APIMetrics {
  id: string;
  name: string;
  provider: string;
  category: string;
  overallScore: number;
  validityIndex: number;
  mcpNativeIndex: number;
  driftIndex: number; // probability of schema drift or breaking changes (0 - 100)
  avgLatency: number; // millisecond run time
  throughput: number; // requests/sec verified
  uptime24h: number; // uptime percent
  totalStaked: number; // virtual $MCP staked
  status: 'excellent' | 'nominal' | 'degraded' | 'unstable';
  mcpSchema: {
    name: string;
    description: string;
    inputSchema: {
      type: string;
      properties: Record<string, any>;
      required?: string[];
    };
  };
  endpointUrl: string;
  description: string;
  // Merged Consensus Attributes
  govComplianceRating: number; // 0-100 rating based on regulatory guidelines
  devVelocityRating: number; // 0-100 rating based on swagger correctness & low friction
  sovereigntyRegion: string; // e.g. "US-Federal", "CA-Sovereign", "EU-Dublin"
  regulatoryFramework: string; // e.g. "FedRAMP High / NIST", "FINTRAC Guideline 4", "GDPR Zero-Leak"
  lastAuditedTimestamp: string;
}

export interface SLAStakingPool {
  id: string;
  apiId: string;
  apiName: string;
  type: 'latency' | 'schema_drift' | 'uptime' | 'auth_validity';
  title: string;
  conditionDescription: string;
  yesOdds: number; // between 0 and 1, e.g., 0.65 means $0.65 per Yes share
  noOdds: number;
  totalPoolStaked: number; // total $MCP staked in pool
  expiryTime: string;
  resolved: boolean;
  outcome: 'yes' | 'no' | null;
  userInvested: {
    yesShares: number;
    noShares: number;
  };
}

export interface ObservabilityOracleSignal {
  id: string;
  timestamp: string;
  apiId: string;
  apiName: string;
  eventType: 'ping_success' | 'type_mismatch' | 'unauthorized' | 'latency_spike' | 'schema_verified';
  status: 'ok' | 'alert' | 'critical';
  latency: number;
  details: string;
  verifiedByMCP: boolean;
}

export interface MCPAPICompilationResult {
  apiName: string;
  category: string;
  version: string;
  restEndpoint: string;
  rawInputDetected: string;
  schemaType: 'REST' | 'GraphQL' | 'Swagger' | 'GenericText';
  mcpToolDefinition: {
    name: string;
    description: string;
    inputSchema: {
      type: string;
      properties: Record<string, { type: string; description: string; required?: boolean }>;
      required: string[];
    };
  };
  syntheticVerificationResult: {
    latencyMs: number;
    driftScore: number; // 0 (none) - 100 (complete deviation)
    uniquenessFactor: number;
    comprehensionScore: number; // AI feedback on clarity for agency (0-100)
    aiFeedback: string;
  };
}

export interface TrustNode {
  id: string;
  name: string;
  region: string;
  weight: number;
  trustScore: number;
  active: boolean;
}

