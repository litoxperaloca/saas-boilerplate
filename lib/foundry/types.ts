export interface FoundryDeployment {
  deployment: string;
  endpoint: string;
  apiVersion: string;
  apiKey?: string;
  accountName?: string;
  resourceGroup?: string;
  subscriptionId?: string;
  modelName?: string;
  modelVersion?: string;
  source: 'az-cli' | 'env';
}

export interface AgentDefinition {
  id: string;
  name: string;
  description?: string;
  deployment: string;
  tools: string[];
  skills: string[];
  permissions: string[];
  scheduledTasks: string[];
}

export interface AgentTokenUsage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
}

export interface AgentLogEntry {
  id: string;
  agentId: string;
  timestamp: string;
  level: 'info' | 'error';
  message: string;
  details?: string;
  source?: 'runtime' | 'appinsights';
}
