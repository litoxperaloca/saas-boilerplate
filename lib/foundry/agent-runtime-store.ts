import { randomUUID } from 'node:crypto';
import { AgentLogEntry, AgentTokenUsage } from '@/lib/foundry/types';

interface AgentRuntimeState {
  logs: AgentLogEntry[];
  usage: Record<string, AgentTokenUsage>;
}

const getState = () => {
  const globalValue = globalThis as unknown as { __agentRuntimeState?: AgentRuntimeState };
  if (!globalValue.__agentRuntimeState) {
    globalValue.__agentRuntimeState = {
      logs: [],
      usage: {},
    };
  }
  return globalValue.__agentRuntimeState;
};

export const appendAgentLog = (entry: Omit<AgentLogEntry, 'id' | 'timestamp'>) => {
  const state = getState();
  state.logs.unshift({
    id: randomUUID(),
    timestamp: new Date().toISOString(),
    source: entry.source || 'runtime',
    ...entry,
  });
  state.logs = state.logs.slice(0, 500);
};

export const listAgentLogs = (agentId: string, limit = 100) => {
  const state = getState();
  return state.logs.filter((entry) => entry.agentId === agentId).slice(0, limit);
};

export const appendTokenUsage = (
  agentId: string,
  usage: Partial<AgentTokenUsage> | null | undefined,
) => {
  if (!usage) return;
  const state = getState();
  const current = state.usage[agentId] || {
    promptTokens: 0,
    completionTokens: 0,
    totalTokens: 0,
  };
  current.promptTokens += Number(usage.promptTokens || 0);
  current.completionTokens += Number(usage.completionTokens || 0);
  current.totalTokens += Number(usage.totalTokens || 0);
  state.usage[agentId] = current;
};

export const getTokenUsage = (agentId: string): AgentTokenUsage => {
  const state = getState();
  return (
    state.usage[agentId] || {
      promptTokens: 0,
      completionTokens: 0,
      totalTokens: 0,
    }
  );
};
