// Auto-generated from openapi/openapi.json
// Do not edit manually. Run: npm run openapi:types

export type InvalidRequestResponse = {
  error: string;
  issues?: ValidationIssue[];
};

export type ValidationIssue = {
  path: string;
  message: string;
};

export type AuthUser = {
  id: string;
  email: string;
  name?: string | null;
  role: string;
  tenantId: string;
};

export type AuthUserResponse = {
  user: AuthUser | null;
};

export type LoginRequest = {
  email: string;
  password: string;
};

export type RegisterRequest = {
  email: string;
  password: string;
  name?: string;
  tenantName: string;
};

export type PostAuthor = {
  name?: string | null;
  email: string;
};

export type Post = {
  id: string;
  title: string;
  content: string;
  createdAt: string;
  author?: PostAuthor;
};

export type CreatePostRequest = {
  title: string;
  content: string;
};

export type PostResponse = {
  post: Post;
};

export type PostListResponse = {
  posts: Post[];
};

export type FoundryChatMessage = {
  role: "system" | "user" | "assistant" | "tool";
  content: string;
};

export type FoundryChatRequest = {
  agentId?: string;
  deployment?: string;
  messages: FoundryChatMessage[];
  temperature?: number;
  maxTokens?: number;
  topP?: number;
};

export type FoundryUsage = {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
};

export type FoundryChatResponse = {
  deployment: string;
  message: string;
  usage?: FoundryUsage | null;
};

