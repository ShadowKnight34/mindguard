import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { extractCompanionCompletion } from '../../../supabase/functions/server/ai_helpers';
import { sanitizeMarkdownUrl } from '../components/AICompanion';

describe('AI Companion Presentation, Truncation & XSS Protection', () => {
  it('detects finish_reason === length as truncated and finish_reason === stop as complete', () => {
    const complete = extractCompanionCompletion({
      choices: [{ message: { content: 'Take a short break.' }, finish_reason: 'stop' }],
    });
    expect(complete).toEqual({
      reply: 'Take a short break.',
      finish_reason: 'stop',
      truncated: false,
    });

    const truncated = extractCompanionCompletion({
      choices: [{ message: { content: 'First step...' }, finish_reason: 'length' }],
    });
    expect(truncated).toEqual({
      reply: 'First step...',
      finish_reason: 'length',
      truncated: true,
    });
  });

  it('sanitizes markdown URLs to block XSS schemes', () => {
    expect(sanitizeMarkdownUrl('https://www.befrienders.org.my')).toBe('https://www.befrienders.org.my');
    expect(sanitizeMarkdownUrl('http://example.com')).toBe('http://example.com');
    expect(sanitizeMarkdownUrl('/resources')).toBe('/resources');
    expect(sanitizeMarkdownUrl('javascript:alert(1)')).toBe('');
    expect(sanitizeMarkdownUrl('data:text/html,<script>alert(1)</script>')).toBe('');
  });

  it('configures Edge Function with 600-token companion budget, 80-150 word prompt, and shared rate limiter', () => {
    const fnPath = path.resolve(__dirname, '../../../supabase/functions/server/index.tsx');
    const fnCode = readFileSync(fnPath, 'utf8');
    expect(fnCode).toContain('max_tokens: 600');
    expect(fnCode).toContain('80–150');
    expect(fnCode).toContain('enforceSharedAndUserRateLimit');
  });
});
