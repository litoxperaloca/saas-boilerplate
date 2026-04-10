import { azureOpenAiFoundryService } from '@/lib/foundry/azure-openai-foundry-service';
import { AgentDefinition } from '@/lib/foundry/types';

export const getAgentCatalog = async () => {
  const envAgents = await azureOpenAiFoundryService.listAgentsFromEnv();
  const deployments = await azureOpenAiFoundryService.listDeployments();

  const deploymentMap = new Map(
    deployments.map((item) => [item.deployment.toLowerCase(), item]),
  );

  const agents: AgentDefinition[] =
    envAgents.length > 0
      ? envAgents
      : deployments.map((deployment) => ({
          id: `deployment:${deployment.deployment}`,
          name: `${deployment.deployment} Agent`,
          description: `Generic agent using ${deployment.deployment}`,
          deployment: deployment.deployment,
          tools: [],
          skills: [],
          permissions: [],
          scheduledTasks: [],
        }));

  return agents.map((agent) => ({
    ...agent,
    deploymentInfo: deploymentMap.get(agent.deployment.toLowerCase()) || null,
  }));
};
