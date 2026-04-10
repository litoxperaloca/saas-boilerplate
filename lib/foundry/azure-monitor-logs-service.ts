import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { randomUUID } from 'node:crypto';
import { AgentLogEntry } from '@/lib/foundry/types';

const execFileAsync = promisify(execFile);

const AZ_TIMEOUT_MS = Number(process.env.FOUNDRY_AZ_TIMEOUT_MS || '30000');
const DEFAULT_LIMIT = Number(process.env.FOUNDRY_LOGS_DEFAULT_LIMIT || '100');
const DEFAULT_OFFSET = process.env.FOUNDRY_APPINSIGHTS_OFFSET || '24h';

const BASIC_QUERY_TEMPLATE = `
traces
| where timestamp > ago({offset})
| where message has "{agentId}"
| project timestamp, severityLevel, message, operation_Id, cloud_RoleName, itemType="trace", durationMs=todouble(null), customDimensions
| order by timestamp desc
| take {limit}
`.trim();

const PRODUCTION_QUERY_TEMPLATE = `
let agentId = "{agentId}";
let deploymentName = "{deployment}";
let startTime = ago({offset});
let tracesData =
  traces
  | where timestamp > startTime
  | where message has agentId
      or tostring(customDimensions.agentId) =~ agentId
      or tostring(customDimensions["agent.id"]) =~ agentId
  | where deploymentName == ""
      or message has deploymentName
      or tostring(customDimensions.deployment) has deploymentName
      or tostring(customDimensions["ai.deployment"]) has deploymentName
  | project
      timestamp,
      severityLevel = toint(coalesce(severityLevel, 1)),
      message = tostring(message),
      operation_Id,
      cloud_RoleName,
      itemType = "trace",
      durationMs = todouble(null),
      customDimensions;
let requestsData =
  requests
  | where timestamp > startTime
  | where tostring(customDimensions.agentId) =~ agentId
      or tostring(customDimensions["agent.id"]) =~ agentId
      or tostring(name) has agentId
  | where deploymentName == ""
      or tostring(customDimensions.deployment) has deploymentName
      or tostring(customDimensions["ai.deployment"]) has deploymentName
      or tostring(name) has deploymentName
  | project
      timestamp,
      severityLevel = iff(success == false or toint(resultCode) >= 500, 3, 1),
      message = strcat("request ", name, " result=", tostring(resultCode), " success=", tostring(success)),
      operation_Id,
      cloud_RoleName,
      itemType = "request",
      durationMs = todouble(duration / 1ms),
      customDimensions;
let dependenciesData =
  dependencies
  | where timestamp > startTime
  | where tostring(customDimensions.agentId) =~ agentId
      or tostring(customDimensions["agent.id"]) =~ agentId
      or tostring(name) has agentId
  | where deploymentName == ""
      or tostring(customDimensions.deployment) has deploymentName
      or tostring(customDimensions["ai.deployment"]) has deploymentName
      or tostring(target) has deploymentName
  | project
      timestamp,
      severityLevel = iff(success == false, 3, 1),
      message = strcat("dependency ", name, " target=", tostring(target), " success=", tostring(success)),
      operation_Id,
      cloud_RoleName,
      itemType = "dependency",
      durationMs = todouble(duration / 1ms),
      customDimensions;
let exceptionsData =
  exceptions
  | where timestamp > startTime
  | where tostring(customDimensions.agentId) =~ agentId
      or tostring(customDimensions["agent.id"]) =~ agentId
      or tostring(message) has agentId
  | where deploymentName == ""
      or tostring(customDimensions.deployment) has deploymentName
      or tostring(customDimensions["ai.deployment"]) has deploymentName
  | project
      timestamp,
      severityLevel = 3,
      message = tostring(message),
      operation_Id,
      cloud_RoleName,
      itemType = "exception",
      durationMs = todouble(null),
      customDimensions;
union tracesData, requestsData, dependenciesData, exceptionsData
| order by timestamp desc
| take {limit}
`.trim();

const QUERY_TEMPLATES: Record<string, string> = {
  basic: BASIC_QUERY_TEMPLATE,
  production: PRODUCTION_QUERY_TEMPLATE,
};

const getProvider = () =>
  (process.env.FOUNDRY_LOGS_PROVIDER || 'runtime').toLowerCase();

const getQueryTemplate = () => {
  const custom = process.env.FOUNDRY_APPINSIGHTS_QUERY_TEMPLATE?.trim();
  if (custom) return custom;
  const profile = (process.env.FOUNDRY_APPINSIGHTS_QUERY_PROFILE || 'production')
    .trim()
    .toLowerCase();
  return QUERY_TEMPLATES[profile] || PRODUCTION_QUERY_TEMPLATE;
};

const allowsAppInsights = () => {
  const provider = getProvider();
  return provider === 'appinsights' || provider === 'hybrid';
};

const runAzJson = async (args: string[]) => {
  const fullArgs = [...args, '--output', 'json'];
  if (process.env.FOUNDRY_AZ_SUBSCRIPTION_ID) {
    fullArgs.push('--subscription', process.env.FOUNDRY_AZ_SUBSCRIPTION_ID);
  }
  const { stdout } = await execFileAsync('az', fullArgs, {
    timeout: AZ_TIMEOUT_MS,
    maxBuffer: 10 * 1024 * 1024,
  });
  if (!stdout) return null;
  return JSON.parse(stdout);
};

const resolveAppIdFromEnv = () => process.env.FOUNDRY_APPINSIGHTS_APP_ID || '';

const resolveAppId = async () => {
  const appId = resolveAppIdFromEnv();
  if (!appId) {
    throw new Error(
      'FOUNDRY_APPINSIGHTS_APP_ID is required when FOUNDRY_LOGS_PROVIDER includes appinsights',
    );
  }
  return appId;
};

const sanitizeTimespan = (value: string) =>
  /^[0-9]+[smhdw]$/i.test(value.trim()) ? value.trim() : DEFAULT_OFFSET;

const sanitizeKqlString = (value: string) => value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');

const fillTemplate = (template: string, variables: Record<string, string | number>) => {
  return template.replace(/\{(\w+)\}/g, (_, key) =>
    Object.prototype.hasOwnProperty.call(variables, key)
      ? String(variables[key])
      : `{${key}}`,
  );
};

const parseTableLogs = (result: any, agentId: string): AgentLogEntry[] => {
  const tables = Array.isArray(result?.tables) ? result.tables : [];
  const table = tables[0];
  if (!table || !Array.isArray(table.columns) || !Array.isArray(table.rows)) {
    return [];
  }

  const columnNames: string[] = table.columns.map((column: any) =>
    String(column.name || ''),
  );
  const idxTimestamp = columnNames.findIndex((name) => name === 'timestamp');
  const idxSeverity = columnNames.findIndex((name) => name === 'severityLevel');
  const idxMessage = columnNames.findIndex((name) => name === 'message');
  const idxDetails = columnNames.findIndex((name) => name === 'customDimensions');
  const idxOperationId = columnNames.findIndex((name) => name === 'operation_Id');
  const idxCloudRoleName = columnNames.findIndex((name) => name === 'cloud_RoleName');
  const idxItemType = columnNames.findIndex((name) => name === 'itemType');
  const idxDurationMs = columnNames.findIndex((name) => name === 'durationMs');

  return table.rows
    .map((row: any[]): AgentLogEntry => {
      const timestamp =
        idxTimestamp >= 0 && row[idxTimestamp]
          ? new Date(row[idxTimestamp]).toISOString()
          : new Date().toISOString();
      const severityRaw = idxSeverity >= 0 ? Number(row[idxSeverity] ?? 0) : 0;
      const message = idxMessage >= 0 ? String(row[idxMessage] || '') : '';
      const operationId = idxOperationId >= 0 ? String(row[idxOperationId] || '') : '';
      const roleName = idxCloudRoleName >= 0 ? String(row[idxCloudRoleName] || '') : '';
      const itemType = idxItemType >= 0 ? String(row[idxItemType] || '') : '';
      const durationMs =
        idxDurationMs >= 0 && row[idxDurationMs] != null
          ? Number(row[idxDurationMs])
          : NaN;
      const rawCustomDimensions =
        idxDetails >= 0 && row[idxDetails] != null
          ? typeof row[idxDetails] === 'string'
            ? row[idxDetails]
            : JSON.stringify(row[idxDetails])
          : '';

      const metadataParts = [
        operationId ? `operationId=${operationId}` : '',
        roleName ? `cloudRoleName=${roleName}` : '',
        itemType ? `itemType=${itemType}` : '',
        Number.isFinite(durationMs) ? `durationMs=${durationMs.toFixed(2)}` : '',
        rawCustomDimensions ? `customDimensions=${rawCustomDimensions}` : '',
      ].filter(Boolean);

      return {
        id: randomUUID(),
        agentId,
        timestamp,
        level: severityRaw >= 3 ? ('error' as const) : ('info' as const),
        message,
        details: metadataParts.join(' | ') || undefined,
        source: 'appinsights' as const,
      };
    })
    .filter((entry: AgentLogEntry) => entry.message.length > 0);
};

export const getFoundryLogsProvider = () => getProvider();

export const queryAppInsightsAgentLogs = async (params: {
  agentId: string;
  deployment?: string;
  limit?: number;
  offset?: string;
}) => {
  if (!allowsAppInsights()) return [];

  const appId = await resolveAppId();
  const limit = Math.max(1, Math.min(500, params.limit || DEFAULT_LIMIT));
  const offset = sanitizeTimespan(params.offset || DEFAULT_OFFSET);
  const deployment = sanitizeKqlString(params.deployment || '');
  const query = fillTemplate(getQueryTemplate(), {
    agentId: sanitizeKqlString(params.agentId),
    deployment,
    limit,
    offset,
  });

  const result = await runAzJson([
    'monitor',
    'app-insights',
    'query',
    '--app',
    appId,
    '--analytics-query',
    query,
  ]);

  return parseTableLogs(result, params.agentId);
};
