const asBool = (value: string | undefined, defaultValue = false) => {
  if (value == null) return defaultValue;
  const normalized = value.trim().toLowerCase();
  return ['1', 'true', 'yes', 'on'].includes(normalized);
};

export const featureFlags = {
  enableUiKit: asBool(process.env.NEXT_PUBLIC_FEATURE_UI_KIT, true),
  enableFoundryAgents: asBool(process.env.NEXT_PUBLIC_FEATURE_FOUNDRY_AGENTS, true),
  enableOpsDocs: asBool(process.env.FEATURE_OPS_DOCS, true),
  enablePromptOps: asBool(process.env.FEATURE_PROMPTOPS, true),
} as const;
