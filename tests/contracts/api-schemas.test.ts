import { describe, expect, it } from 'vitest';
import {
  validateCreatePostBody,
  validateFoundryChatBody,
  validateFoundryLogsQuery,
  validateLoginBody,
  validateRegisterBody,
} from '@/lib/api/schemas';

describe('API schema validation contracts', () => {
  it('validates login payload', () => {
    const result = validateLoginBody({
      email: 'user@example.com',
      password: '12345678',
    });
    expect(result.success).toBe(true);
  });

  it('rejects invalid register payload', () => {
    const result = validateRegisterBody({
      email: 'bad-email',
      password: '123',
      tenantName: '',
    });
    expect(result.success).toBe(false);
  });

  it('validates create post payload', () => {
    const result = validateCreatePostBody({
      title: 'Hello',
      content: 'World',
    });
    expect(result.success).toBe(true);
  });

  it('validates foundry chat payload', () => {
    const result = validateFoundryChatBody({
      agentId: 'agent-1',
      messages: [{ role: 'user', content: 'Hi' }],
      temperature: 0.7,
      maxTokens: 400
    });
    expect(result.success).toBe(true);
  });

  it('validates logs query', () => {
    const query = new URLSearchParams();
    query.set('agentId', 'agent-1');
    query.set('limit', '50');
    const result = validateFoundryLogsQuery(query);
    expect(result.success).toBe(true);
  });
});
