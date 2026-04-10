import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { AgentDefinition, FoundryDeployment } from '@/lib/foundry/types';

const execFileAsync = promisify(execFile);

const DEFAULT_API_VERSION = process.env.FOUNDRY_API_VERSION || '2024-10-21';
const CACHE_TTL_MS = Number(process.env.FOUNDRY_CACHE_TTL_MS || '300000');
const AZ_TIMEOUT_MS = Number(process.env.FOUNDRY_AZ_TIMEOUT_MS || '30000');

interface DeploymentCache {
  value: FoundryDeployment[];
  expiresAt: number;
}

interface ChatMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string;
}

interface ChatCompletionInput {
  deployment: string;
  messages: ChatMessage[];
  maxTokens?: number;
  temperature?: number;
  topP?: number;
}

const cache: DeploymentCache = {
  value: [],
  expiresAt: 0,
};

const normalizeEndpoint = (value: string) => value.replace(/\/+$/, '');

const parseJsonEnv = <T>(value: string | undefined, fallback: T): T => {
  if (!value) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
};

const runAzJson = async (
  args: string[],
  options?: { allowFail?: boolean },
): Promise<any> => {
  const fullArgs = [...args, '--output', 'json'];
  if (process.env.FOUNDRY_AZ_SUBSCRIPTION_ID) {
    fullArgs.push('--subscription', process.env.FOUNDRY_AZ_SUBSCRIPTION_ID);
  }
  try {
    const { stdout } = await execFileAsync('az', fullArgs, {
      timeout: AZ_TIMEOUT_MS,
      maxBuffer: 10 * 1024 * 1024,
    });
    if (!stdout) return null;
    return JSON.parse(stdout);
  } catch (error) {
    if (options?.allowFail) return null;
    throw error;
  }
};

const runAzText = async (args: string[]): Promise<string | null> => {
  const fullArgs = [...args, '--output', 'tsv'];
  if (process.env.FOUNDRY_AZ_SUBSCRIPTION_ID) {
    fullArgs.push('--subscription', process.env.FOUNDRY_AZ_SUBSCRIPTION_ID);
  }
  try {
    const { stdout } = await execFileAsync('az', fullArgs, {
      timeout: AZ_TIMEOUT_MS,
      maxBuffer: 2 * 1024 * 1024,
    });
    return stdout?.trim() || null;
  } catch {
    return null;
  }
};

const getEnvDeployments = (): FoundryDeployment[] => {
  const raw = parseJsonEnv<any[]>(process.env.FOUNDRY_DEPLOYMENTS_JSON, []);
  return raw
    .map((item) => ({
      deployment: String(item.deployment || ''),
      endpoint: normalizeEndpoint(String(item.endpoint || '')),
      apiVersion: String(item.apiVersion || DEFAULT_API_VERSION),
      apiKey: item.apiKey ? String(item.apiKey) : undefined,
      accountName: item.accountName ? String(item.accountName) : undefined,
      resourceGroup: item.resourceGroup ? String(item.resourceGroup) : undefined,
      subscriptionId: item.subscriptionId ? String(item.subscriptionId) : undefined,
      modelName: item.modelName ? String(item.modelName) : undefined,
      modelVersion: item.modelVersion ? String(item.modelVersion) : undefined,
      source: 'env' as const,
    }))
    .filter((item) => Boolean(item.deployment) && Boolean(item.endpoint));
};

const getAllowlist = () =>
  (process.env.FOUNDRY_ACCOUNT_ALLOWLIST || '')
    .split(',')
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);

const getAzDiscoveredDeployments = async (): Promise<FoundryDeployment[]> => {
  if (process.env.FOUNDRY_ENABLE_AZ_CLI_DISCOVERY === 'false') return [];

  const allowlist = getAllowlist();
  const accounts = (await runAzJson(
    ['cognitiveservices', 'account', 'list'],
    { allowFail: true },
  )) as any[] | null;
  if (!accounts) return [];

  const openAiAccounts = accounts.filter((account) => {
    const kind = String(account.kind || '').toLowerCase();
    const skuName = String(account.sku?.name || '').toLowerCase();
    const name = String(account.name || '').toLowerCase();
    const isOpenAi = kind.includes('openai') || skuName.includes('openai') || name.includes('openai');
    if (!isOpenAi) return false;
    if (allowlist.length === 0) return true;
    return allowlist.includes(name);
  });

  const deployments: FoundryDeployment[] = [];
  for (const account of openAiAccounts) {
    const accountName = String(account.name || '');
    const resourceGroup = String(account.resourceGroup || '');
    const subscriptionId = String(account.subscription || account.subscriptionId || '');
    const endpoint = normalizeEndpoint(
      String(account.properties?.endpoint || account.endpoint || ''),
    );
    if (!accountName || !resourceGroup || !endpoint) continue;

    const keys = await runAzJson(
      ['cognitiveservices', 'account', 'keys', 'list', '-g', resourceGroup, '-n', accountName],
      { allowFail: true },
    );
    const apiKey = keys?.key1 ? String(keys.key1) : undefined;

    const accountDeployments = (await runAzJson(
      ['cognitiveservices', 'account', 'deployment', 'list', '-g', resourceGroup, '-n', accountName],
      { allowFail: true },
    )) as any[] | null;
    if (!accountDeployments) continue;

    for (const deployment of accountDeployments) {
      const deploymentName = String(deployment.name || deployment.deploymentName || '');
      if (!deploymentName) continue;
      deployments.push({
        deployment: deploymentName,
        endpoint,
        apiVersion: DEFAULT_API_VERSION,
        apiKey,
        accountName,
        resourceGroup,
        subscriptionId: subscriptionId || undefined,
        modelName: deployment.properties?.model?.name || deployment.model?.name,
        modelVersion: deployment.properties?.model?.version || deployment.model?.version,
        source: 'az-cli',
      });
    }
  }

  return deployments;
};

const dedupeDeployments = (items: FoundryDeployment[]): FoundryDeployment[] => {
  const map = new Map<string, FoundryDeployment>();
  for (const item of items) {
    const key = item.deployment.toLowerCase();
    map.set(key, item);
  }
  return Array.from(map.values());
};

const getDeploymentsFromSource = async () => {
  const azDeployments = await getAzDiscoveredDeployments();
  const envDeployments = getEnvDeployments();
  return dedupeDeployments([...azDeployments, ...envDeployments]);
};

export class AzureOpenAiFoundryService {
  async listDeployments(options?: { forceRefresh?: boolean }) {
    const now = Date.now();
    if (!options?.forceRefresh && cache.expiresAt > now && cache.value.length > 0) {
      return cache.value;
    }
    const deployments = await getDeploymentsFromSource();
    cache.value = deployments;
    cache.expiresAt = now + CACHE_TTL_MS;
    return deployments;
  }

  async resolveDeployment(deploymentName: string) {
    const deployments = await this.listDeployments();
    const found = deployments.find(
      (item) => item.deployment.toLowerCase() === deploymentName.toLowerCase(),
    );
    if (!found) {
      throw new Error(`Deployment "${deploymentName}" not found`);
    }
    return found;
  }

  async getBearerToken() {
    return runAzText([
      'account',
      'get-access-token',
      '--resource',
      'https://cognitiveservices.azure.com',
      '--query',
      'accessToken',
    ]);
  }

  private async getAuthHeaders(deployment: FoundryDeployment) {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (deployment.apiKey) {
      headers['api-key'] = deployment.apiKey;
      return headers;
    }
    const token = await this.getBearerToken();
    if (!token) {
      throw new Error(
        `No API key for deployment "${deployment.deployment}" and no AAD token available via Azure CLI`,
      );
    }
    headers.Authorization = `Bearer ${token}`;
    return headers;
  }

  async chatCompletion(input: ChatCompletionInput) {
    const deployment = await this.resolveDeployment(input.deployment);
    const headers = await this.getAuthHeaders(deployment);
    const apiVersion = deployment.apiVersion || DEFAULT_API_VERSION;
    const url = `${deployment.endpoint}/openai/deployments/${deployment.deployment}/chat/completions?api-version=${apiVersion}`;

    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        messages: input.messages,
        max_tokens: input.maxTokens ?? 1000,
        temperature: input.temperature ?? 0.7,
        top_p: input.topP ?? 0.95,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Foundry chat completion failed (${response.status}): ${errorText}`);
    }

    return response.json();
  }

  async embeddings(input: { deployment: string; input: string | string[] }) {
    const deployment = await this.resolveDeployment(input.deployment);
    const headers = await this.getAuthHeaders(deployment);
    const apiVersion = deployment.apiVersion || DEFAULT_API_VERSION;
    const url = `${deployment.endpoint}/openai/deployments/${deployment.deployment}/embeddings?api-version=${apiVersion}`;

    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        input: input.input,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Foundry embeddings failed (${response.status}): ${errorText}`);
    }

    return response.json();
  }

  async generateText(input: ChatCompletionInput) {
    const raw = await this.chatCompletion(input);
    const content = raw?.choices?.[0]?.message?.content || '';
    return {
      content,
      raw,
      usage: raw?.usage || null,
    };
  }

  async listAgentsFromEnv() {
    const raw = parseJsonEnv<any[]>(process.env.FOUNDRY_AGENTS_JSON, []);
    return raw
      .map((agent) => ({
        id: String(agent.id || ''),
        name: String(agent.name || ''),
        description: agent.description ? String(agent.description) : undefined,
        deployment: String(agent.deployment || ''),
        tools: Array.isArray(agent.tools) ? agent.tools.map(String) : [],
        skills: Array.isArray(agent.skills) ? agent.skills.map(String) : [],
        permissions: Array.isArray(agent.permissions)
          ? agent.permissions.map(String)
          : [],
        scheduledTasks: Array.isArray(agent.scheduledTasks)
          ? agent.scheduledTasks.map(String)
          : [],
      }))
      .filter((agent) => agent.id && agent.name && agent.deployment) as AgentDefinition[];
  }
}

export const azureOpenAiFoundryService = new AzureOpenAiFoundryService();
