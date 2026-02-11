import { supabase } from '../lib/supabaseClient';

/**
 * Get the current Supabase access token.
 * @returns {Promise<string|null>}
 */
export async function getAccessToken() {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  return session?.access_token || null;
}

/**
 * Authenticated fetch wrapper. Adds Authorization header with Supabase JWT.
 * @param {string} url
 * @param {RequestInit} [options]
 * @returns {Promise<Response>}
 */
export async function authFetch(url, options = {}) {
  const token = await getAccessToken();
  const headers = { ...options.headers };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return fetch(url, { ...options, headers });
}

/**
 * Authenticated JSON POST fetch. Sets Content-Type and Authorization headers.
 * @param {string} url
 * @param {object} body
 * @param {RequestInit} [options]
 * @returns {Promise<Response>}
 */
export async function authJsonFetch(url, body, options = {}) {
  return authFetch(url, {
    method: 'POST',
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    body: JSON.stringify(body),
  });
}
