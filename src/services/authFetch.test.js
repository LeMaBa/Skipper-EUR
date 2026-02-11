import { describe, it, expect, vi, beforeEach } from 'vitest';
import { authFetch, authJsonFetch, getAccessToken } from './authFetch';

// Mock supabase
vi.mock('../lib/supabaseClient', () => ({
  supabase: {
    auth: {
      getSession: vi.fn(),
    },
  },
}));

import { supabase } from '../lib/supabaseClient';

beforeEach(() => {
  vi.restoreAllMocks();
  global.fetch = vi.fn().mockResolvedValue(new Response('ok'));
});

describe('getAccessToken', () => {
  it('should return access_token from session', async () => {
    supabase.auth.getSession.mockResolvedValue({
      data: { session: { access_token: 'test-token-123' } },
    });

    const token = await getAccessToken();
    expect(token).toBe('test-token-123');
  });

  it('should return null when no session exists', async () => {
    supabase.auth.getSession.mockResolvedValue({
      data: { session: null },
    });

    const token = await getAccessToken();
    expect(token).toBeNull();
  });
});

describe('authFetch', () => {
  it('should add Authorization header when token exists', async () => {
    supabase.auth.getSession.mockResolvedValue({
      data: { session: { access_token: 'my-jwt' } },
    });

    await authFetch('https://api.example.com/data');

    expect(global.fetch).toHaveBeenCalledWith('https://api.example.com/data', {
      headers: { Authorization: 'Bearer my-jwt' },
    });
  });

  it('should not add Authorization header when no token', async () => {
    supabase.auth.getSession.mockResolvedValue({
      data: { session: null },
    });

    await authFetch('https://api.example.com/data');

    expect(global.fetch).toHaveBeenCalledWith('https://api.example.com/data', {
      headers: {},
    });
  });

  it('should preserve existing headers', async () => {
    supabase.auth.getSession.mockResolvedValue({
      data: { session: { access_token: 'token' } },
    });

    await authFetch('https://api.example.com/data', {
      headers: { 'X-Custom': 'value' },
    });

    expect(global.fetch).toHaveBeenCalledWith('https://api.example.com/data', {
      headers: { 'X-Custom': 'value', Authorization: 'Bearer token' },
    });
  });

  it('should pass through other options', async () => {
    supabase.auth.getSession.mockResolvedValue({
      data: { session: { access_token: 'token' } },
    });

    await authFetch('https://api.example.com/data', { method: 'DELETE' });

    expect(global.fetch).toHaveBeenCalledWith('https://api.example.com/data', {
      method: 'DELETE',
      headers: { Authorization: 'Bearer token' },
    });
  });
});

describe('authJsonFetch', () => {
  it('should set Content-Type and stringify body', async () => {
    supabase.auth.getSession.mockResolvedValue({
      data: { session: { access_token: 'token' } },
    });

    const body = { key: 'value' };
    await authJsonFetch('https://api.example.com/data', body);

    expect(global.fetch).toHaveBeenCalledWith('https://api.example.com/data', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token',
      },
      body: JSON.stringify(body),
    });
  });

  it('should allow method override via options', async () => {
    supabase.auth.getSession.mockResolvedValue({
      data: { session: { access_token: 'token' } },
    });

    await authJsonFetch('https://api.example.com/data', { a: 1 }, { method: 'PUT' });

    expect(global.fetch).toHaveBeenCalledWith('https://api.example.com/data', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token',
      },
      body: JSON.stringify({ a: 1 }),
    });
  });
});
