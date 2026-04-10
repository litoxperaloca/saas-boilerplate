export interface ValidationIssue {
  path: string;
  message: string;
}

export type ValidationResult<T> =
  | { success: true; data: T }
  | { success: false; issues: ValidationIssue[] };

interface LoginBody {
  email: string;
  password: string;
}

interface RegisterBody extends LoginBody {
  name?: string;
  tenantName: string;
}

interface CreatePostBody {
  title: string;
  content: string;
}

interface FoundryChatMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string;
}

interface FoundryChatBody {
  agentId?: string;
  deployment?: string;
  messages: FoundryChatMessage[];
  temperature?: number;
  maxTokens?: number;
  topP?: number;
}

interface FoundryLogsQuery {
  agentId: string;
  limit: number;
  offset?: string;
  deployment?: string;
}

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const toTrimmedString = (value: unknown): string =>
  typeof value === 'string' ? value.trim() : '';

const collectString = (
  source: Record<string, unknown>,
  key: string,
  issues: ValidationIssue[],
  options?: { required?: boolean; min?: number; max?: number; email?: boolean },
) => {
  const raw = source[key];
  const value = toTrimmedString(raw);
  const required = options?.required ?? true;
  if (!value) {
    if (required) issues.push({ path: key, message: 'Required field' });
    return '';
  }
  if (options?.min && value.length < options.min) {
    issues.push({ path: key, message: `Must be at least ${options.min} chars` });
  }
  if (options?.max && value.length > options.max) {
    issues.push({ path: key, message: `Must be at most ${options.max} chars` });
  }
  if (options?.email && !emailRegex.test(value)) {
    issues.push({ path: key, message: 'Invalid email format' });
  }
  return value;
};

const collectNumber = (
  source: Record<string, unknown>,
  key: string,
  issues: ValidationIssue[],
  options?: { required?: boolean; min?: number; max?: number },
) => {
  const required = options?.required ?? false;
  const raw = source[key];
  if (raw == null || raw === '') {
    if (required) issues.push({ path: key, message: 'Required field' });
    return undefined;
  }
  const value = Number(raw);
  if (!Number.isFinite(value)) {
    issues.push({ path: key, message: 'Must be a valid number' });
    return undefined;
  }
  if (options?.min != null && value < options.min) {
    issues.push({ path: key, message: `Must be >= ${options.min}` });
  }
  if (options?.max != null && value > options.max) {
    issues.push({ path: key, message: `Must be <= ${options.max}` });
  }
  return value;
};

export const validateLoginBody = (input: unknown): ValidationResult<LoginBody> => {
  if (!isObject(input)) {
    return { success: false, issues: [{ path: 'body', message: 'Expected JSON object' }] };
  }
  const issues: ValidationIssue[] = [];
  const email = collectString(input, 'email', issues, { email: true, min: 3, max: 254 });
  const password = collectString(input, 'password', issues, { min: 8, max: 200 });
  if (issues.length) return { success: false, issues };
  return { success: true, data: { email, password } };
};

export const validateRegisterBody = (input: unknown): ValidationResult<RegisterBody> => {
  if (!isObject(input)) {
    return { success: false, issues: [{ path: 'body', message: 'Expected JSON object' }] };
  }
  const issues: ValidationIssue[] = [];
  const email = collectString(input, 'email', issues, { email: true, min: 3, max: 254 });
  const password = collectString(input, 'password', issues, { min: 8, max: 200 });
  const name = collectString(input, 'name', issues, { required: false, max: 100 }) || undefined;
  const tenantName = collectString(input, 'tenantName', issues, { min: 2, max: 120 });
  if (issues.length) return { success: false, issues };
  return { success: true, data: { email, password, name, tenantName } };
};

export const validateCreatePostBody = (input: unknown): ValidationResult<CreatePostBody> => {
  if (!isObject(input)) {
    return { success: false, issues: [{ path: 'body', message: 'Expected JSON object' }] };
  }
  const issues: ValidationIssue[] = [];
  const title = collectString(input, 'title', issues, { min: 2, max: 180 });
  const content = collectString(input, 'content', issues, { min: 2, max: 50000 });
  if (issues.length) return { success: false, issues };
  return { success: true, data: { title, content } };
};

const allowedFoundryRoles = new Set(['system', 'user', 'assistant', 'tool']);

export const validateFoundryChatBody = (input: unknown): ValidationResult<FoundryChatBody> => {
  if (!isObject(input)) {
    return { success: false, issues: [{ path: 'body', message: 'Expected JSON object' }] };
  }

  const issues: ValidationIssue[] = [];
  const agentId = collectString(input, 'agentId', issues, { required: false, max: 100 }) || undefined;
  const deployment =
    collectString(input, 'deployment', issues, { required: false, max: 120 }) || undefined;

  const rawMessages = input.messages;
  const messages: FoundryChatMessage[] = [];
  if (!Array.isArray(rawMessages) || rawMessages.length === 0) {
    issues.push({ path: 'messages', message: 'messages must be a non-empty array' });
  } else {
    rawMessages.forEach((message, index) => {
      if (!isObject(message)) {
        issues.push({ path: `messages[${index}]`, message: 'Expected object' });
        return;
      }
      const role = toTrimmedString(message.role);
      const content = toTrimmedString(message.content);
      if (!allowedFoundryRoles.has(role)) {
        issues.push({ path: `messages[${index}].role`, message: 'Invalid role' });
      }
      if (!content) {
        issues.push({ path: `messages[${index}].content`, message: 'Content is required' });
      } else if (content.length > 60000) {
        issues.push({ path: `messages[${index}].content`, message: 'Content too long' });
      }
      if (allowedFoundryRoles.has(role) && content) {
        messages.push({ role: role as FoundryChatMessage['role'], content });
      }
    });
  }

  const temperature = collectNumber(input, 'temperature', issues, { min: 0, max: 2 });
  const maxTokens = collectNumber(input, 'maxTokens', issues, { min: 1, max: 32768 });
  const topP = collectNumber(input, 'topP', issues, { min: 0, max: 1 });

  if (issues.length) return { success: false, issues };
  return {
    success: true,
    data: {
      agentId,
      deployment,
      messages,
      temperature,
      maxTokens,
      topP,
    },
  };
};

export const validateFoundryLogsQuery = (
  query: URLSearchParams,
): ValidationResult<FoundryLogsQuery> => {
  const issues: ValidationIssue[] = [];
  const agentId = toTrimmedString(query.get('agentId'));
  const offset = toTrimmedString(query.get('offset') || '') || undefined;
  const deployment = toTrimmedString(query.get('deployment') || '') || undefined;
  const limitRaw = toTrimmedString(query.get('limit') || '100');
  const limit = Number(limitRaw);

  if (!agentId) issues.push({ path: 'agentId', message: 'agentId is required' });
  if (!Number.isFinite(limit)) {
    issues.push({ path: 'limit', message: 'limit must be a number' });
  } else if (limit < 1 || limit > 500) {
    issues.push({ path: 'limit', message: 'limit must be between 1 and 500' });
  }

  if (issues.length) return { success: false, issues };
  return {
    success: true,
    data: {
      agentId,
      limit,
      offset,
      deployment,
    },
  };
};
