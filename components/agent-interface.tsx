'use client';

import { useEffect, useMemo, useState } from 'react';
import { Bot, MessageSquare, Pencil, List, ScrollText, X, Send } from 'lucide-react';
import { useSitePreferences } from '@/hooks/use-site-preferences';
import { getDictionary } from '@/lib/i18n';
import { Badge, Button } from '@/components/ui';

interface AgentInfo {
  id: string;
  name: string;
  description?: string;
  deployment: string;
  tools: string[];
  skills: string[];
  permissions: string[];
  scheduledTasks: string[];
  deploymentInfo?: {
    endpoint: string;
    modelName?: string;
    modelVersion?: string;
    accountName?: string;
    resourceGroup?: string;
    source?: string;
  } | null;
  tokenUsageStats?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

interface AgentLog {
  id: string;
  timestamp: string;
  level: 'info' | 'error';
  message: string;
  details?: string;
  source?: 'runtime' | 'appinsights';
}

interface AgentChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
}

interface AgentUiConfig {
  showTools: boolean;
  showSkills: boolean;
  showPermissions: boolean;
  showScheduledTasks: boolean;
  showTokenUsageStats: boolean;
  allowConfigEdit: boolean;
  allowAgentSelection: boolean;
  allowLogs: boolean;
  allowChat: boolean;
}

interface AgentInterfaceProps {
  title?: string;
  description?: string;
  apiBasePath?: string;
  className?: string;
  initialAgentId?: string;
  uiConfig?: Partial<AgentUiConfig>;
}

const defaultUiConfig: AgentUiConfig = {
  showTools: true,
  showSkills: true,
  showPermissions: true,
  showScheduledTasks: true,
  showTokenUsageStats: true,
  allowConfigEdit: true,
  allowAgentSelection: true,
  allowLogs: true,
  allowChat: true,
};

const parseEnvUiConfig = (): Partial<AgentUiConfig> => {
  const raw = process.env.NEXT_PUBLIC_AGENT_UI_CONFIG_JSON;
  if (!raw) return {};
  try {
    return JSON.parse(raw) as Partial<AgentUiConfig>;
  } catch {
    return {};
  }
};

const formatDateTime = (iso: string, locale: string) => {
  try {
    return new Date(iso).toLocaleString(locale);
  } catch {
    return iso;
  }
};

export function AgentInterface({
  title,
  description,
  apiBasePath = '/api/foundry',
  className = '',
  initialAgentId,
  uiConfig,
}: AgentInterfaceProps) {
  const mergedUiConfig = {
    ...defaultUiConfig,
    ...parseEnvUiConfig(),
    ...(uiConfig || {}),
  };

  const { locale } = useSitePreferences();
  const t = getDictionary(locale);

  const [agents, setAgents] = useState<AgentInfo[]>([]);
  const [currentAgentId, setCurrentAgentId] = useState<string>(initialAgentId || '');
  const [loadingAgents, setLoadingAgents] = useState(false);
  const [agentsError, setAgentsError] = useState('');

  const [showChatModal, setShowChatModal] = useState(false);
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [showAgentListModal, setShowAgentListModal] = useState(false);
  const [showLogsModal, setShowLogsModal] = useState(false);

  const [chatMessages, setChatMessages] = useState<AgentChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState('');

  const [logs, setLogs] = useState<AgentLog[]>([]);
  const [logsLoading, setLogsLoading] = useState(false);
  const [logsError, setLogsError] = useState('');

  const [temperature, setTemperature] = useState(0.7);
  const [topP, setTopP] = useState(0.95);
  const [maxTokens, setMaxTokens] = useState(1000);
  const [systemPrompt, setSystemPrompt] = useState(
    process.env.NEXT_PUBLIC_AGENT_DEFAULT_SYSTEM_PROMPT || '',
  );

  const loadAgents = async () => {
    setLoadingAgents(true);
    setAgentsError('');
    try {
      const response = await fetch(`${apiBasePath}/agents`);
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to load agents');
      }
      const nextAgents = Array.isArray(data.agents) ? data.agents : [];
      setAgents(nextAgents);
      const fallback = initialAgentId || data.defaultAgentId || nextAgents[0]?.id || '';
      setCurrentAgentId((current) => current || fallback);
    } catch (error: any) {
      setAgentsError(error.message || 'Failed to load agents');
    } finally {
      setLoadingAgents(false);
    }
  };

  const loadLogs = async (agentId: string, deployment?: string) => {
    if (!agentId) return;
    setLogsLoading(true);
    setLogsError('');
    try {
      const params = new URLSearchParams();
      params.set('agentId', agentId);
      params.set('limit', '200');
      if (deployment) params.set('deployment', deployment);
      const response = await fetch(`${apiBasePath}/logs?${params.toString()}`);
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to load logs');
      }
      setLogs(Array.isArray(data.logs) ? data.logs : []);
    } catch (error: any) {
      setLogsError(error.message || 'Failed to load logs');
    } finally {
      setLogsLoading(false);
    }
  };

  useEffect(() => {
    loadAgents();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const currentAgent = useMemo(
    () => agents.find((agent) => agent.id === currentAgentId) || null,
    [agents, currentAgentId],
  );

  useEffect(() => {
    if (showLogsModal && currentAgentId) {
      loadLogs(currentAgentId, currentAgent?.deployment);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showLogsModal, currentAgentId, currentAgent?.deployment]);

  const sendMessage = async () => {
    if (!currentAgent || !chatInput.trim() || chatLoading) return;
    setChatError('');
    const userText = chatInput.trim();
    setChatInput('');

    const userMessage: AgentChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: userText,
    };
    setChatMessages((prev) => [...prev, userMessage]);
    setChatLoading(true);

    try {
      const history = [...chatMessages, userMessage].map((message) => ({
        role: message.role,
        content: message.content,
      }));
      const messages = systemPrompt
        ? [{ role: 'system', content: systemPrompt }, ...history]
        : history;

      const response = await fetch(`${apiBasePath}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          agentId: currentAgent.id,
          messages,
          temperature,
          topP,
          maxTokens,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Chat request failed');
      }

      const assistantMessage: AgentChatMessage = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: String(data.message || ''),
      };
      setChatMessages((prev) => [...prev, assistantMessage]);
      await loadAgents();
    } catch (error: any) {
      setChatError(error.message || 'Chat request failed');
    } finally {
      setChatLoading(false);
    }
  };

  const cardTitle = title || t.dashboard.agentCardTitle || 'Agent Interface';
  const cardDescription =
    description ||
    t.dashboard.agentCardDescription ||
    'Interact with a selected Foundry agent and manage its runtime settings.';

  return (
    <div
      className={`rounded-xl border border-[var(--border-color)] bg-[var(--surface)] p-5 text-[var(--text-primary)] shadow-lg ${className}`.trim()}
    >
      <div className="flex flex-wrap justify-between gap-4">
        <div>
          <h3 className="text-lg font-semibold">{cardTitle}</h3>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">{cardDescription}</p>
        </div>
        <div className="flex items-start gap-2">
          {mergedUiConfig.allowChat && (
            <Button
              onClick={() => setShowChatModal(true)}
            >
              <MessageSquare size={16} />
              {t.dashboard.agentChatButton || 'Chat'}
            </Button>
          )}
          {mergedUiConfig.allowConfigEdit && (
            <Button
              onClick={() => setShowConfigModal(true)}
              variant="secondary"
            >
              <Pencil size={16} />
              {t.dashboard.agentEditButton || 'Edit'}
            </Button>
          )}
          {mergedUiConfig.allowAgentSelection && (
            <Button
              onClick={() => setShowAgentListModal(true)}
              variant="secondary"
            >
              <List size={16} />
              {t.dashboard.agentListButton || 'View Agent List'}
            </Button>
          )}
          {mergedUiConfig.allowLogs && (
            <Button
              onClick={() => setShowLogsModal(true)}
              variant="secondary"
            >
              <ScrollText size={16} />
              {t.dashboard.agentLogsButton || 'Logs'}
            </Button>
          )}
        </div>
      </div>

      <div className="mt-4 rounded-lg border border-[var(--border-color)] bg-[var(--surface-muted)] p-4">
        {loadingAgents ? (
          <p className="text-sm text-[var(--text-secondary)]">{t.common.loading}</p>
        ) : agentsError ? (
          <p className="text-sm text-red-500">{agentsError}</p>
        ) : currentAgent ? (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Bot size={16} />
              <p className="font-medium">{currentAgent.name}</p>
            </div>
            <p className="text-sm text-[var(--text-secondary)]">
              {currentAgent.description || `${t.dashboard.agentDeploymentLabel || 'Deployment'}: ${currentAgent.deployment}`}
            </p>
            <div className="grid gap-2 text-xs text-[var(--text-secondary)] sm:grid-cols-2">
              <p>
                {t.dashboard.agentDeploymentLabel || 'Deployment'}:{' '}
                <span className="font-semibold text-[var(--text-primary)]">
                  {currentAgent.deployment}
                </span>
              </p>
              <p>
                {t.dashboard.agentModelLabel || 'Model'}:{' '}
                <span className="font-semibold text-[var(--text-primary)]">
                  {currentAgent.deploymentInfo?.modelName || 'n/a'}
                </span>
              </p>
              <p>
                Endpoint:{' '}
                <span className="font-semibold text-[var(--text-primary)] break-all">
                  {currentAgent.deploymentInfo?.endpoint || 'n/a'}
                </span>
              </p>
              <p>
                Source:{' '}
                <span className="font-semibold text-[var(--text-primary)]">
                  {currentAgent.deploymentInfo?.source || 'n/a'}
                </span>
              </p>
            </div>
            <div className="grid gap-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
              {mergedUiConfig.showTools && (
                <div>
                  <p className="font-semibold">{t.dashboard.agentToolsLabel || 'Tools'}</p>
                  <p className="text-[var(--text-secondary)]">
                    {currentAgent.tools.join(', ') || '-'}
                  </p>
                </div>
              )}
              {mergedUiConfig.showSkills && (
                <div>
                  <p className="font-semibold">{t.dashboard.agentSkillsLabel || 'Skills'}</p>
                  <p className="text-[var(--text-secondary)]">
                    {currentAgent.skills.join(', ') || '-'}
                  </p>
                </div>
              )}
              {mergedUiConfig.showPermissions && (
                <div>
                  <p className="font-semibold">{t.dashboard.agentPermissionsLabel || 'Permissions'}</p>
                  <p className="text-[var(--text-secondary)]">
                    {currentAgent.permissions.join(', ') || '-'}
                  </p>
                </div>
              )}
              {mergedUiConfig.showScheduledTasks && (
                <div>
                  <p className="font-semibold">{t.dashboard.agentScheduledTasksLabel || 'Scheduled Tasks'}</p>
                  <p className="text-[var(--text-secondary)]">
                    {currentAgent.scheduledTasks.join(', ') || '-'}
                  </p>
                </div>
              )}
            </div>
            {mergedUiConfig.showTokenUsageStats && (
              <div className="rounded-md border border-[var(--border-color)] bg-[var(--surface)] p-3 text-xs">
                <p className="font-semibold">{t.dashboard.agentTokenUsageLabel || 'Token Usage Stats'}</p>
                <div className="mt-2 grid gap-2 sm:grid-cols-3">
                  <p>
                    Prompt:{' '}
                    <span className="font-semibold">
                      {currentAgent.tokenUsageStats?.promptTokens || 0}
                    </span>
                  </p>
                  <p>
                    Completion:{' '}
                    <span className="font-semibold">
                      {currentAgent.tokenUsageStats?.completionTokens || 0}
                    </span>
                  </p>
                  <p>
                    Total:{' '}
                    <span className="font-semibold">
                      {currentAgent.tokenUsageStats?.totalTokens || 0}
                    </span>
                  </p>
                </div>
              </div>
            )}
          </div>
        ) : (
          <p className="text-sm text-[var(--text-secondary)]">
            {t.dashboard.agentNoAgentSelected || 'No agent selected'}
          </p>
        )}
      </div>

      {showChatModal && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]">
          <div className="max-h-[85vh] w-full max-w-3xl rounded-xl border border-[var(--border-color)] bg-[var(--surface)] text-[var(--text-primary)] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--border-color)] p-4">
              <h4 className="font-semibold">
                {(t.dashboard.agentChatTitle || 'Chat with agent')}: {currentAgent?.name || '-'}
              </h4>
              <button onClick={() => setShowChatModal(false)}>
                <X size={16} />
              </button>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {chatMessages.length === 0 ? (
                <p className="text-sm text-[var(--text-secondary)]">
                  {t.dashboard.agentChatEmptyState || 'Start a conversation with the selected agent.'}
                </p>
              ) : (
                chatMessages.map((message) => (
                  <div
                    key={message.id}
                    className={`rounded-lg px-3 py-2 text-sm ${
                      message.role === 'user'
                        ? 'bg-[var(--accent)] text-white ml-8'
                        : 'bg-[var(--surface-muted)] text-[var(--text-primary)] mr-8'
                    }`}
                  >
                    <p className="mb-1 text-xs opacity-80">{message.role}</p>
                    <p className="whitespace-pre-wrap">{message.content}</p>
                  </div>
                ))
              )}
              {chatError && <p className="text-sm text-red-500">{chatError}</p>}
            </div>
            <div className="border-t border-[var(--border-color)] p-4">
              <div className="flex items-center gap-2">
                <input
                  value={chatInput}
                  onChange={(event) => setChatInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault();
                      sendMessage();
                    }
                  }}
                  placeholder={t.dashboard.agentChatInputPlaceholder || 'Type your message'}
                  className="flex-1 rounded-md border border-[var(--border-color)] bg-[var(--surface)] px-3 py-2 text-sm"
                />
                <Button
                  onClick={sendMessage}
                  disabled={chatLoading || !chatInput.trim()}
                  size="sm"
                >
                  <Send size={14} />
                  {chatLoading
                    ? t.dashboard.agentChatSending || 'Sending...'
                    : t.dashboard.agentChatSend || 'Send'}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showConfigModal && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-xl rounded-xl border border-[var(--border-color)] bg-[var(--surface)] text-[var(--text-primary)] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--border-color)] p-4">
              <h4 className="font-semibold">
                {t.dashboard.agentConfigTitle || 'Agent Configuration'}
              </h4>
              <button onClick={() => setShowConfigModal(false)}>
                <X size={16} />
              </button>
            </div>
            <div className="space-y-4 p-4 text-sm">
              <label className="block">
                <span className="text-[var(--text-secondary)]">Temperature</span>
                <input
                  type="number"
                  min={0}
                  max={2}
                  step={0.05}
                  value={temperature}
                  onChange={(event) => setTemperature(Number(event.target.value))}
                  className="mt-1 w-full rounded-md border border-[var(--border-color)] bg-[var(--surface)] px-2 py-2"
                />
              </label>
              <label className="block">
                <span className="text-[var(--text-secondary)]">Top P</span>
                <input
                  type="number"
                  min={0}
                  max={1}
                  step={0.05}
                  value={topP}
                  onChange={(event) => setTopP(Number(event.target.value))}
                  className="mt-1 w-full rounded-md border border-[var(--border-color)] bg-[var(--surface)] px-2 py-2"
                />
              </label>
              <label className="block">
                <span className="text-[var(--text-secondary)]">Max tokens</span>
                <input
                  type="number"
                  min={1}
                  max={4096}
                  step={1}
                  value={maxTokens}
                  onChange={(event) => setMaxTokens(Number(event.target.value))}
                  className="mt-1 w-full rounded-md border border-[var(--border-color)] bg-[var(--surface)] px-2 py-2"
                />
              </label>
              <label className="block">
                <span className="text-[var(--text-secondary)]">System prompt</span>
                <textarea
                  rows={4}
                  value={systemPrompt}
                  onChange={(event) => setSystemPrompt(event.target.value)}
                  className="mt-1 w-full rounded-md border border-[var(--border-color)] bg-[var(--surface)] px-2 py-2"
                />
              </label>
              <div className="flex justify-end">
                <Button
                  onClick={() => setShowConfigModal(false)}
                >
                  {t.dashboard.agentConfigDoneButton || 'Done'}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showAgentListModal && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]">
          <div className="flex max-h-[85vh] w-full max-w-4xl flex-col rounded-xl border border-[var(--border-color)] bg-[var(--surface)] text-[var(--text-primary)] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--border-color)] p-4">
              <h4 className="font-semibold">
                {t.dashboard.agentListTitle || 'Foundry Agents and Deployments'}
              </h4>
              <button onClick={() => setShowAgentListModal(false)}>
                <X size={16} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              <div className="mb-3 flex justify-end">
                <Button
                  onClick={() => loadAgents()}
                  variant="secondary"
                  size="sm"
                >
                  {t.dashboard.agentRefreshButton || 'Refresh'}
                </Button>
              </div>
              {loadingAgents ? (
                <p className="text-sm text-[var(--text-secondary)]">{t.common.loading}</p>
              ) : agentsError ? (
                <p className="text-sm text-red-500">{agentsError}</p>
              ) : (
                <div className="space-y-2">
                  {agents.map((agent) => {
                    const selected = agent.id === currentAgentId;
                    return (
                      <button
                        key={agent.id}
                        onClick={() => {
                          setCurrentAgentId(agent.id);
                          setShowAgentListModal(false);
                          setChatMessages([]);
                        }}
                        className={`w-full rounded-lg border p-3 text-left ${
                          selected
                            ? 'border-[var(--accent)] bg-[var(--surface-muted)]'
                            : 'border-[var(--border-color)] bg-[var(--surface)]'
                        }`}
                      >
                        <p className="font-medium">{agent.name}</p>
                        <p className="mt-1 text-xs text-[var(--text-secondary)]">
                          Deployment: {agent.deployment}
                        </p>
                        <p className="mt-1 text-xs text-[var(--text-secondary)]">
                          Model: {agent.deploymentInfo?.modelName || 'n/a'} {agent.deploymentInfo?.modelVersion || ''}
                        </p>
                        <p className="mt-1 text-xs text-[var(--text-secondary)] break-all">
                          Endpoint: {agent.deploymentInfo?.endpoint || 'n/a'}
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {showLogsModal && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]">
          <div className="max-h-[85vh] w-full max-w-3xl rounded-xl border border-[var(--border-color)] bg-[var(--surface)] text-[var(--text-primary)] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--border-color)] p-4">
              <h4 className="font-semibold">
                {(t.dashboard.agentLogsTitle || 'Agent logs')}: {currentAgent?.name || '-'}
              </h4>
              <button onClick={() => setShowLogsModal(false)}>
                <X size={16} />
              </button>
            </div>
            <div className="p-4">
              <div className="mb-3 flex justify-end">
                <Button
                  onClick={() => currentAgentId && loadLogs(currentAgentId, currentAgent?.deployment)}
                  variant="secondary"
                  size="sm"
                >
                  {t.dashboard.agentRefreshButton || 'Refresh'}
                </Button>
              </div>
              {logsLoading ? (
                <p className="text-sm text-[var(--text-secondary)]">{t.common.loading}</p>
              ) : logsError ? (
                <p className="text-sm text-red-500">{logsError}</p>
              ) : logs.length === 0 ? (
                <p className="text-sm text-[var(--text-secondary)]">
                  {t.dashboard.agentLogsEmptyState || 'No logs for this agent yet.'}
                </p>
              ) : (
                <div className="max-h-[60vh] space-y-2 overflow-y-auto">
                  {logs.map((log) => (
                    <div
                      key={log.id}
                      className="rounded-md border border-[var(--border-color)] bg-[var(--surface-muted)] p-3 text-sm"
                    >
                      <div className="flex flex-wrap justify-between gap-2 text-xs text-[var(--text-secondary)]">
                        <span>{formatDateTime(log.timestamp, locale)}</span>
                        <span className={log.level === 'error' ? 'text-red-500' : 'text-emerald-600'}>
                          {log.level}
                        </span>
                        <Badge variant="info">
                          {log.source || 'runtime'}
                        </Badge>
                      </div>
                      <p className="mt-1">{log.message}</p>
                      {log.details && (
                        <p className="mt-1 text-xs text-[var(--text-secondary)] break-all">
                          {log.details}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
